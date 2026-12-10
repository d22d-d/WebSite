import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category");
    const search = searchParams.get("search");
    const sort = searchParams.get("sort") || "recent"; // recent | price_asc | price_desc | popular

    const where: any = {
      status: "PUBLISHED",
    };

    if (category && category !== "all") {
      where.category = { slug: category };
    }

    if (search) {
      where.OR = [
        { title: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
        { tags: { contains: search, mode: "insensitive" } },
      ];
    }

    let orderBy: any = { publishedAt: "desc" };
    if (sort === "price_asc") {
      orderBy = { priceXaf: "asc" };
    } else if (sort === "price_desc") {
      orderBy = { priceXaf: "desc" };
    }

    const videos = await prisma.video.findMany({
      where,
      orderBy,
      include: {
        category: true,
        seller: {
          select: {
            id: true,
            displayName: true,
            avatarUrl: true,
          },
        },
        reviews: {
          select: {
            rating: true,
          },
        },
      },
    });

    // Check purchases for logged in user
    const session = await getCurrentUser();
    let purchasedVideoIds: string[] = [];

    if (session) {
      const purchases = await prisma.purchase.findMany({
        where: { buyerId: session.id },
        select: { videoId: true },
      });
      purchasedVideoIds = purchases.map((p) => p.videoId);
    }

    const formattedVideos = videos.map((v) => ({
      ...v,
      isPurchased: purchasedVideoIds.includes(v.id) || (session ? v.sellerId === session.id : false),
    }));

    return NextResponse.json({ videos: formattedVideos });
  } catch (error: any) {
    console.error("GET /api/videos error:", error);
    return NextResponse.json({ error: "Erreur chargement vidéos." }, { status: 500 });
  }
}
