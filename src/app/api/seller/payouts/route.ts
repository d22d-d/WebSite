import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: "Non connecté" }, { status: 401 });
    }

    const body = await request.json();
    const { amountXaf, phone, operator } = body;

    const requestedAmount = Number(amountXaf);
    if (!requestedAmount || requestedAmount < 5000 || !phone || !operator) {
      return NextResponse.json(
        { error: "Montant minimum de retrait : 5 000 XAF. Téléphone et opérateur requis." },
        { status: 400 }
      );
    }

    const wallet = await prisma.wallet.findUnique({
      where: { userId: session.id },
    });

    if (!wallet || wallet.availableXaf < requestedAmount) {
      return NextResponse.json(
        { error: "Solde disponible insuffisant pour ce montant de retrait." },
        { status: 400 }
      );
    }

    // Atomic withdrawal transaction
    const payout = await prisma.$transaction(async (tx) => {
      // 1. Deduct from available balance
      await tx.wallet.update({
        where: { userId: session.id },
        data: {
          availableXaf: { decrement: requestedAmount },
        },
      });

      // 2. Create payout record
      const createdPayout = await tx.payout.create({
        data: {
          sellerId: session.id,
          amountXaf: requestedAmount,
          phone: phone.trim(),
          operator,
          status: "REQUESTED",
        },
      });

      // 3. Log into wallet transactions
      await tx.walletTransaction.create({
        data: {
          userId: session.id,
          type: "PAYOUT",
          amountXaf: -requestedAmount,
          payoutId: createdPayout.id,
        },
      });

      return createdPayout;
    });

    return NextResponse.json({
      message: "Demande de retrait transmise avec succès !",
      payout,
    });
  } catch (error: any) {
    console.error("Payout request error:", error);
    return NextResponse.json({ error: "Erreur demande de retrait." }, { status: 500 });
  }
}
