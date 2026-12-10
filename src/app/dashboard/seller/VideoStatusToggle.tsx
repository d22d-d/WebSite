"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { EyeOff, Eye, Loader2 } from "lucide-react";

interface VideoStatusToggleProps {
  videoId: string;
  currentStatus: string;
}

export default function VideoStatusToggle({
  videoId,
  currentStatus,
}: VideoStatusToggleProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const togglePublish = async () => {
    setLoading(true);
    const newStatus = currentStatus === "PUBLISHED" ? "UNPUBLISHED" : "PUBLISHED";

    try {
      await fetch(`/api/seller/videos/${videoId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      router.refresh();
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={togglePublish}
      disabled={loading || currentStatus === "PENDING_REVIEW"}
      title={
        currentStatus === "PUBLISHED"
          ? "Dépublier (retirer du catalogue)"
          : "Publier au catalogue"
      }
      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors disabled:opacity-40"
    >
      {loading ? (
        <Loader2 className="w-4 h-4 animate-spin" />
      ) : currentStatus === "PUBLISHED" ? (
        <EyeOff className="w-4 h-4 text-amber-400" />
      ) : (
        <Eye className="w-4 h-4 text-emerald-400" />
      )}
    </button>
  );
}
