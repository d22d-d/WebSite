import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json(
      { error: "Endpoint désactivé en production." },
      { status: 403 }
    );
  }

  try {
    const { id: orderId } = await params;
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    const body = await request.json();
    const { outcome } = body; // 'SUCCESS' or 'FAIL'

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { video: true },
    });

    if (!order) {
      return NextResponse.json({ error: "Commande introuvable" }, { status: 404 });
    }

    if (order.status === "PAID") {
      return NextResponse.json({ message: "Commande déjà réglée", status: "PAID" });
    }

    if (outcome === "FAIL") {
      await prisma.order.update({
        where: { id: orderId },
        data: { status: "FAILED" },
      });
      return NextResponse.json({ message: "Paiement annulé ou échoué", status: "FAILED" });
    }

    // Process Successful Payment in atomic Prisma Transaction
    const holdDays = 7;
    const availableAt = new Date();
    availableAt.setDate(availableAt.getDate() + holdDays);

    await prisma.$transaction(async (tx) => {
      // 1. Mark order as PAID
      await tx.order.update({
        where: { id: orderId },
        data: {
          status: "PAID",
          paidAt: new Date(),
        },
      });

      // 2. Add to buyer's library (purchases)
      await tx.purchase.upsert({
        where: {
          buyerId_videoId: {
            buyerId: order.buyerId,
            videoId: order.videoId,
          },
        },
        update: {},
        create: {
          buyerId: order.buyerId,
          videoId: order.videoId,
          orderId: order.id,
        },
      });

      // 3. Credit seller wallet (in pending balance for security hold period R-03)
      await tx.wallet.upsert({
        where: { userId: order.video.sellerId },
        update: {
          pendingXaf: { increment: order.sellerAmountXaf },
        },
        create: {
          userId: order.video.sellerId,
          availableXaf: 0,
          pendingXaf: order.sellerAmountXaf,
        },
      });

      // 4. Log wallet transaction
      await tx.walletTransaction.create({
        data: {
          userId: order.video.sellerId,
          type: "SALE",
          amountXaf: order.sellerAmountXaf,
          orderId: order.id,
          availableAt,
        },
      });
    });

    return NextResponse.json({
      message: "Paiement validé avec succès !",
      status: "PAID",
      videoId: order.videoId,
    });
  } catch (error: any) {
    console.error("Order simulation error:", error);
    return NextResponse.json({ error: "Erreur lors du traitement du paiement" }, { status: 500 });
  }
}
