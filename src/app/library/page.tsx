import { redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { BookOpen, Play, ArrowRight, Film } from "lucide-react";
import { formatDuration, formatDate } from "@/lib/utils";

export default async function LibraryPage() {
  const session = await getCurrentUser();

  if (!session) {
    redirect("/login?redirect=/library");
  }

  const purchases = await prisma.purchase.findMany({
    where: { buyerId: session.id },
    include: {
      video: {
        include: {
          seller: true,
          category: true,
          watchProgress: {
            where: { userId: session.id },
          },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-6 sm:space-y-8 pb-16">
      {/* Header */}
      <div className="border-b border-[#202020] pb-4">
        <h1 className="text-2xl sm:text-3xl font-black text-white flex items-center gap-3">
          <BookOpen className="w-6 h-6 sm:w-7 sm:h-7 text-[#E50914]" />
          <span>Ma Liste</span>
        </h1>
        <p className="text-xs sm:text-sm text-[#71767B] mt-1">
          Vos vidéos et formations achetées, accessibles à tout moment en streaming illimité.
        </p>
      </div>

      {/* Video Cards */}
      {purchases.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {purchases.map(({ id, createdAt, video }) => {
            const progress = video.watchProgress[0];
            const percent =
              video.durationSeconds > 0 && progress
                ? Math.min(100, Math.round((progress.positionSeconds / video.durationSeconds) * 100))
                : 0;

            return (
              <div
                key={id}
                className="bg-[#141414] border border-[#262626] hover:border-[#383838] rounded-xl sm:rounded-2xl overflow-hidden shadow-lg transition-all flex flex-col justify-between"
              >
                <div>
                  {/* Thumbnail */}
                  <Link href={`/watch/${video.id}`} className="relative aspect-video w-full block group overflow-hidden bg-[#0A0A0A]">
                    <img
                      src={video.thumbnailUrl || "https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?w=800"}
                      alt={video.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-black/40 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                      <div className="w-11 h-11 rounded-full bg-[#E50914] text-white flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                        <Play className="w-4 h-4 ml-0.5 fill-current" />
                      </div>
                    </div>

                    <div className="absolute bottom-2 right-2 bg-black/90 text-white text-[10px] font-bold px-2 py-0.5 rounded backdrop-blur-sm border border-white/10">
                      {formatDuration(video.durationSeconds)}
                    </div>
                  </Link>

                  {/* Info */}
                  <div className="p-4 space-y-2">
                    <span className="text-[9px] uppercase font-bold text-[#E50914] tracking-wider">
                      {video.category.name}
                    </span>
                    <Link href={`/watch/${video.id}`}>
                      <h3 className="font-bold text-white text-sm hover:text-[#E50914] transition-colors line-clamp-2">
                        {video.title}
                      </h3>
                    </Link>
                    <p className="text-xs text-[#71767B]">
                      Par <span className="text-[#A3A3A3] font-medium">{video.seller.displayName}</span>
                    </p>

                    {/* Progress Bar (Netflix Red) */}
                    {percent > 0 && (
                      <div className="space-y-1 pt-1">
                        <div className="flex justify-between text-[10px] text-[#71767B]">
                          <span>Progression</span>
                          <span className="text-white font-bold">{percent}%</span>
                        </div>
                        <div className="w-full h-1 bg-[#202020] rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#E50914] rounded-full"
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="p-4 pt-0 border-t border-[#1F1F1F] mt-2 flex items-center justify-between text-xs">
                  <span className="text-[10px] text-[#71767B]">
                    {formatDate(createdAt)}
                  </span>
                  <Link
                    href={`/watch/${video.id}`}
                    className="inline-flex items-center gap-1 font-bold text-[#E50914] hover:text-[#F40612]"
                  >
                    <span>{percent > 0 ? "Reprendre" : "Regarder"}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-20 bg-[#141414] border border-[#262626] rounded-2xl p-8 max-w-md mx-auto">
          <Film className="w-12 h-12 text-[#333333] mx-auto mb-3" />
          <h3 className="text-base font-bold text-white">Votre liste est vide</h3>
          <p className="text-xs text-[#71767B] mt-1 leading-relaxed">
            Trouvez des cours, tutoriels et masterclasses dans notre catalogue.
          </p>
          <Link
            href="/"
            className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 bg-[#E50914] hover:bg-[#F40612] text-white rounded-full text-xs font-bold shadow-lg shadow-[#E50914]/25 transition-all"
          >
            <span>Explorer le catalogue</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}
    </div>
  );
}
