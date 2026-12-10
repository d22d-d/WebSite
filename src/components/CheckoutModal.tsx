"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  X,
  Smartphone,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Lock,
  ArrowRight,
  ExternalLink,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { formatPriceXAF } from "@/lib/utils";

interface CheckoutModalProps {
  videoId: string;
  videoTitle: string;
  priceXaf: number;
  isOpen: boolean;
  onClose: () => void;
}

export default function CheckoutModal({
  videoId,
  videoTitle,
  priceXaf,
  isOpen,
  onClose,
}: CheckoutModalProps) {
  const router = useRouter();
  const [provider, setProvider] = useState<"MTN_MOMO" | "ORANGE_MONEY">("MTN_MOMO");
  const [phone, setPhone] = useState("+237670000000");
  const [step, setStep] = useState<"INIT" | "REDIRECTING" | "WAITING_CONFIRMATION" | "SUCCESS" | "ERROR">("INIT");
  const [loading, setLoading] = useState(false);
  const [orderData, setOrderData] = useState<any>(null);
  const [errorMessage, setErrorMessage] = useState("");

  const handleProviderSelect = (newProvider: "MTN_MOMO" | "ORANGE_MONEY") => {
    setProvider(newProvider);
    // Switch default test numbers if current phone is a test number
    if (phone === "+237670000000" || phone === "+237690000000" || !phone) {
      setPhone(newProvider === "MTN_MOMO" ? "+237670000000" : "+237690000000");
    }
  };

  // Polling order status while waiting for Mobile Money confirmation
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;

    if (step === "WAITING_CONFIRMATION" && orderData?.orderId) {
      interval = setInterval(async () => {
        try {
          const res = await fetch(`/api/orders/${orderData.orderId}`);
          if (res.ok) {
            const data = await res.json();
            if (data.order?.status === "PAID") {
              setStep("SUCCESS");
              if (interval) clearInterval(interval);
            } else if (data.order?.status === "FAILED") {
              setErrorMessage("Le paiement a été rejeté ou annulé.");
              setStep("ERROR");
              if (interval) clearInterval(interval);
            }
          }
        } catch (e) {
          console.error("Order polling error:", e);
        }
      }, 3000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [step, orderData]);

  if (!isOpen) return null;

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage("");

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ videoId, provider, phone: phone.trim() }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error || "Erreur lors de l'initiation du paiement.");
        setStep("ERROR");
      } else {
        setOrderData(data);

        // Real Notch Pay Checkout: open authorization URL
        if (data.authorizationUrl) {
          setStep("WAITING_CONFIRMATION");
          // Attempt to open in a new tab; if popup blocked, user can click the direct button
          try {
            window.open(data.authorizationUrl, "_blank");
          } catch {
            // Popup blocker intercepted
          }
        } else {
          setErrorMessage("URL de paiement Notch Pay manquante.");
          setStep("ERROR");
        }
      }
    } catch {
      setErrorMessage("Impossible de contacter le serveur de paiement.");
      setStep("ERROR");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-fade-in">
      <div className="bg-[#141414] border border-[#282828] rounded-2xl sm:rounded-3xl max-w-lg w-full max-h-[92vh] overflow-y-auto shadow-2xl shadow-black relative">
        {/* Header */}
        <div className="p-4 sm:p-6 border-b border-[#222222] flex items-center justify-between sticky top-0 bg-[#141414] z-10">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#E50914]/15 text-[#E50914] flex items-center justify-center">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-white text-sm sm:text-base">Paiement Mobile Money Sécurisé</h3>
              <p className="text-[11px] text-[#71767B]">Notch Pay Sandbox • MTN MoMo & Orange Money</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-full text-[#71767B] hover:text-white hover:bg-[#202020] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6">
          {step === "INIT" && (
            <form onSubmit={handleCreateOrder} className="space-y-4 sm:space-y-5">
              {/* Order Summary */}
              <div className="bg-[#0A0A0A] border border-[#222222] rounded-xl sm:rounded-2xl p-4 flex items-center justify-between">
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-[#71767B] font-bold block">
                    Vidéo sélectionnée
                  </span>
                  <h4 className="font-bold text-white text-xs sm:text-sm mt-0.5 line-clamp-1">
                    {videoTitle}
                  </h4>
                </div>
                <div className="text-right flex-shrink-0 ml-2">
                  <span className="text-base sm:text-lg font-black text-[#E50914]">
                    {formatPriceXAF(priceXaf)}
                  </span>
                </div>
              </div>

              {/* Operator Select */}
              <div>
                <label className="block text-[11px] font-bold text-[#A3A3A3] uppercase tracking-wider mb-2">
                  Opérateur Mobile Money
                </label>
                <div className="grid grid-cols-2 gap-2 sm:gap-3">
                  <button
                    type="button"
                    onClick={() => handleProviderSelect("MTN_MOMO")}
                    className={`p-3 rounded-xl border flex flex-col items-center gap-1.5 transition-all ${
                      provider === "MTN_MOMO"
                        ? "bg-[#1E1E1E] border-amber-500 text-white shadow-lg shadow-amber-500/10"
                        : "bg-[#0A0A0A] border-[#222222] text-[#71767B] hover:border-[#333333]"
                    }`}
                  >
                    <div className="w-8 h-8 rounded-full bg-amber-400 text-black font-black text-xs flex items-center justify-center">
                      MoMo
                    </div>
                    <span className="text-xs font-bold text-amber-400">MTN Mobile Money</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleProviderSelect("ORANGE_MONEY")}
                    className={`p-3 rounded-xl border flex flex-col items-center gap-1.5 transition-all ${
                      provider === "ORANGE_MONEY"
                        ? "bg-[#1E1E1E] border-orange-500 text-white shadow-lg shadow-orange-500/10"
                        : "bg-[#0A0A0A] border-[#222222] text-[#71767B] hover:border-[#333333]"
                    }`}
                  >
                    <div className="w-8 h-8 rounded-full bg-orange-500 text-white font-black text-xs flex items-center justify-center">
                      OM
                    </div>
                    <span className="text-xs font-bold text-orange-400">Orange Money</span>
                  </button>
                </div>
              </div>

              {/* Phone input */}
              <div>
                <label className="block text-[11px] font-bold text-[#A3A3A3] uppercase tracking-wider mb-1.5">
                  Numéro de téléphone
                </label>
                <div className="relative">
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+237 6xx xxx xxx"
                    className="w-full bg-[#0A0A0A] border border-[#262626] rounded-xl pl-10 pr-4 py-2.5 text-xs sm:text-sm text-white focus:outline-none focus:border-[#E50914] focus:ring-1 focus:ring-[#E50914]"
                  />
                  <Smartphone className="w-4 h-4 text-[#71767B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                </div>
                <div className="flex items-center gap-1 text-[10px] text-amber-400/90 mt-1.5 font-medium">
                  <Zap className="w-3 h-3 flex-shrink-0" />
                  <span>Mode Sandbox : numéro test pré-rempli pour validation automatique ({provider === "MTN_MOMO" ? "+237670000000" : "+237690000000"})</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-[#E50914] hover:bg-[#F40612] text-white font-bold py-3.5 rounded-full shadow-lg shadow-[#E50914]/25 flex items-center justify-center gap-2 transition-all disabled:opacity-50 text-xs sm:text-sm"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <span>Valider et Payer {formatPriceXAF(priceXaf)}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          )}

          {step === "WAITING_CONFIRMATION" && (
            <div className="text-center space-y-5 py-2">
              <div className="w-14 h-14 rounded-2xl bg-[#E50914]/15 border border-[#E50914]/30 text-[#E50914] flex items-center justify-center mx-auto animate-pulse">
                <Smartphone className="w-7 h-7" />
              </div>

              <div>
                <h4 className="text-base sm:text-lg font-bold text-white">
                  Paiement initié avec succès !
                </h4>
                <p className="text-xs text-[#A3A3A3] mt-1.5 max-w-sm mx-auto leading-relaxed">
                  Finalisez la validation sur le portail sécurisé Notch Pay pour débloquer votre accès à{" "}
                  <strong className="text-white">{formatPriceXAF(priceXaf)}</strong>.
                </p>
              </div>

              <div className="p-4 bg-[#0A0A0A] border border-[#222222] rounded-xl space-y-4 text-xs">
                {orderData?.authorizationUrl && (
                  <div className="space-y-2">
                    <a
                      href={orderData.authorizationUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 bg-[#E50914] hover:bg-[#F40612] text-white rounded-xl text-xs sm:text-sm font-bold shadow-lg shadow-[#E50914]/30 transition-all hover:scale-[1.02]"
                    >
                      <span>👉 Ouvrir la page de paiement Notch Pay</span>
                      <ExternalLink className="w-4 h-4" />
                    </a>
                    <p className="text-[10px] text-[#71767B]">
                      (Cliquez ci-dessus si votre navigateur a bloqué l'ouverture automatique de l'onglet)
                    </p>
                  </div>
                )}

                <div className="pt-2 border-t border-[#1C1C1C] flex items-center justify-between text-[#71767B]">
                  <span>Statut :</span>
                  <span className="font-bold text-amber-400 flex items-center gap-1.5">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>En attente de confirmation Notch Pay...</span>
                  </span>
                </div>
              </div>
            </div>
          )}

          {step === "SUCCESS" && (
            <div className="text-center space-y-4 py-4">
              <div className="w-14 h-14 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h4 className="text-lg font-black text-white">Paiement Confirmé !</h4>
              <p className="text-xs text-[#A3A3A3] max-w-sm mx-auto">
                Votre transaction Mobile Money a été validée par Notch Pay. La vidéo est immédiatement disponible.
              </p>
              <div className="pt-2 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    router.push(`/watch/${videoId}`);
                    router.refresh();
                  }}
                  className="w-full bg-[#E50914] hover:bg-[#F40612] text-white font-bold py-3 rounded-full shadow-lg shadow-[#E50914]/30 text-xs sm:text-sm flex items-center justify-center gap-2"
                >
                  <span>Regarder immédiatement en streaming</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {step === "ERROR" && (
            <div className="text-center space-y-4 py-4">
              <div className="w-14 h-14 rounded-full bg-red-500/20 text-red-400 flex items-center justify-center mx-auto">
                <AlertCircle className="w-8 h-8" />
              </div>
              <h4 className="text-base font-bold text-white">Attention</h4>
              <p className="text-xs text-red-300 max-w-sm mx-auto leading-relaxed">
                {errorMessage || "Le paiement n'a pas pu aboutir. Veuillez réessayer."}
              </p>

              {errorMessage.includes("Connexion requise") ? (
                <div className="pt-2">
                  <Link
                    href={`/login?redirect=/videos/${videoId}`}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#E50914] hover:bg-[#F40612] text-white rounded-full text-xs font-bold shadow-lg"
                  >
                    <span>Se connecter pour payer</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              ) : errorMessage.includes("propre vidéo") ? (
                <p className="text-[11px] text-[#71767B] max-w-xs mx-auto">
                  En tant qu'auteur de cette vidéo, vous ne pouvez pas l'acheter. Connectez-vous avec un autre compte utilisateur pour tester le parcours d'achat.
                </p>
              ) : (
                <button
                  type="button"
                  onClick={() => setStep("INIT")}
                  className="mt-2 px-5 py-2 bg-[#202020] hover:bg-[#2A2A2A] text-white rounded-full text-xs font-semibold"
                >
                  Réessayer
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
