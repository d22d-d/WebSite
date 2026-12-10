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
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ error: "Accès réservé aux administrateurs." }, { status: 403 });
    }

    const body = await request.json();
    const { status, rejectionReason } = body;

    if (!["PUBLISHED", "REJECTED"].includes(status)) {
      return NextResponse.json({ error: "Statut de modération invalide." }, { status: 400 });
    }

    const video = await prisma.video.update({
      where: { id },
      data: {
        status,
        rejectionReason: status === "REJECTED" ? rejectionReason : null,
        publishedAt: status === "PUBLISHED" ? new Date() : undefined,
      },
    });

    return NextResponse.json({ message: `Vidéo ${status === "PUBLISHED" ? "publiée" : "refusée"} avec succès.`, video });
  } catch (error: any) {
    return NextResponse.json({ error: "Erreur modération vidéo." }, { status: 500 });
  }
}
