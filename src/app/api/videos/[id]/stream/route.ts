import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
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
      return new NextResponse("Non autorisé (Connexion requise)", { status: 401 });
    }

    const video = await prisma.video.findUnique({
      where: { id: videoId },
    });

    if (!video) {
      return new NextResponse("Vidéo introuvable", { status: 404 });
    }

    // Check purchase authorization (buyer, seller, or admin)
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
      return new NextResponse("Accès refusé : vidéo non achetée", { status: 403 });
    }

    // Locate the video file on disk
    let relativePath = video.sourceKey || video.hlsPrefix || "";
    if (relativePath.startsWith("/")) {
      relativePath = relativePath.slice(1);
    }

    const filePath = path.join(process.cwd(), "public", relativePath);

    if (!fs.existsSync(filePath)) {
      return new NextResponse("Fichier vidéo physique introuvable", { status: 404 });
    }

    const stat = fs.statSync(filePath);
    const fileSize = stat.size;
    const range = request.headers.get("range");

    // HTTP 206 Partial Content (Range requests for video streaming / scrubbing)
    if (range) {
      const parts = range.replace(/bytes=/, "").split("-");
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
      const chunksize = end - start + 1;
      const fileStream = fs.createReadStream(filePath, { start, end });

      const headers = new Headers();
      headers.set("Content-Range", `bytes ${start}-${end}/${fileSize}`);
      headers.set("Accept-Ranges", "bytes");
      headers.set("Content-Length", chunksize.toString());
      headers.set("Content-Type", "video/mp4");
      headers.set("Cache-Control", "no-store, no-cache, must-revalidate, private");

      // @ts-ignore stream conversion
      return new NextResponse(fileStream as any, {
        status: 206,
        headers,
      });
    } else {
      const fileStream = fs.createReadStream(filePath);
      const headers = new Headers();
      headers.set("Content-Length", fileSize.toString());
      headers.set("Content-Type", "video/mp4");
      headers.set("Accept-Ranges", "bytes");
      headers.set("Cache-Control", "no-store, no-cache, must-revalidate, private");

      // @ts-ignore stream conversion
      return new NextResponse(fileStream as any, {
        status: 200,
        headers,
      });
    }
  } catch (error: any) {
    console.error("Stream error:", error);
    return new NextResponse("Erreur serveur streaming", { status: 500 });
  }
}
