import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: videoId } = await params;
    const session = await getCurrentUser();

    if (!session) {
      return NextResponse.json(
        { error: "Authentification requise pour la lecture." },
        { status: 401 }
      );
    }

    const video = await prisma.video.findUnique({
      where: { id: videoId },
      include: { seller: true },
    });

    if (!video) {
      return NextResponse.json({ error: "Vidéo introuvable." }, { status: 404 });
    }

    // Access control: must be purchased OR seller OR admin
    const isOwner = video.sellerId === session.id;
    const isAdmin = session.role === "ADMIN";

    const purchase = await prisma.purchase.findUnique({
      where: {
        buyerId_videoId: {
          buyerId: session.id,
          videoId,
        },
      },
    });

    if (!purchase && !isOwner && !isAdmin) {
      return NextResponse.json(
        { error: "Accès refusé : vous devez acheter cette vidéo pour la regarder." },
        { status: 403 }
      );
    }

    // Get watch progress
    const progress = await prisma.watchProgress.findUnique({
      where: {
        userId_videoId: {
          userId: session.id,
          videoId,
        },
      },
    });

    // Check if the stream is a local uploaded file or external HLS
    let streamUrl = video.hlsPrefix || "";
    if (streamUrl.startsWith("/uploads/") || (video.sourceKey && video.sourceKey.startsWith("/uploads/"))) {
      // Protected streaming proxy with HTTP 206 Partial Content (no direct permanent link exposed)
      streamUrl = `/api/videos/${video.id}/stream`;
    } else if (!streamUrl) {
      streamUrl = "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8";
    }

    return NextResponse.json({
      videoId: video.id,
      title: video.title,
      streamUrl,
      startPositionSeconds: progress ? progress.positionSeconds : 0,
      buyerWatermark: `${session.displayName} (ID: ${session.id.slice(-6)})`,
    });
  } catch (error: any) {
    console.error("Playback error:", error);
    return NextResponse.json({ error: "Erreur lors de l'accès au flux de lecture." }, { status: 500 });
  }
}
