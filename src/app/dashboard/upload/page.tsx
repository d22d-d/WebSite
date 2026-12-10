"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  Upload,
  CheckCircle2,
  AlertCircle,
  Loader2,
  FileVideo,
  Image as ImageIcon,
  Check,
  Play,
  Clock,
  Sparkles,
  ArrowRight,
  Eye,
} from "lucide-react";
import { formatPriceXAF, formatDuration } from "@/lib/utils";

export default function UploadVideoPage() {
  const [categories, setCategories] = useState<any[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [priceXaf, setPriceXaf] = useState(2500);
  const [durationSeconds, setDurationSeconds] = useState(2700); // 45 min default
  const [tagsInput, setTagsInput] = useState("formation, cameroun, tech");

  // Real Upload Files
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [thumbnailPreview, setThumbnailPreview] = useState<string>("");

  // External URL Mode fallback
  const [useExternalUrl, setUseExternalUrl] = useState(false);
  const [externalVideoUrl, setExternalVideoUrl] = useState("");
  const [externalThumbUrl, setExternalThumbUrl] = useState("");

  // Upload Progress & State
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStepName, setUploadStepName] = useState("");
  const [isDone, setIsDone] = useState(false);
  const [createdVideo, setCreatedVideo] = useState<any>(null);
  const [error, setError] = useState("");

  const videoInputRef = useRef<HTMLInputElement>(null);
  const thumbInputRef = useRef<HTMLInputElement>(null);

  // Fetch real categories from database
  useEffect(() => {
    fetch("/api/categories")
      .then((res) => res.json())
      .then((data) => {
        if (data.categories && data.categories.length > 0) {
          setCategories(data.categories);
          setCategoryId(data.categories[0].id);
        } else {
          // Fallback if empty
          setCategories([
            { id: "dev-tech", name: "Développement & Tech" },
            { id: "design-graphisme", name: "Design & Graphisme" },
            { id: "business-entrepreneuriat", name: "Business & Entrepreneuriat" },
            { id: "cinema-videographie", name: "Cinéma & Vidéographie" },
            { id: "musique-audio", name: "Musique & Audio" },
            { id: "langues-education", name: "Langues & Éducation" },
          ]);
          setCategoryId("dev-tech");
        }
      })
      .catch((err) => {
        console.error("Error fetching categories:", err);
      });
  }, []);

  // Handle Video Selection & Auto-detect duration
  const handleVideoSelect = (file: File) => {
    setVideoFile(file);
    setError("");

    // Detect duration using temporary video object
    try {
      const video = document.createElement("video");
      video.preload = "metadata";
      video.onloadedmetadata = () => {
        window.URL.revokeObjectURL(video.src);
        if (video.duration && !isNaN(video.duration)) {
          setDurationSeconds(Math.round(video.duration));
        }
      };
      video.onerror = () => {
        // Fallback silently if format isn't previewable in browser
        window.URL.revokeObjectURL(video.src);
      };
      video.src = URL.createObjectURL(file);
    } catch {
      // Default duration remains
    }
  };

  // Handle Thumbnail Selection & Preview
  const handleThumbnailSelect = (file: File) => {
    setThumbnailFile(file);
    try {
      setThumbnailPreview(URL.createObjectURL(file));
    } catch {
      // ignore
    }
  };

  // Upload file with real progress using XMLHttpRequest
  const uploadFileWithProgress = (file: File, type: "video" | "thumbnail", onProgress: (pct: number) => void): Promise<string> => {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      const formData = new FormData();
      formData.append("file", file);
      formData.append("type", type);

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          const percent = Math.round((event.loaded / event.total) * 100);
          onProgress(percent);
        }
      };

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            const data = JSON.parse(xhr.responseText);
            if (data.url) {
              resolve(data.url);
            } else {
              reject(new Error(data.error || "Upload échoué"));
            }
          } catch {
            reject(new Error("Réponse serveur invalide"));
          }
        } else {
          try {
            const data = JSON.parse(xhr.responseText);
            reject(new Error(data.error || `Erreur upload (${xhr.status})`));
          } catch {
            reject(new Error(`Erreur upload HTTP ${xhr.status}`));
          }
        }
      };

      xhr.onerror = () => reject(new Error("Erreur de connexion réseau lors du téléversement."));
      xhr.open("POST", "/api/upload");
      xhr.send(formData);
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!title.trim() || !description.trim() || !categoryId) {
      setError("Veuillez renseigner toutes les informations obligatoires.");
      return;
    }

    if (!useExternalUrl && !videoFile) {
      setError("Veuillez sélectionner un fichier vidéo à téléverser.");
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);

    try {
      let finalVideoUrl = externalVideoUrl;
      let finalThumbUrl = externalThumbUrl || "https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?w=800";

      // 1. Upload Thumbnail if file provided
      if (!useExternalUrl && thumbnailFile) {
        setUploadStepName("Téléversement de l'image de couverture...");
        finalThumbUrl = await uploadFileWithProgress(thumbnailFile, "thumbnail", () => {});
      }

      // 2. Upload Video file if provided
      if (!useExternalUrl && videoFile) {
        setUploadStepName(`Téléversement de la vidéo (${(videoFile.size / (1024 * 1024)).toFixed(1)} Mo)...`);
        finalVideoUrl = await uploadFileWithProgress(videoFile, "video", (pct) => {
          setUploadProgress(pct);
        });
      }

      // 3. Register Video in Database
      setUploadStepName("Enregistrement de la formation...");
      const tags = tagsInput
        .split(",")
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean);

      const res = await fetch("/api/seller/videos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          categoryId,
          priceXaf,
          durationSeconds,
          thumbnailUrl: finalThumbUrl,
          videoUrl: finalVideoUrl,
          tags,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Erreur lors de l'enregistrement de la vidéo.");
      }

      setCreatedVideo(data.video);
      setIsDone(true);
    } catch (err: any) {
      setError(err.message || "Erreur lors de la publication de la vidéo.");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 sm:space-y-8 pb-16 px-1">
      {/* Header */}
      <div className="border-b border-[#202020] pb-4">
        <h1 className="text-2xl sm:text-3xl font-black text-white flex items-center gap-3">
          <Upload className="w-6 h-6 sm:w-7 sm:h-7 text-[#E50914]" />
          <span>Publier et Vendre une Vidéo</span>
        </h1>
        <p className="text-xs sm:text-sm text-[#71767B] mt-1">
          Téléversez vos fichiers vidéo, fixez votre prix en XAF et monétisez par Mobile Money.
        </p>
      </div>

      {isDone ? (
        <div className="bg-[#141414] border border-[#262626] rounded-2xl sm:rounded-3xl p-6 sm:p-8 text-center space-y-4 shadow-2xl">
          <div className="w-14 h-14 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-white">
            {createdVideo?.status === "PUBLISHED"
              ? "Vidéo publiée avec succès !"
              : "Vidéo téléversée et enregistrée !"}
          </h2>
          <p className="text-xs sm:text-sm text-[#A3A3A3] max-w-md mx-auto leading-relaxed">
            {createdVideo?.status === "PUBLISHED"
              ? "Votre vidéo est immédiatement accessible dans le catalogue et prête à être visionnée ou achetée."
              : "Votre vidéo a été stockée avec succès sur le serveur et transmise à la modération. Une fois validée par l'administrateur, elle sera disponible à l'achat sur le catalogue."}
          </p>

          <div className="flex flex-col sm:flex-row justify-center gap-2.5 pt-4">
            {createdVideo?.id && (
              <Link
                href={`/videos/${createdVideo.id}`}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#E50914] hover:bg-[#F40612] text-white rounded-full text-xs sm:text-sm font-bold shadow-lg shadow-[#E50914]/30 transition-all hover:scale-105"
              >
                <Eye className="w-4 h-4" />
                <span>Voir ma vidéo</span>
              </Link>
            )}
            <Link
              href="/dashboard/seller"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#202020] hover:bg-[#2A2A2A] text-white rounded-full text-xs sm:text-sm font-semibold transition-colors"
            >
              Aller à mon espace vendeur
            </Link>
            <button
              onClick={() => {
                setIsDone(false);
                setCreatedVideo(null);
                setTitle("");
                setDescription("");
                setVideoFile(null);
                setThumbnailFile(null);
                setThumbnailPreview("");
              }}
              className="px-5 py-2.5 bg-[#181818] hover:bg-[#222] text-[#A3A3A3] hover:text-white rounded-full text-xs font-semibold transition-colors"
            >
              Publier une autre vidéo
            </button>
          </div>
        </div>
      ) : isUploading ? (
        <div className="bg-[#141414] border border-[#262626] rounded-2xl sm:rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5 text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#E50914]/15 text-[#E50914] flex items-center justify-center mx-auto">
            <Loader2 className="w-6 h-6 animate-spin" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">Téléversement en cours</h3>
            <p className="text-xs text-[#71767B] mt-1">{uploadStepName}</p>
          </div>

          {/* Progress bar */}
          <div className="space-y-1.5 max-w-md mx-auto">
            <div className="flex justify-between text-xs font-bold">
              <span className="text-[#71767B]">Progression</span>
              <span className="text-[#E50914]">{uploadProgress}%</span>
            </div>
            <div className="w-full h-2 bg-[#202020] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#E50914] transition-all duration-300"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          </div>
          <p className="text-[11px] text-[#555555]">
            Veuillez ne pas fermer cette page pendant le téléversement du fichier.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="bg-[#141414] border border-[#262626] rounded-2xl sm:rounded-3xl p-5 sm:p-7 space-y-5 shadow-xl">
          {error && (
            <div className="p-3 bg-red-950/40 border border-red-500/30 text-red-300 text-xs rounded-xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Video File Picker (Drag & drop / File input) */}
          <div>
            <label className="block text-[11px] font-bold text-[#A3A3A3] uppercase tracking-wider mb-2">
              Fichier Vidéo (MP4, WebM, MOV) *
            </label>

            {!useExternalUrl ? (
              <div>
                <input
                  ref={videoInputRef}
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime,video/mkv"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleVideoSelect(file);
                  }}
                />

                {videoFile ? (
                  <div className="p-4 bg-[#0A0A0A] border border-[#2A2A2A] rounded-xl flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-[#E50914]/15 text-[#E50914] flex items-center justify-center">
                        <FileVideo className="w-5 h-5" />
                      </div>
                      <div>
                        <span className="text-xs font-bold text-white block truncate max-w-[200px] sm:max-w-xs">
                          {videoFile.name}
                        </span>
                        <span className="text-[10px] text-[#71767B]">
                          {(videoFile.size / (1024 * 1024)).toFixed(2)} Mo • Durée détectée : {formatDuration(durationSeconds)}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => videoInputRef.current?.click()}
                      className="px-3 py-1 bg-[#202020] hover:bg-[#2A2A2A] text-white rounded-lg text-xs font-semibold"
                    >
                      Changer
                    </button>
                  </div>
                ) : (
                  <div
                    onClick={() => videoInputRef.current?.click()}
                    className="border-2 border-dashed border-[#282828] hover:border-[#E50914] bg-[#0A0A0A] rounded-2xl p-6 sm:p-8 text-center cursor-pointer transition-colors space-y-2 group"
                  >
                    <div className="w-10 h-10 rounded-full bg-[#1A1A1A] group-hover:bg-[#E50914]/15 text-[#71767B] group-hover:text-[#E50914] flex items-center justify-center mx-auto transition-colors">
                      <FileVideo className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-white block">
                        Cliquez pour sélectionner votre fichier vidéo
                      </span>
                      <span className="text-[11px] text-[#71767B]">
                        Formats acceptés : MP4, WebM, MOV (jusqu'à 500 Mo)
                      </span>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <input
                type="text"
                value={externalVideoUrl}
                onChange={(e) => setExternalVideoUrl(e.target.value)}
                placeholder="https://.../manifest.m3u8 ou lien vidéo direct"
                className="w-full bg-[#0A0A0A] border border-[#262626] rounded-xl px-3.5 py-2 text-xs sm:text-sm text-white focus:outline-none focus:border-[#E50914]"
              />
            )}

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setUseExternalUrl(!useExternalUrl)}
                className="text-[11px] text-[#71767B] hover:text-[#E50914] underline"
              >
                {useExternalUrl ? "← Téléverser un fichier depuis mon appareil" : "Ou utiliser un lien de streaming externe (HLS / m3u8) →"}
              </button>
            </div>
          </div>

          {/* Thumbnail File Picker */}
          <div>
            <label className="block text-[11px] font-bold text-[#A3A3A3] uppercase tracking-wider mb-2">
              Miniature / Image de couverture
            </label>

            {!useExternalUrl ? (
              <div>
                <input
                  ref={thumbInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleThumbnailSelect(file);
                  }}
                />

                {thumbnailPreview ? (
                  <div className="p-3 bg-[#0A0A0A] border border-[#2A2A2A] rounded-xl flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <img
                        src={thumbnailPreview}
                        alt="Preview"
                        className="w-14 h-9 object-cover rounded-md border border-[#2E2E2E]"
                      />
                      <span className="text-xs text-white font-medium truncate max-w-[200px]">
                        {thumbnailFile?.name || "Image sélectionnée"}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => thumbInputRef.current?.click()}
                      className="px-3 py-1 bg-[#202020] hover:bg-[#2A2A2A] text-white rounded-lg text-xs font-semibold"
                    >
                      Changer
                    </button>
                  </div>
                ) : (
                  <div
                    onClick={() => thumbInputRef.current?.click()}
                    className="border border-dashed border-[#2A2A2A] hover:border-[#444] bg-[#0A0A0A] rounded-xl p-3 text-center cursor-pointer transition-colors flex items-center justify-center gap-2 text-xs text-[#71767B]"
                  >
                    <ImageIcon className="w-4 h-4 text-[#A3A3A3]" />
                    <span>Choisir une image de couverture (JPG, PNG, WebP)</span>
                  </div>
                )}
              </div>
            ) : (
              <input
                type="url"
                value={externalThumbUrl}
                onChange={(e) => setExternalThumbUrl(e.target.value)}
                placeholder="https://images.unsplash.com/photo-..."
                className="w-full bg-[#0A0A0A] border border-[#262626] rounded-xl px-3.5 py-2 text-xs sm:text-sm text-white focus:outline-none focus:border-[#E50914]"
              />
            )}
          </div>

          {/* Title */}
          <div>
            <label className="block text-[11px] font-bold text-[#A3A3A3] uppercase tracking-wider mb-1">
              Titre de la vidéo *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="ex. Masterclass Complète Développement Web"
              className="w-full bg-[#0A0A0A] border border-[#262626] rounded-xl px-3.5 py-2 text-xs sm:text-sm text-white focus:outline-none focus:border-[#E50914]"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-[11px] font-bold text-[#A3A3A3] uppercase tracking-wider mb-1">
              Description complète *
            </label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Présentez les compétences acquises dans cette vidéo..."
              className="w-full bg-[#0A0A0A] border border-[#262626] rounded-xl p-3 text-xs sm:text-sm text-white focus:outline-none focus:border-[#E50914]"
            />
          </div>

          {/* Category & Price */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <div>
              <label className="block text-[11px] font-bold text-[#A3A3A3] uppercase tracking-wider mb-1">
                Catégorie *
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full bg-[#0A0A0A] border border-[#262626] rounded-xl px-3 py-2 text-xs sm:text-sm text-white focus:outline-none focus:border-[#E50914]"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#A3A3A3] uppercase tracking-wider mb-1">
                Prix de vente en XAF (Min 500 XAF) *
              </label>
              <input
                type="number"
                min={500}
                step={100}
                required
                value={priceXaf}
                onChange={(e) => setPriceXaf(Number(e.target.value))}
                className="w-full bg-[#0A0A0A] border border-[#262626] rounded-xl px-3 py-2 text-xs sm:text-sm text-white font-black focus:outline-none focus:border-[#E50914]"
              />
              <span className="text-[10px] text-[#71767B] mt-0.5 block">
                Part créateur : {formatPriceXAF(Math.round(priceXaf * 0.85))} (après 15% commission)
              </span>
            </div>
          </div>

          {/* Tags */}
          <div>
            <label className="block text-[11px] font-bold text-[#A3A3A3] uppercase tracking-wider mb-1">
              Tags (mots-clés séparés par des virgules)
            </label>
            <input
              type="text"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="formation, cameroun, tech"
              className="w-full bg-[#0A0A0A] border border-[#262626] rounded-xl px-3.5 py-2 text-xs sm:text-sm text-white focus:outline-none focus:border-[#E50914]"
            />
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isUploading}
            className="w-full bg-[#E50914] hover:bg-[#F40612] text-white font-bold py-3.5 rounded-full shadow-lg shadow-[#E50914]/25 flex items-center justify-center gap-2 transition-all disabled:opacity-50 text-xs sm:text-sm hover:scale-[1.01]"
          >
            {isUploading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Publier ma vidéo sur VidéoMarket</span>
              </>
            )}
          </button>
        </form>
      )}
    </div>
  );
}
