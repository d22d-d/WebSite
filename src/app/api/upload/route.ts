import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { saveFileLocally } from "@/lib/storage";

export const dynamic = "force-dynamic";
export const maxDuration = 300; // 5 minutes timeout for large file uploads

export async function POST(request: Request) {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: "Connexion requise pour téléverser." }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const type = formData.get("type") as string | null; // "video" or "thumbnail"

    if (!file) {
      return NextResponse.json({ error: "Aucun fichier reçu." }, { status: 400 });
    }

    if (type !== "video" && type !== "thumbnail") {
      return NextResponse.json(
        { error: "Type de fichier invalide (doit être 'video' ou 'thumbnail')." },
        { status: 400 }
      );
    }

    // Size limits: 500 MB for video, 10 MB for thumbnail
    const maxVideoSize = 500 * 1024 * 1024;
    const maxThumbSize = 10 * 1024 * 1024;

    if (type === "video" && file.size > maxVideoSize) {
      return NextResponse.json(
        { error: `Le fichier vidéo (${(file.size / (1024 * 1024)).toFixed(1)} Mo) dépasse la limite autorisée de 500 Mo.` },
        { status: 400 }
      );
    }

    if (type === "thumbnail" && file.size > maxThumbSize) {
      return NextResponse.json(
        { error: `L'image de couverture (${(file.size / (1024 * 1024)).toFixed(1)} Mo) dépasse la limite de 10 Mo.` },
        { status: 400 }
      );
    }

    const subfolder = type === "video" ? "videos" : "thumbnails";
    const result = await saveFileLocally(file, subfolder);

    return NextResponse.json({
      success: true,
      url: result.url,
      size: result.size,
      name: file.name,
    });
  } catch (error: any) {
    console.error("API /api/upload error:", error);
    return NextResponse.json(
      { error: error.message || "Erreur lors du traitement du fichier sur le serveur." },
      { status: 500 }
    );
  }
}
