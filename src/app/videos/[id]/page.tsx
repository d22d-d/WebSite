"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Play,
  Clock,
  Globe,
  Calendar,
  Star,
  CheckCircle2,
  ShieldCheck,
  Smartphone,
  User,
  ArrowRight,
  MessageSquare,
  Lock,
} from "lucide-react";
import { formatPriceXAF, formatDuration, formatDate } from "@/lib/utils";
import CheckoutModal from "@/components/CheckoutModal";

export default function VideoDetailPage() {
  const params = useParams();
  const router = useRouter();
  const videoId = params.id as string;

  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);

  // Review state
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewMessage, setReviewMessage] = useState("");

  const fetchVideo = async () => {
    try {
      const res = await fetch(`/api/videos/${videoId}`);
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (videoId) fetchVideo();
  }, [videoId]);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingReview(true);
    setReviewMessage("");

    try {
      const res = await fetch(`/api/videos/${videoId}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating, comment }),
      });

      const json = await res.json();
      if (res.ok) {
        setReviewMessage("Avis enregistré avec succès !");
        setComment("");
        fetchVideo();
      } else {
        setReviewMessage(json.error || "Erreur enregistrement.");
      }
    } catch {
      setReviewMessage("Erreur serveur.");
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="py-24 text-center">
        <div className="w-8 h-8 border-2 border-[#E50914] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-xs text-[#71767B]">Chargement...</p>
      </div>
    );
  }

  if (!data || !data.video) {
    return (
      <div className="py-24 text-center space-y-4">
        <h2 className="text-lg font-bold text-white">Vidéo introuvable</h2>
        <p className="text-xs text-[#71767B]">Cette vidéo n'existe pas ou a été retirée.</p>
        <Link href="/" className="px-4 py-2 bg-[#E50914] rounded-full text-white text-xs font-bold inline-block">
          Retour au catalogue
        </Link>
      </div>
    );
  }

  const { video, isPurchased, isSeller, isAdmin, canAccessFullVideo } = data;
  const tags = JSON.parse(video.tags || "[]");
  const avgRating =
    video.reviews.length > 0
      ? (video.reviews.reduce((acc: number, r: any) => acc + r.rating, 0) / video.reviews.length).toFixed(1)
      : null;

  return (
    <div className="space-y-8 sm:space-y-12 pb-16">
      {/* Detail Layout (Responsive: Stack on Mobile, Grid on Desktop) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
        {/* Left 2 Cols: Player Box / Preview & Info */}
        <div className="lg:col-span-2 space-y-6">
          {/* Video Preview Box */}
          <div className="relative aspect-video w-full bg-[#0A0A0A] border border-[#222222] rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xl">
            {canAccessFullVideo && video.previewHlsPrefix ? (
              <video
                src={video.previewHlsPrefix.endsWith('.m3u8') ? undefined : video.previewHlsPrefix}
                poster={video.thumbnailUrl}
                controls
                className="w-full h-full object-contain bg-black"
                playsInline
              />
            ) : canAccessFullVideo ? (
              <div className="relative w-full h-full">
                <img
                  src={video.thumbnailUrl || "https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?w=800"}
                  alt={video.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                  <div className="text-center p-4">
                    <div className="w-12 h-12 rounded-full bg-[#E50914] text-white flex items-center justify-center mx-auto mb-2 shadow-xl shadow-[#E50914]/40">
                      <Play className="w-5 h-5 ml-0.5 fill-current" />
                    </div>
                    <span className="text-xs font-semibold text-white">Extrait disponible</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="relative w-full h-full">
                <img
                  src={video.thumbnailUrl || "https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?w=800"}
                  alt={video.title}
                  className="w-full h-full object-cover blur-sm scale-105"
                />
                <div className="absolute inset-0 bg-black/75 flex flex-col items-center justify-center gap-4 p-4">
                  <div className="w-16 h-16 rounded-full bg-[#141414] border border-[#333] flex items-center justify-center shadow-2xl">
                    <Lock className="w-7 h-7 text-[#71767B]" />
                  </div>
                  <div className="text-center space-y-1.5">
                    <p className="text-white font-black text-sm sm:text-base">Contenu protégé</p>
                    <p className="text-xs text-[#71767B]">Achetez cette vidéo pour la regarder en illimité</p>
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-[#E50914] font-bold bg-[#E50914]/10 border border-[#E50914]/30 px-3 py-1.5 rounded-full">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Paiement Mobile Money requis</span>
                  </div>
                </div>
              </div>
            )}

            <div className="absolute top-3 left-3 bg-black/90 border border-[#2A2A2A] text-white text-[10px] font-bold px-2.5 py-1 rounded-md uppercase tracking-wider backdrop-blur-md">
              {video.category.name}
            </div>
          </div>

          {/* Video Info Header */}
          <div className="space-y-4">
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-white leading-tight">
              {video.title}
            </h1>

            {/* Badges */}
            <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-xs text-[#71767B]">
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                <span className="text-white font-medium">{formatDuration(video.durationSeconds)}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" />
                <span>{formatDate(video.publishedAt)}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5" />
                <span className="uppercase text-white font-medium">{video.language}</span>
              </div>
              {avgRating && (
                <div className="flex items-center gap-1 text-amber-400 font-bold">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  <span>{avgRating} ({video.reviews.length} avis)</span>
                </div>
              )}
            </div>

            {/* Description */}
            <div className="pt-4 border-t border-[#1F1F1F]">
              <h3 className="text-xs font-bold text-[#71767B] uppercase tracking-wider mb-2">
                Description du contenu
              </h3>
              <p className="text-xs sm:text-sm text-[#A3A3A3] whitespace-pre-line leading-relaxed">
                {video.description}
              </p>
            </div>

            {/* Tags */}
            {tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {tags.map((t: string) => (
                  <span
                    key={t}
                    className="px-2.5 py-1 bg-[#141414] border border-[#222222] text-[#71767B] rounded-full text-[11px]"
                  >
                    #{t}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right 1 Col: Purchase Card & Creator Box */}
        <div className="space-y-6">
          {/* Purchase Box */}
          <div className="bg-[#141414] border border-[#262626] rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-xl space-y-4">
            <div className="flex items-baseline justify-between">
              <span className="text-[11px] uppercase font-bold tracking-wider text-[#71767B]">
                Tarif d'accès
              </span>
              <span className="text-2xl sm:text-3xl font-black text-white">
                {formatPriceXAF(video.priceXaf)}
              </span>
            </div>

            {isPurchased ? (
              <div className="space-y-3">
                <div className="p-3 bg-emerald-950/30 border border-emerald-500/30 rounded-xl flex items-center gap-2 text-emerald-400 text-xs">
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                  <span>
                    {isSeller
                      ? "Vous êtes l'auteur de cette vidéo."
                      : "Vidéo acquise et disponible dans votre liste."}
                  </span>
                </div>

                <Link
                  href={`/watch/${video.id}`}
                  className="w-full bg-[#E50914] hover:bg-[#F40612] text-white font-bold py-3.5 rounded-full shadow-lg shadow-[#E50914]/30 flex items-center justify-center gap-2 transition-all hover:scale-[1.02]"
                >
                  <Play className="w-4 h-4 fill-current ml-0.5" />
                  <span>Lancer la lecture</span>
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => setIsCheckoutOpen(true)}
                  className="w-full bg-[#E50914] hover:bg-[#F40612] text-white font-bold py-3.5 rounded-full shadow-lg shadow-[#E50914]/25 flex items-center justify-center gap-2 transition-all hover:scale-[1.02]"
                >
                  <Smartphone className="w-4 h-4" />
                  <span>Acheter avec Mobile Money</span>
                </button>
                <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#71767B]">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#E50914]" />
                  <span>MTN MoMo & Orange Money sécurisé</span>
                </div>
              </div>
            )}

            <div className="pt-3 border-t border-[#1F1F1F] space-y-2 text-xs text-[#71767B]">
              <div className="flex justify-between">
                <span>Accès</span>
                <span className="text-white font-medium">Illimité & Définitif</span>
              </div>
              <div className="flex justify-between">
                <span>Qualité</span>
                <span className="text-white font-medium">HLS Adaptatif Ultra</span>
              </div>
              <div className="flex justify-between">
                <span>Support</span>
                <span className="text-white font-medium">Mobile, Tablette, PC</span>
              </div>
            </div>
          </div>

          {/* Author Card */}
          <div className="bg-[#141414] border border-[#262626] rounded-2xl sm:rounded-3xl p-5 shadow-xl space-y-3">
            <span className="text-[10px] uppercase font-bold tracking-wider text-[#71767B] block">
              Créateur
            </span>
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-[#202020] overflow-hidden flex-shrink-0 border border-[#2E2E2E]">
                {video.seller.avatarUrl ? (
                  <img src={video.seller.avatarUrl} alt="" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[#71767B]">
                    <User className="w-5 h-5" />
                  </div>
                )}
              </div>
              <div>
                <h4 className="font-bold text-white text-sm">{video.seller.displayName}</h4>
                <p className="text-[11px] text-[#E50914] font-medium">
                  {video.seller._count.videos} vidéo{video.seller._count.videos > 1 ? "s" : ""}
                </p>
              </div>
            </div>
            {video.seller.bio && (
              <p className="text-xs text-[#71767B] leading-relaxed">
                {video.seller.bio}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Reviews Section */}
      <div className="pt-6 sm:pt-8 border-t border-[#1F1F1F] space-y-5">
        <h3 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-[#E50914]" />
          <span>Avis des acheteurs ({video.reviews.length})</span>
        </h3>

        {/* Submit Review Form */}
        {isPurchased && (
          <form onSubmit={handleReviewSubmit} className="bg-[#141414] border border-[#262626] rounded-2xl p-4 sm:p-5 space-y-3 max-w-xl">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">
              Donner votre note
            </h4>

            {reviewMessage && (
              <p className="text-xs text-emerald-400 font-semibold">{reviewMessage}</p>
            )}

            <div>
              <div className="flex gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className="p-1 hover:scale-110 transition-transform"
                  >
                    <Star
                      className={`w-5 h-5 ${
                        star <= rating
                          ? "fill-amber-400 text-amber-400"
                          : "text-[#333333]"
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <textarea
                required
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Votre retour d'expérience sur cette formation..."
                className="w-full bg-[#0A0A0A] border border-[#262626] rounded-xl p-3 text-xs text-white focus:outline-none focus:border-[#E50914]"
              />
            </div>

            <button
              type="submit"
              disabled={submittingReview}
              className="px-4 py-2 bg-[#E50914] hover:bg-[#F40612] text-white rounded-full text-xs font-bold shadow"
            >
              {submittingReview ? "Envoi..." : "Publier mon avis"}
            </button>
          </form>
        )}

        {/* Reviews List */}
        {video.reviews.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            {video.reviews.map((rev: any) => (
              <div key={rev.id} className="bg-[#141414] border border-[#262626] rounded-xl p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">{rev.buyer.displayName}</span>
                  <div className="flex gap-0.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-3 h-3 ${s <= rev.rating ? "fill-amber-400 text-amber-400" : "text-[#2a2a2a]"}`}
                      />
                    ))}
                  </div>
                </div>
                <p className="text-xs text-[#A3A3A3] leading-relaxed">{rev.comment}</p>
                <span className="text-[10px] text-[#71767B] block">{formatDate(rev.createdAt)}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-[#71767B]">Aucun avis pour l'instant.</p>
        )}
      </div>

      {/* Checkout Modal */}
      <CheckoutModal
        videoId={video.id}
        videoTitle={video.title}
        priceXaf={video.priceXaf}
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
      />
    </div>
  );
}
