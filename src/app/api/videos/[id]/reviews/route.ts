import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: videoId } = await params;
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: "Connexion requise pour laisser un avis." }, { status: 401 });
    }

    const body = await request.json();
    const { rating, comment } = body;

    if (!rating || rating < 1 || rating > 5 || !comment?.trim()) {
      return NextResponse.json({ error: "Note (1 à 5) et commentaire requis." }, { status: 400 });
    }

    // Verify buyer actually purchased the video (PRD F-050)
    const purchase = await prisma.purchase.findUnique({
      where: {
        buyerId_videoId: {
          buyerId: session.id,
          videoId,
        },
      },
    });

    if (!purchase && session.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Seuls les acheteurs de cette vidéo peuvent laisser un avis." },
        { status: 403 }
      );
    }

    const review = await prisma.review.upsert({
      where: {
        videoId_buyerId: {
          videoId,
          buyerId: session.id,
        },
      },
      update: {
        rating: Number(rating),
        comment: comment.trim(),
      },
      create: {
        videoId,
        buyerId: session.id,
        rating: Number(rating),
        comment: comment.trim(),
      },
    });

    return NextResponse.json({ message: "Avis enregistré !", review });
  } catch (error: any) {
    console.error("Review submit error:", error);
    return NextResponse.json({ error: "Erreur enregistrement de l'avis." }, { status: 500 });
  }
}
