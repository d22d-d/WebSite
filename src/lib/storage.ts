import fs from "fs";
import path from "path";

export interface UploadResult {
  url: string;
  path: string;
  size: number;
}

/**
 * Production-ready local storage manager:
 * Stores uploaded video files and thumbnails inside `public/uploads/videos` and `public/uploads/thumbnails`.
 */
export async function saveFileLocally(
  file: File,
  subfolder: "videos" | "thumbnails"
): Promise<UploadResult> {
  if (process.env.VERCEL === "1") {
    throw new Error(
      "Le stockage sur disque local n'est pas disponible sur Vercel (système de fichiers en lecture seule). Utilisez le mode « Lien externe (HLS / MP4 / Image URL) » ou configurez un stockage cloud."
    );
  }

  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);

  const timestamp = Date.now();
  const originalName = file.name || (subfolder === "videos" ? "video.mp4" : "cover.jpg");
  const ext = path.extname(originalName) || (subfolder === "videos" ? ".mp4" : ".jpg");
  
  // Clean filename: remove accents, spaces, special chars
  const baseName = path
    .basename(originalName, ext)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // strip accents
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "") || "media";

  const safeExt = ext.toLowerCase().replace(/[^a-z0-9.]/g, "");
  const fileName = `${timestamp}-${baseName}${safeExt}`;

  // Target directory inside public/uploads/
  const uploadDir = path.join(process.cwd(), "public", "uploads", subfolder);

  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }

  const filePath = path.join(uploadDir, fileName);
  await fs.promises.writeFile(filePath, buffer);

  // Public URL served by Next.js static files or streaming endpoint
  const publicUrl = `/uploads/${subfolder}/${fileName}`;

  return {
    url: publicUrl,
    path: filePath,
    size: buffer.length,
  };
}
