import { NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { NotchPayProvider } from "@/server/providers/payment/NotchPayProvider";

export async function POST(request: Request) {
  try {
    // 1. Read raw body as text for HMAC SHA-256 calculation
    const rawBody = await request.text();

    // 2. Retrieve x-notch-signature header
    const receivedSignature = request.headers.get("x-notch-signature") || "";
    const webhookHash = process.env.NOTCHPAY_WEBHOOK_HASH_KEY;

    if (!webhookHash) {
      console.error("NOTCHPAY_WEBHOOK_HASH_KEY is not configured in .env");
      return new NextResponse("Server configuration error", { status: 500 });
    }

    // 3. Compute expected signature using HMAC SHA-256
    const expectedSignature = crypto
      .createHmac("sha256", webhookHash)
      .update(rawBody)
      .digest("hex");

    // 4. Timing-safe comparison to prevent timing attacks
    const isValid =
      receivedSignature.length === expectedSignature.length &&
      crypto.timingSafeEqual(
        Buffer.from(receivedSignature),
        Buffer.from(expectedSignature)
      );

    if (!isValid) {
      console.warn("Invalid Notch Pay webhook signature rejected.");
      return new NextResponse("Invalid signature", { status: 403 });
    }

    // 5. Parse event payload
    const event = JSON.parse(rawBody);
    const eventType = event.type; // e.g., 'payment.complete', 'payment.failed'
    const eventData = event.data || {};

    // 6. Handle payment.complete
    if (eventType === "payment.complete") {
      const reference = eventData.reference || eventData.id;

      if (!reference) {
        return NextResponse.json({ message: "No reference found" }, { status: 400 });
      }

      // Find order by ID or providerReference
      const order = await prisma.order.findFirst({
        where: {
          OR: [
            { id: reference },
            { providerReference: reference },
            { providerReference: eventData.id },
          ],
        },
        include: { video: true },
      });

      if (!order) {
        console.warn(`Order not found for Notch Pay reference: ${reference}`);
        return NextResponse.json({ message: "Order not found" }, { status: 200 });
      }

      // Idempotency: if already paid, acknowledge immediately
      if (order.status === "PAID") {
        return NextResponse.json({ message: "Order already processed" }, { status: 200 });
      }

      // Re-verify payment server-to-server and check amount
      const notchPay = new NotchPayProvider();
      const verifyCheck = await notchPay.verify(eventData.id || reference);

      const isPaid = ["complete", "completed", "paid", "successful"].includes(
        (verifyCheck.status || "").toLowerCase()
      );

      if (!verifyCheck.success || !isPaid) {
        console.warn(`Server verification failed for order ${order.id}`);
        return NextResponse.json({ message: "Status verification unconfirmed" }, { status: 200 });
      }

      // Amount verification: prevent underpayment fraud
      if (verifyCheck.amount < order.amountXaf) {
        console.error(
          `Amount mismatch! Paid: ${verifyCheck.amount}, Expected: ${order.amountXaf}`
        );
        await prisma.order.update({
          where: { id: order.id },
          data: { status: "FAILED" },
        });
        return NextResponse.json({ message: "Amount mismatch" }, { status: 200 });
      }

      // Atomic Transaction: Order -> PAID, Purchase created, Seller wallet credited
      const holdDays = 7;
      const availableAt = new Date();
      availableAt.setDate(availableAt.getDate() + holdDays);

      await prisma.$transaction(async (tx) => {
        // Mark order PAID
        await tx.order.update({
          where: { id: order.id },
          data: {
            status: "PAID",
            paidAt: verifyCheck.paidAt || new Date(),
          },
        });

        // Add to buyer's library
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

        // Credit seller wallet (in pending balance for security hold period R-03)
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

        // Log wallet transaction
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

      console.log(`Payment confirmed for Order ${order.id} via Notch Pay webhook.`);
    } else if (eventType === "payment.failed" || eventType === "payment.canceled") {
      const reference = eventData.reference || eventData.id;
      if (reference) {
        await prisma.order.updateMany({
          where: {
            OR: [{ id: reference }, { providerReference: reference }],
            status: "PENDING",
          },
          data: { status: "FAILED" },
        });
      }
    }

    return NextResponse.json({ status: "received" }, { status: 200 });
  } catch (error: any) {
    console.error("Webhook processing error:", error);
    return new NextResponse("Internal server error", { status: 500 });
  }
}
