"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, X, Smartphone, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { formatPriceXAF } from "@/lib/utils";

interface PayoutModalButtonProps {
  availableXaf: number;
  defaultPhone: string;
  defaultOperator: "MTN" | "ORANGE";
}

export default function PayoutModalButton({
  availableXaf,
  defaultPhone,
  defaultOperator,
}: PayoutModalButtonProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [amountXaf, setAmountXaf] = useState(Math.max(5000, Math.min(availableXaf, 10000)));
  const [phone, setPhone] = useState(defaultPhone || "+237699123456");
  const [operator, setOperator] = useState<"MTN" | "ORANGE">(defaultOperator || "MTN");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const canWithdraw = availableXaf >= 5000;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      const res = await fetch("/api/seller/payouts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amountXaf, phone, operator }),
      });

      const data = await res.json();
      if (!res.ok) {
        setMessage({ type: "error", text: data.error || "Erreur de retrait." });
      } else {
        setMessage({ type: "success", text: "Demande de retrait enregistrée avec succès !" });
        setTimeout(() => {
          setIsOpen(false);
          router.refresh();
        }, 1500);
      }
    } catch {
      setMessage({ type: "error", text: "Erreur serveur." });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        disabled={!canWithdraw}
        className="w-full inline-flex items-center justify-center gap-1.5 bg-[#E50914] hover:bg-[#F40612] disabled:bg-[#202020] disabled:text-[#555555] text-white font-bold text-xs py-2 px-3 rounded-full transition-all shadow-md shadow-[#E50914]/20"
      >
        <span>Demander un retrait</span>
        <ArrowUpRight className="w-3.5 h-3.5" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md">
          <div className="bg-[#141414] border border-[#282828] rounded-2xl sm:rounded-3xl max-w-md w-full max-h-[92vh] overflow-y-auto p-5 sm:p-6 shadow-2xl relative">
            <div className="flex items-center justify-between pb-3 border-b border-[#222222]">
              <h3 className="font-bold text-white text-sm sm:text-base">Retrait Mobile Money</h3>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1 rounded-full text-[#71767B] hover:text-white hover:bg-[#202020]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {message && (
              <div
                className={`my-3 p-3 rounded-xl text-xs flex items-center gap-2 ${
                  message.type === "success"
                    ? "bg-emerald-950/40 text-emerald-300 border border-emerald-500/30"
                    : "bg-red-950/40 text-red-300 border border-red-500/30"
                }`}
              >
                {message.type === "success" ? (
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                )}
                <span>{message.text}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4 mt-3">
              <div>
                <label className="block text-[11px] font-bold text-[#A3A3A3] mb-1 uppercase tracking-wider">
                  Montant à retirer (Max : {formatPriceXAF(availableXaf)})
                </label>
                <input
                  type="number"
                  min={5000}
                  max={availableXaf}
                  value={amountXaf}
                  onChange={(e) => setAmountXaf(Number(e.target.value))}
                  className="w-full bg-[#0A0A0A] border border-[#262626] rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-[#E50914]"
                />
                <span className="text-[10px] text-[#71767B] mt-0.5 block">
                  Seuil minimum : 5 000 XAF (Règle R-04)
                </span>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#A3A3A3] mb-1 uppercase tracking-wider">
                  Opérateur
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setOperator("MTN")}
                    className={`py-2 px-3 rounded-xl text-xs font-bold border transition-colors ${
                      operator === "MTN"
                        ? "bg-amber-500/15 border-amber-500 text-amber-300"
                        : "bg-[#0A0A0A] border-[#262626] text-[#71767B]"
                    }`}
                  >
                    MTN MoMo
                  </button>
                  <button
                    type="button"
                    onClick={() => setOperator("ORANGE")}
                    className={`py-2 px-3 rounded-xl text-xs font-bold border transition-colors ${
                      operator === "ORANGE"
                        ? "bg-orange-500/15 border-orange-500 text-orange-300"
                        : "bg-[#0A0A0A] border-[#262626] text-[#71767B]"
                    }`}
                  >
                    Orange Money
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#A3A3A3] mb-1 uppercase tracking-wider">
                  Numéro de téléphone créditeur
                </label>
                <div className="relative">
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full bg-[#0A0A0A] border border-[#262626] rounded-xl pl-9 pr-3 py-2 text-xs sm:text-sm text-white focus:outline-none focus:border-[#E50914]"
                  />
                  <Smartphone className="w-4 h-4 text-[#71767B] absolute left-3 top-1/2 -translate-y-1/2" />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading || amountXaf > availableXaf || amountXaf < 5000}
                  className="w-full bg-[#E50914] hover:bg-[#F40612] text-white font-bold py-2.5 rounded-full transition-all shadow-md shadow-[#E50914]/25 flex items-center justify-center gap-2 disabled:opacity-50 text-xs"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Confirmer le virement"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
