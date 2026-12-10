import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import VideoPlayer from "@/components/VideoPlayer";
import { ArrowLeft, Clock, ShieldCheck, User } from "lucide-react";
import { formatDuration } from "@/lib/utils";
import { formatDate } from "@/lib/utils";

interface WatchPageProps {
  params: Promise<{ id: string }>;
}

export default async function WatchPage({ params }: WatchPageProps) {
  const { id: videoId } = await params;
  const session = await getCurrentUser();

  if (!session) {
    redirect(`/login?redirect=/watch/${videoId}`);
  }

  const video = await prisma.video.findUnique({
    where: { id: videoId },
    include: {
      seller: true,
      category: true,
    },
  });

  if (!video) {
    notFound();
  }

  // Access check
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
    redirect(`/videos/${videoId}?unauthorized=true`);
  }

  const progress = await prisma.watchProgress.findUnique({
    where: {
      userId_videoId: {
        userId: session.id,
        videoId,
      },
    },
  });

  // Use the protected stream endpoint for local uploads, direct URL for external HLS
  const rawUrl = video.sourceKey || video.hlsPrefix || "";
  const streamUrl = rawUrl.startsWith("/uploads/")
    ? `/api/videos/${video.id}/stream`
    : (video.hlsPrefix || "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8");

  return (
    <div className="space-y-5 pb-16">
      {/* Top Header Navigation */}
      <div className="flex items-center justify-between text-xs">
        <Link
          href={isAdmin ? "/admin" : "/library"}
          className="inline-flex items-center gap-1.5 text-[#71767B] hover:text-white transition-colors font-medium"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{isAdmin ? "Tableau de bord Admin" : "Ma Liste"}</span>
        </Link>

        <span className="text-[10px] font-bold text-[#E50914] bg-[#E50914]/10 border border-[#E50914]/30 px-2.5 py-0.5 rounded-full">
          VidéoMarket Ultra
        </span>
      </div>

      {/* Admin moderation banner */}
      {isAdmin && video.status === "PENDING_REVIEW" && (
        <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-amber-400 text-xs flex flex-wrap items-center gap-2">
          <ShieldCheck className="w-4 h-4 flex-shrink-0" />
          <span className="flex-1">
            <strong>Mode modération</strong> — Cette vidéo est en attente de validation. Vous la visualisez en tant qu'administrateur.
          </span>
          <Link href="/admin" className="underline font-bold whitespace-nowrap hover:text-amber-300">
            Retour à l'admin
          </Link>
        </div>
      )}

      {/* Responsive Custom Player */}
      <VideoPlayer
        videoId={video.id}
        streamUrl={streamUrl}
        startPosition={progress ? progress.positionSeconds : 0}
        watermarkText={`VidéoMarket • ${session.displayName} • ID: ${session.id.slice(-6)}`}
        title={video.title}
      />

      {/* Video Details Box */}
      <div className="bg-[#141414] border border-[#262626] rounded-2xl sm:rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-[10px] uppercase font-bold tracking-wider text-[#E50914] block mb-1">
              {video.category.name}
            </span>
            <h1 className="text-lg sm:text-2xl font-black text-white">{video.title}</h1>
          </div>
          <div className="flex items-center gap-2 text-xs text-[#71767B]">
            <Clock className="w-4 h-4" />
            <span>Durée : {formatDuration(video.durationSeconds)}</span>
          </div>
        </div>

        <p className="text-xs sm:text-sm text-[#A3A3A3] leading-relaxed pt-2 border-t border-[#1F1F1F] whitespace-pre-line">
          {video.description}
        </p>

        {/* Creator Info Footer */}
        <div className="pt-4 border-t border-[#1F1F1F] flex items-center justify-between text-xs">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-[#202020] overflow-hidden border border-[#2A2A2A]">
              {video.seller.avatarUrl ? (
                <img src={video.seller.avatarUrl} alt="" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[#71767B]">
                  <User className="w-4 h-4" />
                </div>
              )}
            </div>
            <div>
              <span className="font-bold text-white block">{video.seller.displayName}</span>
              <span className="text-[11px] text-[#71767B]">Auteur</span>
            </div>
          </div>

          <Link
            href={`/videos/${video.id}`}
            className="px-3.5 py-1.5 bg-[#202020] hover:bg-[#2A2A2A] text-white rounded-full transition-colors font-semibold"
          >
            Fiche & Avis
          </Link>
        </div>
      </div>
    </div>
  );
}
