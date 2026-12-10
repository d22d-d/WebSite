import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { NotchPayProvider } from "@/server/providers/payment/NotchPayProvider";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: orderId } = await params;
    const session = await getCurrentUser();

    if (!session) {
      return NextResponse.json({ error: "Non connecté" }, { status: 401 });
    }

    const order = await prisma.order.findFirst({
      where: {
        OR: [
          { id: orderId },
          { providerReference: orderId },
        ],
      },
      include: { video: true },
    });

    if (!order) {
      return NextResponse.json({ error: "Commande introuvable" }, { status: 404 });
    }

    // Only buyer, seller, or admin can inspect this order
    if (order.buyerId !== session.id && order.video.sellerId !== session.id && session.role !== "ADMIN") {
      return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
    }

    // If order is still PENDING, perform active live check with Notch Pay
    if (order.status === "PENDING" && order.providerReference) {
      try {
        const notchPay = new NotchPayProvider();
        const verification = await notchPay.verify(order.providerReference);

        const isPaid = ["complete", "completed", "paid", "successful"].includes(
          (verification.status || "").toLowerCase()
        );

        if (verification.success && isPaid) {
          // Process completion in database transaction
          const holdDays = 7;
          const availableAt = new Date();
          availableAt.setDate(availableAt.getDate() + holdDays);

          await prisma.$transaction(async (tx) => {
            await tx.order.update({
              where: { id: order.id },
              data: {
                status: "PAID",
                paidAt: verification.paidAt || new Date(),
              },
            });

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

          order.status = "PAID";
        } else if (["failed", "canceled", "cancelled", "expired"].includes((verification.status || "").toLowerCase())) {
          await prisma.order.update({
            where: { id: order.id },
            data: { status: "FAILED" },
          });
          order.status = "FAILED";
        }
      } catch (err) {
        console.error("Live order verification check error:", err);
      }
    }

    return NextResponse.json({
      order: {
        id: order.id,
        status: order.status,
        amountXaf: order.amountXaf,
        videoId: order.videoId,
        videoTitle: order.video.title,
        paidAt: order.paidAt,
      },
    });
  } catch (error: any) {
    console.error("GET order error:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
