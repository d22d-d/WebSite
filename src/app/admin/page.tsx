import { redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import {
  ShieldCheck,
  Film,
  Wallet,
  Check,
  Play,
} from "lucide-react";
import { formatPriceXAF, formatDate } from "@/lib/utils";
import AdminActions from "./AdminActions";

export default async function AdminDashboardPage() {
  const session = await getCurrentUser();

  if (!session || session.role !== "ADMIN") {
    redirect("/");
  }

  const pendingVideos = await prisma.video.findMany({
    where: { status: "PENDING_REVIEW" },
    include: {
      seller: true,
      category: true,
    },
    orderBy: { createdAt: "desc" },
  });

  const pendingPayouts = await prisma.payout.findMany({
    where: { status: "REQUESTED" },
    include: {
      seller: true,
    },
    orderBy: { createdAt: "desc" },
  });

  const allOrders = await prisma.order.findMany({
    where: { status: "PAID" },
  });

  const totalGMV = allOrders.reduce((acc, o) => acc + o.amountXaf, 0);
  const totalCommission = allOrders.reduce((acc, o) => acc + o.commissionXaf, 0);
  const totalSellersPayouts = allOrders.reduce((acc, o) => acc + o.sellerAmountXaf, 0);
  const totalUsersCount = await prisma.user.count();
  const totalVideosCount = await prisma.video.count();

  return (
    <div className="space-y-6 sm:space-y-8 pb-16">
      {/* Header */}
      <div className="border-b border-[#202020] pb-4">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#E50914]/15 text-[#E50914] border border-[#E50914]/30 text-[10px] font-bold mb-2">
          <ShieldCheck className="w-3 h-3" />
          <span>ADMINISTRATION CENTRALE</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-white">
          Modération & Finances Plateforme
        </h1>
        <p className="text-xs sm:text-sm text-[#71767B] mt-1">
          Validez les vidéos soumises et autorisez les virements Mobile Money aux créateurs.
        </p>
      </div>

      {/* KPI Global Metrics (Responsive) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-[#141414] border border-[#262626] rounded-xl sm:rounded-2xl p-4 sm:p-5 shadow space-y-1">
          <span className="text-[10px] uppercase font-bold text-[#71767B]">Volume Total des Ventes</span>
          <div className="text-xl sm:text-2xl font-black text-white">{formatPriceXAF(totalGMV)}</div>
          <span className="text-[10px] text-[#71767B]">{allOrders.length} commandes validées</span>
        </div>

        <div className="bg-[#141414] border border-[#262626] rounded-xl sm:rounded-2xl p-4 sm:p-5 shadow space-y-1">
          <span className="text-[10px] uppercase font-bold text-[#E50914]">Commissions Plateforme (15%)</span>
          <div className="text-xl sm:text-2xl font-black text-[#E50914]">{formatPriceXAF(totalCommission)}</div>
          <span className="text-[10px] text-[#71767B]">Revenu net plateforme</span>
        </div>

        <div className="bg-[#141414] border border-[#262626] rounded-xl sm:rounded-2xl p-4 sm:p-5 shadow space-y-1">
          <span className="text-[10px] uppercase font-bold text-emerald-400">Part Créateurs (85%)</span>
          <div className="text-xl sm:text-2xl font-black text-emerald-400">{formatPriceXAF(totalSellersPayouts)}</div>
          <span className="text-[10px] text-[#71767B]">Crédité aux portefeuilles</span>
        </div>

        <div className="bg-[#141414] border border-[#262626] rounded-xl sm:rounded-2xl p-4 sm:p-5 shadow space-y-1">
          <span className="text-[10px] uppercase font-bold text-white">Comptes Utilisateurs</span>
          <div className="text-xl sm:text-2xl font-black text-white">{totalUsersCount}</div>
          <span className="text-[10px] text-[#71767B]">{totalVideosCount} vidéos créées</span>
        </div>
      </div>

      {/* Queues (Responsive Grid) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
        {/* Moderation */}
        <div className="bg-[#141414] border border-[#262626] rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-[#222222] pb-3">
            <h2 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
              <Film className="w-4 h-4 text-[#E50914]" />
              <span>File de Modération ({pendingVideos.length})</span>
            </h2>
          </div>

          {pendingVideos.length > 0 ? (
            <div className="space-y-3">
              {pendingVideos.map((vid) => (
                <div
                  key={vid.id}
                  className="bg-[#0A0A0A] border border-[#222222] rounded-xl p-3.5 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[9px] uppercase font-bold text-[#E50914]">
                        {vid.category.name}
                      </span>
                      <h4 className="font-bold text-white text-xs sm:text-sm line-clamp-1">{vid.title}</h4>
                      <p className="text-[11px] text-[#71767B] line-clamp-2 mt-0.5">
                        {vid.description}
                      </p>
                    </div>
                    <span className="font-bold text-white text-xs flex-shrink-0">
                      {formatPriceXAF(vid.priceXaf)}
                    </span>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-[#1C1C1C] text-xs">
                    <span className="text-[#71767B] text-[11px]">
                      Auteur : <strong className="text-white">{vid.seller.displayName}</strong>
                    </span>

                    <div className="flex items-center gap-2">
                      <Link
                        href={`/watch/${vid.id}`}
                        target="_blank"
                        className="px-3 py-1.5 bg-[#1A1A1A] hover:bg-[#252525] text-white border border-[#2A2A2A] rounded-full text-xs font-bold flex items-center gap-1 transition-colors"
                      >
                        <Play className="w-3 h-3 fill-current" />
                        <span>Prévisualiser</span>
                      </Link>
                      <AdminActions type="video" id={vid.id} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-[#71767B] text-xs">
              <Check className="w-7 h-7 mx-auto mb-2 text-emerald-400" />
              <span>Toutes les vidéos soumises ont été modérées !</span>
            </div>
          )}
        </div>

        {/* Payouts Approval */}
        <div className="bg-[#141414] border border-[#262626] rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-[#222222] pb-3">
            <h2 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
              <Wallet className="w-4 h-4 text-emerald-400" />
              <span>Demandes de Retrait ({pendingPayouts.length})</span>
            </h2>
          </div>

          {pendingPayouts.length > 0 ? (
            <div className="space-y-3">
              {pendingPayouts.map((p) => (
                <div
                  key={p.id}
                  className="bg-[#0A0A0A] border border-[#222222] rounded-xl p-3.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-base font-black text-emerald-400">
                        {formatPriceXAF(p.amountXaf)}
                      </div>
                      <div className="text-xs text-[#A3A3A3] mt-0.5">
                        Vendeur : <strong className="text-white">{p.seller.displayName}</strong>
                      </div>
                    </div>
                    <span className="px-2.5 py-0.5 rounded text-[10px] font-bold bg-[#1A1A1A] border border-[#2A2A2A] text-white">
                      {p.operator} • {p.phone}
                    </span>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-[#1C1C1C] text-xs">
                    <span className="text-[10px] text-[#71767B]">
                      {formatDate(p.createdAt)}
                    </span>
                    <AdminActions type="payout" id={p.id} />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-[#71767B] text-xs">
              <Check className="w-7 h-7 mx-auto mb-2 text-emerald-400" />
              <span>Aucune demande de virement en attente.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
