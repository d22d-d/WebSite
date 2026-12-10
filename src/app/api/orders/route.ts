import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { NotchPayProvider } from "@/server/providers/payment/NotchPayProvider";

export async function POST(request: Request) {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: "Connexion requise pour acheter." }, { status: 401 });
    }

    const body = await request.json();
    const { videoId, provider: operatorCode, phone } = body;

    if (!videoId || !phone) {
      return NextResponse.json({ error: "Données de commande incomplètes." }, { status: 400 });
    }

    const video = await prisma.video.findUnique({
      where: { id: videoId },
    });

    if (!video || video.status !== "PUBLISHED") {
      return NextResponse.json({ error: "Vidéo non disponible à l'achat." }, { status: 404 });
    }

    // Rule R-09: Un vendeur ne peut pas acheter ses propres vidéos
    if (video.sellerId === session.id) {
      return NextResponse.json(
        { error: "Vous ne pouvez pas acheter votre propre vidéo." },
        { status: 400 }
      );
    }

    // Rule F-032: Un utilisateur ne peut pas acheter deux fois la même vidéo
    const alreadyPurchased = await prisma.purchase.findUnique({
      where: {
        buyerId_videoId: {
          buyerId: session.id,
          videoId: video.id,
        },
      },
    });

    if (alreadyPurchased) {
      return NextResponse.json(
        { error: "Vous possédez déjà cette vidéo dans votre bibliothèque." },
        { status: 400 }
      );
    }

    // Platform settings
    const settings = await prisma.platformSetting.findUnique({
      where: { id: "default" },
    });
    const commissionPercent = settings ? settings.commissionPercent : 15;

    const amountXaf = video.priceXaf;
    const commissionXaf = Math.round((amountXaf * commissionPercent) / 100);
    const sellerAmountXaf = amountXaf - commissionXaf;

    // Create Order in PENDING status
    const order = await prisma.order.create({
      data: {
        buyerId: session.id,
        videoId: video.id,
        amountXaf,
        commissionXaf,
        sellerAmountXaf,
        status: "PENDING",
        provider: operatorCode || "MTN_MOMO",
        payerPhone: phone,
      },
    });

    // App base URL for callback (supports Vercel production/preview domains automatically)
    const configuredAppUrl = process.env.NEXT_PUBLIC_APP_URL;
    const forwardedHost = request.headers.get("x-forwarded-host") || request.headers.get("host");
    const forwardedProto = request.headers.get("x-forwarded-proto") || "https";
    const requestOrigin = forwardedHost ? `${forwardedProto}://${forwardedHost}` : null;
    const vercelUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : null;

    const isLocalConfigured = configuredAppUrl?.includes("localhost");
    const appUrl =
      (configuredAppUrl && !(process.env.VERCEL && isLocalConfigured) ? configuredAppUrl : null) ||
      requestOrigin ||
      vercelUrl ||
      "http://localhost:3000";
    const callbackUrl = `${appUrl.replace(/\/$/, "")}/orders/confirmation?orderId=${order.id}`;

    // Select channel
    const channel = operatorCode === "ORANGE_MONEY" ? "cm.orange" : "cm.mtn";

    // Initialize real payment with Notch Pay Provider
    const notchPay = new NotchPayProvider();
    const paymentResult = await notchPay.initiate({
      amount: amountXaf,
      currency: "XAF",
      email: session.email,
      phone: phone.trim(),
      reference: order.id,
      description: `Achat VidéoMarket: ${video.title.slice(0, 50)}`,
      callbackUrl,
      channel,
    });

    if (!paymentResult.success || !paymentResult.authorizationUrl) {
      console.error("Notch Pay initiation failed:", paymentResult.raw);
      return NextResponse.json(
        { error: "Impossible d'initier le paiement Mobile Money avec Notch Pay." },
        { status: 502 }
      );
    }

    // Save Notch Pay transaction reference
    await prisma.order.update({
      where: { id: order.id },
      data: {
        providerReference: paymentResult.transactionId || paymentResult.reference,
      },
    });

    return NextResponse.json({
      orderId: order.id,
      amountXaf,
      reference: paymentResult.reference,
      transactionId: paymentResult.transactionId,
      authorizationUrl: paymentResult.authorizationUrl,
    });
  } catch (error: any) {
    console.error("Order creation error:", error);
    return NextResponse.json({ error: "Erreur création de commande." }, { status: 500 });
  }
}
