import { redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import {
  Wallet,
  Clock,
  Film,
  PlusCircle,
  TrendingUp,
  DollarSign,
  Eye,
} from "lucide-react";
import { formatPriceXAF, formatDate } from "@/lib/utils";
import PayoutModalButton from "./PayoutModalButton";
import VideoStatusToggle from "./VideoStatusToggle";

export default async function SellerDashboardPage() {
  const session = await getCurrentUser();

  if (!session) {
    redirect("/login?redirect=/dashboard/seller");
  }

  const user = await prisma.user.findUnique({
    where: { id: session.id },
    include: {
      wallet: true,
      videos: {
        include: {
          category: true,
          orders: {
            where: { status: "PAID" },
          },
          reviews: true,
        },
        orderBy: { createdAt: "desc" },
      },
      payouts: {
        orderBy: { createdAt: "desc" },
      },
      transactions: {
        orderBy: { createdAt: "desc" },
        take: 20,
      },
    },
  });

  if (!user) redirect("/login");

  const wallet = user.wallet || { availableXaf: 0, pendingXaf: 0 };
  const totalPaidOrders = user.videos.flatMap((v) => v.orders);
  const totalSalesCount = totalPaidOrders.length;
  const totalCreatorRevenue = totalPaidOrders.reduce((acc, o) => acc + o.sellerAmountXaf, 0);

  return (
    <div className="space-y-6 sm:space-y-8 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#202020] pb-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-white flex items-center gap-3">
            <TrendingUp className="w-6 h-6 sm:w-7 sm:h-7 text-[#E50914]" />
            <span>Espace Vendeur & Revenus</span>
          </h1>
          <p className="text-xs sm:text-sm text-[#71767B] mt-1">
            Gérez vos contenus, suivez vos gains et demandez vos retraits Mobile Money.
          </p>
        </div>

        <Link
          href="/dashboard/upload"
          className="inline-flex items-center justify-center gap-2 bg-[#E50914] hover:bg-[#F40612] text-white font-bold text-xs sm:text-sm px-4 py-2.5 rounded-full shadow-lg shadow-[#E50914]/25 transition-all hover:scale-105"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Publier une vidéo</span>
        </Link>
      </div>

      {/* KPI Cards Grid (1 col on mobile, 2 on tablet, 4 on desktop) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Solde Disponible */}
        <div className="bg-[#141414] border border-[#262626] rounded-xl sm:rounded-2xl p-4 sm:p-5 shadow space-y-2">
          <div className="flex items-center justify-between text-xs text-[#71767B]">
            <span className="font-bold uppercase tracking-wider text-[10px]">Solde Disponible</span>
            <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-emerald-400">
            {formatPriceXAF(wallet.availableXaf)}
          </div>
          <div className="pt-2">
            <PayoutModalButton
              availableXaf={wallet.availableXaf}
              defaultPhone={user.payoutPhone || user.phone || ""}
              defaultOperator={(user.payoutOperator as "MTN" | "ORANGE") || "MTN"}
            />
          </div>
        </div>

        {/* Solde en attente */}
        <div className="bg-[#141414] border border-[#262626] rounded-xl sm:rounded-2xl p-4 sm:p-5 shadow space-y-2">
          <div className="flex items-center justify-between text-xs text-[#71767B]">
            <span className="font-bold uppercase tracking-wider text-[10px]">En attente (7 jours)</span>
            <div className="w-7 h-7 rounded-lg bg-amber-500/10 text-amber-400 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-amber-300">
            {formatPriceXAF(wallet.pendingXaf)}
          </div>
          <p className="text-[10px] text-[#71767B]">
            Délai de sécurité anti-litige (Règle R-03).
          </p>
        </div>

        {/* Ventes Réalisées */}
        <div className="bg-[#141414] border border-[#262626] rounded-xl sm:rounded-2xl p-4 sm:p-5 shadow space-y-2">
          <div className="flex items-center justify-between text-xs text-[#71767B]">
            <span className="font-bold uppercase tracking-wider text-[10px]">Ventes Réalisées</span>
            <div className="w-7 h-7 rounded-lg bg-[#E50914]/10 text-[#E50914] flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-white">{totalSalesCount}</div>
          <p className="text-[10px] text-[#71767B]">
            Gains nets : {formatPriceXAF(totalCreatorRevenue)}
          </p>
        </div>

        {/* Total Vidéos */}
        <div className="bg-[#141414] border border-[#262626] rounded-xl sm:rounded-2xl p-4 sm:p-5 shadow space-y-2">
          <div className="flex items-center justify-between text-xs text-[#71767B]">
            <span className="font-bold uppercase tracking-wider text-[10px]">Total Vidéos</span>
            <div className="w-7 h-7 rounded-lg bg-neutral-800 text-white flex items-center justify-center">
              <Film className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-white">{user.videos.length}</div>
          <p className="text-[10px] text-[#71767B]">
            {user.videos.filter((v) => v.status === "PUBLISHED").length} en ligne au catalogue
          </p>
        </div>
      </div>

      {/* Main Content: Videos & Transactions (Responsive Grid) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
        {/* Left 2 Cols: My Videos */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
              <Film className="w-5 h-5 text-[#E50914]" />
              <span>Mes Vidéos ({user.videos.length})</span>
            </h2>
          </div>

          {user.videos.length > 0 ? (
            <div className="space-y-3">
              {user.videos.map((vid) => {
                const sales = vid.orders.length;

                return (
                  <div
                    key={vid.id}
                    className="bg-[#141414] border border-[#262626] hover:border-[#383838] rounded-xl sm:rounded-2xl p-3.5 sm:p-4 transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-16 h-10 rounded-lg bg-[#0A0A0A] overflow-hidden flex-shrink-0 relative">
                        <img
                          src={vid.thumbnailUrl || "https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?w=800"}
                          alt=""
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-bold text-white text-xs sm:text-sm truncate">{vid.title}</h4>
                        <div className="flex items-center gap-2 text-[11px] text-[#71767B] mt-0.5">
                          <span>{vid.category.name}</span>
                          <span>•</span>
                          <span className="font-black text-white">{formatPriceXAF(vid.priceXaf)}</span>
                          <span>•</span>
                          <span className="text-[#E50914] font-medium">{sales} vente{sales > 1 ? "s" : ""}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 w-full sm:w-auto justify-between sm:justify-end border-t border-[#1F1F1F] sm:border-0 pt-2 sm:pt-0">
                      {/* Status */}
                      <span
                        className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                          vid.status === "PUBLISHED"
                            ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                            : vid.status === "PENDING_REVIEW"
                            ? "bg-amber-500/10 text-amber-300 border border-amber-500/20"
                            : vid.status === "REJECTED"
                            ? "bg-red-500/10 text-red-400 border border-red-500/20"
                            : "bg-[#202020] text-[#71767B] border border-[#2E2E2E]"
                        }`}
                      >
                        {vid.status === "PUBLISHED"
                          ? "Publiée"
                          : vid.status === "PENDING_REVIEW"
                          ? "En modération"
                          : vid.status === "REJECTED"
                          ? "Refusée"
                          : "Brouillon"}
                      </span>

                      {/* Actions */}
                      <div className="flex items-center gap-1.5">
                        <Link
                          href={`/videos/${vid.id}`}
                          className="p-1.5 rounded-lg bg-[#202020] hover:bg-[#2A2A2A] text-white transition-colors"
                          title="Voir"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </Link>
                        <VideoStatusToggle videoId={vid.id} currentStatus={vid.status} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-12 bg-[#141414] border border-[#262626] rounded-2xl p-6">
              <Film className="w-10 h-10 text-[#333333] mx-auto mb-2" />
              <p className="text-xs sm:text-sm font-bold text-white">Aucune vidéo publiée</p>
              <Link
                href="/dashboard/upload"
                className="mt-3 px-4 py-2 bg-[#E50914] rounded-full text-white text-xs font-bold inline-block"
              >
                Créer une vidéo
              </Link>
            </div>
          )}
        </div>

        {/* Right 1 Col: Payouts & Recent Sales */}
        <div className="space-y-6">
          {/* Payouts */}
          <div className="bg-[#141414] border border-[#262626] rounded-2xl p-4 sm:p-5 shadow space-y-3">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider flex justify-between">
              <span>Retraits Mobile Money</span>
              <span className="text-[#71767B] font-normal">({user.payouts.length})</span>
            </h3>

            {user.payouts.length > 0 ? (
              <div className="space-y-2">
                {user.payouts.map((p) => (
                  <div
                    key={p.id}
                    className="p-2.5 bg-[#0A0A0A] border border-[#222222] rounded-xl flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-black text-white">{formatPriceXAF(p.amountXaf)}</div>
                      <div className="text-[10px] text-[#71767B] mt-0.5">
                        {p.operator} • {p.phone}
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase ${
                        p.status === "PAID"
                          ? "bg-emerald-500/20 text-emerald-300"
                          : p.status === "REQUESTED"
                          ? "bg-amber-500/20 text-amber-300"
                          : "bg-red-500/20 text-red-300"
                      }`}
                    >
                      {p.status === "PAID"
                        ? "Viré"
                        : p.status === "REQUESTED"
                        ? "En cours"
                        : "Rejeté"}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[11px] text-[#71767B]">Aucune demande de retrait.</p>
            )}
          </div>

          {/* Sales History */}
          <div className="bg-[#141414] border border-[#262626] rounded-2xl p-4 sm:p-5 shadow space-y-3">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">
              Dernières Ventes
            </h3>

            {totalPaidOrders.length > 0 ? (
              <div className="space-y-2">
                {totalPaidOrders.slice(0, 5).map((ord) => (
                  <div
                    key={ord.id}
                    className="p-2.5 bg-[#0A0A0A] border border-[#222222] rounded-xl flex items-center justify-between text-xs"
                  >
                    <div>
                      <span className="font-semibold text-white block truncate max-w-[140px]">
                        {ord.payerPhone}
                      </span>
                      <span className="text-[10px] text-[#71767B]">{formatDate(ord.paidAt || ord.createdAt)}</span>
                    </div>
                    <div className="text-right">
                      <span className="font-black text-emerald-400 block">
                        +{formatPriceXAF(ord.sellerAmountXaf)}
                      </span>
                      <span className="text-[9px] text-[#71767B]">
                        Com. {formatPriceXAF(ord.commissionXaf)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[11px] text-[#71767B]">Aucune vente pour le moment.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
