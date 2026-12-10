import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: "Non connecté" }, { status: 401 });
    }

    const videos = await prisma.video.findMany({
      where: { sellerId: session.id },
      include: {
        category: true,
        orders: {
          where: { status: "PAID" },
        },
        reviews: true,
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ videos });
  } catch (error: any) {
    return NextResponse.json({ error: "Erreur récupération vidéos" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: "Non connecté" }, { status: 401 });
    }

    const body = await request.json();
    const {
      title,
      description,
      categoryId,
      priceXaf,
      durationSeconds,
      thumbnailUrl,
      videoUrl,
      tags,
      language = "fr",
    } = body;

    if (!title || !description || !categoryId || !priceXaf) {
      return NextResponse.json(
        { error: "Veuillez renseigner tous les champs obligatoires (titre, description, catégorie, prix)." },
        { status: 400 }
      );
    }

    if (Number(priceXaf) < 500) {
      return NextResponse.json(
        { error: "Le prix minimum d'une vidéo est de 500 XAF (Règle R-01)." },
        { status: 400 }
      );
    }

    // Resilient Category Lookup: match by real ID, by slug, or by friendly name
    const cleanedCat = String(categoryId).trim();
    let category = await prisma.category.findFirst({
      where: {
        OR: [
          { id: cleanedCat },
          { slug: cleanedCat },
          { slug: cleanedCat.replace("cat_", "").replace(/_/g, "-") },
        ],
      },
    });

    // If still not matched, fallback to first available category
    if (!category) {
      category = await prisma.category.findFirst();
    }

    if (!category) {
      return NextResponse.json({ error: "Aucune catégorie disponible dans la base." }, { status: 400 });
    }

    // Admins have immediate publishing privileges; regular sellers go to moderation
    const isDirectPublish = session.role === "ADMIN";
    const status = isDirectPublish ? "PUBLISHED" : "PENDING_REVIEW";

    const video = await prisma.video.create({
      data: {
        sellerId: session.id,
        title: title.trim(),
        description: description.trim(),
        categoryId: category.id,
        priceXaf: Math.round(Number(priceXaf)),
        durationSeconds: Math.round(Number(durationSeconds)) || 3600,
        thumbnailUrl: thumbnailUrl || "https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?w=800",
        sourceKey: videoUrl || "",
        hlsPrefix: videoUrl || "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8",
        previewHlsPrefix: videoUrl || "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8",
        tags: JSON.stringify(tags || []),
        language,
        status,
        publishedAt: status === "PUBLISHED" ? new Date() : null,
      },
    });

    return NextResponse.json({
      message: isDirectPublish
        ? "Vidéo téléversée et publiée avec succès !"
        : "Vidéo soumise à la modération avec succès !",
      video,
    });
  } catch (error: any) {
    console.error("Seller video create error:", error);
    return NextResponse.json(
      { error: error.message || "Erreur lors de l'enregistrement de la vidéo." },
      { status: 500 }
    );
  }
}
