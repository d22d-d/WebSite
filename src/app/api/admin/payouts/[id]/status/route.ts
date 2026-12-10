import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { NotchPayProvider } from "@/server/providers/payment/NotchPayProvider";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await getCurrentUser();
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ error: "Accès réservé aux administrateurs." }, { status: 403 });
    }

    const body = await request.json();
    const { status, providerReference } = body;

    if (!["PAID", "REJECTED"].includes(status)) {
      return NextResponse.json({ error: "Statut invalide." }, { status: 400 });
    }

    const payout = await prisma.payout.findUnique({
      where: { id },
      include: { seller: true },
    });

    if (!payout) {
      return NextResponse.json({ error: "Demande de retrait introuvable." }, { status: 404 });
    }

    if (payout.status === "PAID") {
      return NextResponse.json({ error: "Ce retrait a déjà été validé." }, { status: 400 });
    }

    let finalReference = providerReference;

    // If marked as PAID, attempt programmatic disbursement via Notch Pay Transfers API
    if (status === "PAID") {
      try {
        const notchPay = new NotchPayProvider();
        const channel = payout.operator === "ORANGE" ? "cm.orange" : "cm.mtn";
        const transferRes = await notchPay.transfer({
          recipient: payout.phone,
          amount: payout.amountXaf,
          currency: "XAF",
          description: `Virement vendeur VidéoMarket: ${payout.seller.displayName}`,
          channel,
        });

        if (transferRes.success) {
          finalReference = transferRes.transferId || transferRes.reference || finalReference;
        }
      } catch (err) {
        console.warn("Notice: Notch Pay transfer API call error (fallback to manual disbursement reference):", err);
      }

      if (!finalReference) {
        finalReference = `NOTCH-PAYOUT-${Date.now()}`;
      }
    }

    // Process payout resolution in atomic transaction
    await prisma.$transaction(async (tx) => {
      if (status === "PAID") {
        await tx.payout.update({
          where: { id },
          data: {
            status: "PAID",
            providerReference: finalReference,
            processedAt: new Date(),
          },
        });
      } else if (status === "REJECTED") {
        // Refund seller's available balance
        await tx.wallet.update({
          where: { userId: payout.sellerId },
          data: {
            availableXaf: { increment: payout.amountXaf },
          },
        });

        await tx.walletTransaction.create({
          data: {
            userId: payout.sellerId,
            type: "ADJUSTMENT",
            amountXaf: payout.amountXaf,
            payoutId: payout.id,
          },
        });

        await tx.payout.update({
          where: { id },
          data: {
            status: "REJECTED",
            processedAt: new Date(),
          },
        });
      }
    });

    return NextResponse.json({
      message: `Retrait mis à jour (${status}).`,
      reference: finalReference,
    });
  } catch (error: any) {
    console.error("Payout update error:", error);
    return NextResponse.json({ error: "Erreur traitement retrait." }, { status: 500 });
  }
}
