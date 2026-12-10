import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: videoId } = await params;
    const session = await getCurrentUser();

    if (!session) {
      return NextResponse.json({ error: "Non connecté" }, { status: 401 });
    }

    const body = await request.json();
    const { positionSeconds } = body;

    if (typeof positionSeconds !== "number") {
      return NextResponse.json({ error: "Position invalide" }, { status: 400 });
    }

    await prisma.watchProgress.upsert({
      where: {
        userId_videoId: {
          userId: session.id,
          videoId,
        },
      },
      update: {
        positionSeconds: Math.floor(positionSeconds),
      },
      create: {
        userId: session.id,
        videoId,
        positionSeconds: Math.floor(positionSeconds),
      },
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: "Erreur enregistrement progression" }, { status: 500 });
  }
}
