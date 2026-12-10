import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: "Non connecté" }, { status: 401 });
    }

    const video = await prisma.video.findUnique({
      where: { id },
    });

    if (!video || (video.sellerId !== session.id && session.role !== "ADMIN")) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
    }

    const body = await request.json();
    const { priceXaf, status, title, description } = body;

    const data: any = {};
    if (priceXaf) data.priceXaf = Number(priceXaf);
    if (title) data.title = title.trim();
    if (description) data.description = description.trim();
    if (status && ["PUBLISHED", "UNPUBLISHED", "DRAFT"].includes(status)) {
      data.status = status;
    }

    const updated = await prisma.video.update({
      where: { id },
      data,
    });

    return NextResponse.json({ video: updated });
  } catch (error: any) {
    return NextResponse.json({ error: "Erreur mise à jour vidéo" }, { status: 500 });
  }
}
