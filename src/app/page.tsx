import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import VideoCard from "@/components/VideoCard";
import {
  Play,
  Film,
  Smartphone,
  ShieldCheck,
  Zap,
  TrendingUp,
  Search,
  Sparkles,
  ArrowRight,
  Flame,
} from "lucide-react";

interface PageProps {
  searchParams: Promise<{
    category?: string;
    search?: string;
    sort?: string;
  }>;
}

export default async function HomePage({ searchParams }: PageProps) {
  const { category = "all", search = "", sort = "recent" } = await searchParams;
  const session = await getCurrentUser();

  // Load categories
  const categories = await prisma.category.findMany({
    orderBy: { name: "asc" },
  });

  // Query videos
  const where: any = {
    status: "PUBLISHED",
  };

  if (category && category !== "all") {
    where.category = { slug: category };
  }

  if (search) {
    where.OR = [
      { title: { contains: search, mode: "insensitive" } },
      { description: { contains: search, mode: "insensitive" } },
      { tags: { contains: search, mode: "insensitive" } },
    ];
  }

  let orderBy: any = { publishedAt: "desc" };
  if (sort === "price_asc") {
    orderBy = { priceXaf: "asc" };
  } else if (sort === "price_desc") {
    orderBy = { priceXaf: "desc" };
  }

  const videos = await prisma.video.findMany({
    where,
    orderBy,
    include: {
      category: true,
      seller: {
        select: {
          id: true,
          displayName: true,
          avatarUrl: true,
        },
      },
      reviews: {
        select: {
          rating: true,
        },
      },
    },
  });

  // Featured hero video (first video in list)
  const featuredVideo = videos.length > 0 ? videos[0] : null;

  // User purchased videos
  let userPurchasedIds: string[] = [];
  if (session) {
    const purchases = await prisma.purchase.findMany({
      where: { buyerId: session.id },
      select: { videoId: true },
    });
    userPurchasedIds = purchases.map((p) => p.videoId);
  }

  return (
    <div className="space-y-8 sm:space-y-12 pb-16">
      {/* Netflix x X Cinematic Hero Billboard */}
      <section className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-[#0a0a0a] border border-[#222222]">
        {/* Backdrop background with dark gradient vignette */}
        <div className="absolute inset-0 z-0">
          <img
            src={featuredVideo?.thumbnailUrl || "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=1600"}
            alt="Hero Backdrop"
            className="w-full h-full object-cover opacity-25 filter blur-sm scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/80 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-black via-black/90 to-transparent" />
        </div>

        {/* Hero Content */}
        <div className="relative z-10 p-5 sm:p-10 md:p-14 max-w-3xl space-y-4 sm:space-y-6">
          {/* Top Pill (clean X minimalist aesthetic) */}
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-white text-[11px] font-semibold backdrop-blur-md">
            <Flame className="w-3.5 h-3.5 text-[#E50914] fill-current" />
            <span>Formations & Masterclasses Exclusives</span>
          </div>

          {/* Main Title */}
          <h1 className="text-3xl sm:text-5xl md:text-6xl font-black text-white tracking-tight leading-[1.1]">
            Regardez. Apprenez.{" "}
            <span className="text-[#E50914]">Vendez.</span>
          </h1>

          <p className="text-[#A3A3A3] text-xs sm:text-sm md:text-base leading-relaxed max-w-2xl">
            La plateforme de streaming vidéo haute performance en Afrique francophone. Accédez à des formations uniques en streaming protégé et encaissez vos revenus directement par Mobile Money.
          </p>

          {/* CTA Buttons (Netflix style: Red Primary + Transparent Dark Secondary) */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            {featuredVideo ? (
              <Link
                href={`/videos/${featuredVideo.id}`}
                className="inline-flex items-center gap-2 bg-[#E50914] hover:bg-[#F40612] text-white font-bold text-xs sm:text-sm px-5 sm:px-6 py-3 rounded-full shadow-lg shadow-[#E50914]/30 transition-all hover:scale-105"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Découvrir la sélection</span>
              </Link>
            ) : (
              <Link
                href="/dashboard/upload"
                className="inline-flex items-center gap-2 bg-[#E50914] hover:bg-[#F40612] text-white font-bold text-xs sm:text-sm px-5 sm:px-6 py-3 rounded-full shadow-lg shadow-[#E50914]/30 transition-all"
              >
                <span>Publier une vidéo</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            )}

            <Link
              href="/dashboard/upload"
              className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white font-bold text-xs sm:text-sm px-5 sm:px-6 py-3 rounded-full border border-white/15 backdrop-blur-sm transition-all"
            >
              <span>Espace Créateur</span>
            </Link>
          </div>

          {/* Key Value Points (X minimalistic badges) */}
          <div className="pt-4 sm:pt-6 border-t border-white/10 grid grid-cols-2 sm:grid-cols-3 gap-3 text-[11px] sm:text-xs text-[#71767B]">
            <div className="flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-emerald-400 flex-shrink-0" />
              <span className="text-white font-medium">MTN & Orange Money</span>
            </div>
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-[#E50914] flex-shrink-0" />
              <span className="text-white font-medium">Streaming HLS Adaptatif</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-blue-400 flex-shrink-0" />
              <span className="text-white font-medium">Protection Anti-Piratage</span>
            </div>
          </div>
        </div>
      </section>

      {/* Catalog & Filter Section */}
      <section id="catalog" className="space-y-6">
        {/* Category Carousel / Tabs (Netflix horizontal pill style) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#202020] pb-4">
          <div>
            <h2 className="text-lg sm:text-2xl font-black text-white flex items-center gap-2">
              <Film className="w-5 h-5 sm:w-6 sm:h-6 text-[#E50914]" />
              <span>Catalogue & Nouveautés</span>
            </h2>
            <p className="text-xs text-[#71767B] mt-0.5">
              {videos.length} vidéo{videos.length > 1 ? "s" : ""} disponible{videos.length > 1 ? "s" : ""}
            </p>
          </div>

          {/* Category Pills (responsive horizontal slider) */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 sm:pb-0 scrollbar-none max-w-full">
            <Link
              href={`/?category=all${search ? `&search=${search}` : ""}`}
              className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all ${
                category === "all"
                  ? "bg-[#E50914] text-white shadow-md shadow-[#E50914]/25"
                  : "bg-[#141414] text-[#A3A3A3] hover:text-white hover:bg-[#1C1C1C] border border-[#262626]"
              }`}
            >
              Toutes
            </Link>
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/?category=${cat.slug}${search ? `&search=${search}` : ""}`}
                className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all ${
                  category === cat.slug
                    ? "bg-[#E50914] text-white shadow-md shadow-[#E50914]/25"
                    : "bg-[#141414] text-[#A3A3A3] hover:text-white hover:bg-[#1C1C1C] border border-[#262626]"
                }`}
              >
                {cat.name}
              </Link>
            ))}
          </div>
        </div>

        {/* Video Cards Grid (100% responsive: 1 col on mobile, 2 cols on tablet, 3-4 cols on desktop) */}
        {videos.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-4 sm:gap-6">
            {videos.map((vid) => (
              <VideoCard
                key={vid.id}
                id={vid.id}
                title={vid.title}
                description={vid.description}
                priceXaf={vid.priceXaf}
                durationSeconds={vid.durationSeconds}
                thumbnailUrl={vid.thumbnailUrl}
                category={vid.category}
                seller={vid.seller}
                reviews={vid.reviews}
                isPurchased={userPurchasedIds.includes(vid.id) || (session ? vid.sellerId === session.id : false)}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-16 bg-[#141414] border border-[#262626] rounded-2xl p-8">
            <Film className="w-12 h-12 text-[#333333] mx-auto mb-3" />
            <h3 className="text-base font-bold text-white">Aucun contenu trouvé</h3>
            <p className="text-xs text-[#71767B] mt-1 max-w-sm mx-auto">
              Aucune vidéo ne correspond à ce filtre pour le moment.
            </p>
            <Link
              href="/"
              className="mt-4 inline-block px-4 py-2 bg-[#202020] hover:bg-[#2A2A2A] rounded-full text-xs font-semibold text-white transition-colors"
            >
              Afficher tout le catalogue
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}
