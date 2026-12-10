import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await getCurrentUser();

    const video = await prisma.video.findUnique({
      where: { id },
      include: {
        category: true,
        seller: {
          select: {
            id: true,
            displayName: true,
            avatarUrl: true,
            bio: true,
            createdAt: true,
            _count: {
              select: { videos: { where: { status: "PUBLISHED" } } },
            },
          },
        },
        reviews: {
          include: {
            buyer: {
              select: {
                id: true,
                displayName: true,
                avatarUrl: true,
              },
            },
          },
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!video) {
      return NextResponse.json({ error: "Vidéo non trouvée." }, { status: 404 });
    }

    // Check if user has purchased this video or is the author or admin
    let isPurchased = false;
    let isSeller = false;
    let isAdmin = false;

    if (session) {
      isSeller = session.id === video.sellerId;
      isAdmin = session.role === "ADMIN";

      const purchase = await prisma.purchase.findUnique({
        where: {
          buyerId_videoId: {
            buyerId: session.id,
            videoId: video.id,
          },
        },
      });

      isPurchased = Boolean(purchase) || isSeller;
    }

    const canAccessFullVideo = isPurchased || isSeller || isAdmin;

    // Security Protection: NEVER expose the full video URL or stream to unpaid visitors!
    const sanitizedVideo = {
      ...video,
      sourceKey: canAccessFullVideo ? video.sourceKey : null,
      hlsPrefix: canAccessFullVideo ? video.hlsPrefix : null,
      previewHlsPrefix: canAccessFullVideo ? video.previewHlsPrefix : null,
    };

    return NextResponse.json({
      video: sanitizedVideo,
      isPurchased,
      isSeller,
      isAdmin,
      canAccessFullVideo,
    });
  } catch (error: any) {
    console.error("GET /api/videos/[id] error:", error);
    return NextResponse.json({ error: "Erreur serveur." }, { status: 500 });
  }
}
