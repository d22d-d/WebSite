import Link from "next/link";
import { Play, Star, Clock, User, CheckCircle } from "lucide-react";
import { formatPriceXAF, formatDuration } from "@/lib/utils";

export interface VideoCardProps {
  id: string;
  title: string;
  description?: string;
  priceXaf: number;
  durationSeconds: number;
  thumbnailUrl?: string | null;
  category?: {
    name: string;
    slug: string;
  };
  seller: {
    id: string;
    displayName: string;
    avatarUrl?: string | null;
  };
  reviews?: { rating: number }[];
  isPurchased?: boolean;
}

export default function VideoCard({
  id,
  title,
  priceXaf,
  durationSeconds,
  thumbnailUrl,
  category,
  seller,
  reviews = [],
  isPurchased = false,
}: VideoCardProps) {
  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length).toFixed(1)
      : null;

  return (
    <div className="group bg-[#141414] hover:bg-[#1a1a1a] border border-[#262626] hover:border-[#383838] rounded-xl sm:rounded-2xl overflow-hidden transition-all duration-300 hover:shadow-2xl hover:shadow-red-950/20 hover:-translate-y-1 flex flex-col justify-between">
      {/* Thumbnail Area */}
      <div>
        <Link
          href={isPurchased ? `/watch/${id}` : `/videos/${id}`}
          className="relative aspect-video w-full bg-[#0a0a0a] overflow-hidden block"
        >
          <img
            src={thumbnailUrl || "https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?w=800"}
            alt={title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
            loading="lazy"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent opacity-80" />

          {/* Netflix-style Hover Play Overlay */}
          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/40 backdrop-blur-[1px]">
            <div className="w-11 h-11 sm:w-13 sm:h-13 rounded-full bg-[#E50914] text-white flex items-center justify-center shadow-xl shadow-[#E50914]/40 transform group-hover:scale-110 transition-transform">
              <Play className="w-5 h-5 ml-0.5 fill-current" />
            </div>
          </div>

          {/* Duration Badge */}
          <div className="absolute bottom-2 right-2 bg-black/90 text-white text-[10px] font-bold px-2 py-0.5 rounded-md flex items-center gap-1 border border-white/10 backdrop-blur-sm">
            <Clock className="w-3 h-3 text-[#A3A3A3]" />
            <span>{formatDuration(durationSeconds)}</span>
          </div>

          {/* Category Pill */}
          {category && (
            <div className="absolute top-2 left-2 bg-black/90 border border-[#262626] text-white text-[9px] font-bold px-2 py-0.5 rounded uppercase tracking-wider backdrop-blur-sm">
              {category.name}
            </div>
          )}

          {/* Purchased Pill */}
          {isPurchased && (
            <div className="absolute top-2 right-2 bg-emerald-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 shadow">
              <CheckCircle className="w-3 h-3" />
              <span>Acheté</span>
            </div>
          )}
        </Link>

        {/* Details Content */}
        <div className="p-3.5 sm:p-4 space-y-2.5">
          <Link href={isPurchased ? `/watch/${id}` : `/videos/${id}`}>
            <h3 className="font-bold text-white text-sm sm:text-base leading-snug line-clamp-2 group-hover:text-[#E50914] transition-colors">
              {title}
            </h3>
          </Link>

          {/* Author */}
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-[#202020] overflow-hidden flex-shrink-0 border border-[#2e2e2e]">
              {seller.avatarUrl ? (
                <img src={seller.avatarUrl} alt={seller.displayName} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[#71767B]">
                  <User className="w-3 h-3" />
                </div>
              )}
            </div>
            <span className="text-xs text-[#71767B] group-hover:text-[#A3A3A3] truncate">
              {seller.displayName}
            </span>
          </div>
        </div>
      </div>

      {/* Footer Info (Price / Rating) */}
      <div className="p-3.5 sm:p-4 pt-0 border-t border-[#1F1F1F] mt-2 flex items-center justify-between">
        <div className="flex items-center gap-1 text-xs">
          {avgRating ? (
            <div className="flex items-center gap-1 text-amber-400 font-bold">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              <span>{avgRating}</span>
              <span className="text-[#71767B] font-normal text-[11px]">({reviews.length})</span>
            </div>
          ) : (
            <span className="text-[#71767B] text-[11px]">Nouveau</span>
          )}
        </div>

        <div>
          {isPurchased ? (
            <Link
              href={`/watch/${id}`}
              className="text-xs font-bold text-[#E50914] hover:text-[#F40612] transition-colors"
            >
              Regarder →
            </Link>
          ) : (
            <span className="font-black text-sm text-white">
              {formatPriceXAF(priceXaf)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
