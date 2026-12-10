"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, AlertCircle, Loader2, Play, ArrowRight, BookOpen } from "lucide-react";

function ConfirmationContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const orderId =
    searchParams.get("trxref") ||
    searchParams.get("orderId") ||
    searchParams.get("reference");

  const [loading, setLoading] = useState(true);
  const [order, setOrder] = useState<any>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!orderId) {
      setError("Aucune référence de commande trouvée.");
      setLoading(false);
      return;
    }

    let attempts = 0;
    const maxAttempts = 10;

    const checkOrderStatus = async () => {
      try {
        const res = await fetch(`/api/orders/${orderId}`);
        if (res.ok) {
          const data = await res.json();
          setOrder(data.order);

          if (data.order?.status === "PAID") {
            setLoading(false);
            return;
          }
        }
      } catch (err) {
        console.error(err);
      }

      attempts++;
      if (attempts < maxAttempts) {
        setTimeout(checkOrderStatus, 2000);
      } else {
        setLoading(false);
      }
    };

    checkOrderStatus();
  }, [orderId]);

  if (loading) {
    return (
      <div className="py-24 text-center max-w-md mx-auto space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-[#E50914]/15 text-[#E50914] flex items-center justify-center mx-auto animate-pulse">
          <Loader2 className="w-6 h-6 animate-spin" />
        </div>
        <h2 className="text-xl font-black text-white">Vérification de votre paiement...</h2>
        <p className="text-xs text-[#71767B]">
          Validation en temps réel auprès de Notch Pay et déblocage de votre vidéo.
        </p>
      </div>
    );
  }

  if (order?.status === "PAID") {
    return (
      <div className="py-16 text-center max-w-lg mx-auto space-y-6">
        <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto shadow-xl shadow-emerald-500/10">
          <CheckCircle2 className="w-10 h-10" />
        </div>

        <div className="space-y-2">
          <span className="text-[10px] uppercase font-bold tracking-widest text-emerald-400">
            Paiement Validé
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-white">
            Félicitations pour votre achat !
          </h1>
          <p className="text-xs sm:text-sm text-[#A3A3A3] max-w-md mx-auto leading-relaxed">
            Votre paiement Mobile Money a été confirmé avec succès. La formation{" "}
            <strong className="text-white">"{order.videoTitle}"</strong> est désormais accessible en streaming illimité.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4">
          <Link
            href={`/watch/${order.videoId}`}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#E50914] hover:bg-[#F40612] text-white font-bold text-xs sm:text-sm px-6 py-3.5 rounded-full shadow-lg shadow-[#E50914]/30 transition-all hover:scale-105"
          >
            <Play className="w-4 h-4 fill-current ml-0.5" />
            <span>Lancer la lecture maintenant</span>
          </Link>

          <Link
            href="/library"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#1A1A1A] hover:bg-[#252525] border border-[#2E2E2E] text-white font-semibold text-xs sm:text-sm px-6 py-3.5 rounded-full transition-colors"
          >
            <BookOpen className="w-4 h-4 text-[#E50914]" />
            <span>Voir ma liste</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="py-20 text-center max-w-md mx-auto space-y-5">
      <div className="w-14 h-14 rounded-full bg-amber-500/15 text-amber-400 flex items-center justify-center mx-auto">
        <AlertCircle className="w-8 h-8" />
      </div>

      <div className="space-y-1.5">
        <h2 className="text-lg font-bold text-white">Paiement en attente de confirmation</h2>
        <p className="text-xs text-[#71767B] leading-relaxed">
          {error || "Si vous venez d'autoriser le prélèvement sur votre téléphone, votre accès sera débloqué automatiquement dans quelques instants."}
        </p>
      </div>

      <div className="flex flex-col gap-2 pt-2">
        <button
          onClick={() => window.location.reload()}
          className="px-5 py-2.5 bg-[#202020] hover:bg-[#2A2A2A] text-white text-xs font-bold rounded-full"
        >
          Rafraîchir le statut
        </button>
        <Link href="/" className="text-xs text-[#71767B] hover:text-white">
          Retour à l'accueil
        </Link>
      </div>
    </div>
  );
}

export default function OrderConfirmationPage() {
  return (
    <Suspense
      fallback={
        <div className="py-24 text-center">
          <Loader2 className="w-8 h-8 text-[#E50914] animate-spin mx-auto" />
        </div>
      }
    >
      <ConfirmationContent />
    </Suspense>
  );
}
