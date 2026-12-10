"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, X, Loader2 } from "lucide-react";

interface AdminActionsProps {
  type: "video" | "payout";
  id: string;
}

export default function AdminActions({ type, id }: AdminActionsProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleAction = async (status: string) => {
    setLoading(true);
    try {
      const endpoint =
        type === "video"
          ? `/api/admin/videos/${id}/status`
          : `/api/admin/payouts/${id}/status`;

      await fetch(endpoint, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          rejectionReason: status === "REJECTED" ? "Non conforme" : undefined,
        }),
      });

      router.refresh();
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center gap-1.5">
      <button
        onClick={() => handleAction(type === "video" ? "PUBLISHED" : "PAID")}
        disabled={loading}
        className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-full text-xs font-bold flex items-center gap-1 shadow disabled:opacity-50"
      >
        {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />}
        <span>{type === "video" ? "Approuver" : "Valider virement"}</span>
      </button>

      <button
        onClick={() => handleAction("REJECTED")}
        disabled={loading}
        className="px-3 py-1 bg-[#202020] hover:bg-[#2A2A2A] text-red-400 border border-red-500/20 rounded-full text-xs font-bold flex items-center gap-1 disabled:opacity-50"
      >
        <X className="w-3 h-3" />
        <span>Refuser</span>
      </button>
    </div>
  );
}
