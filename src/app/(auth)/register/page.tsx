"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Play, Lock, Mail, User, Phone, ArrowRight, ShieldAlert } from "lucide-react";

export default function RegisterPage() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName, email, phone, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Erreur d'inscription.");
      } else {
        router.push("/");
        router.refresh();
      }
    } catch {
      setError("Erreur de connexion.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto my-8 sm:my-16 px-2">
      <div className="bg-[#141414] border border-[#262626] rounded-2xl sm:rounded-3xl p-6 sm:p-8 shadow-2xl">
        <div className="text-center mb-6">
          <div className="w-11 h-11 rounded-2xl bg-[#E50914] text-white flex items-center justify-center mx-auto mb-3 shadow-lg shadow-[#E50914]/30">
            <Play className="w-5 h-5 fill-current ml-0.5" />
          </div>
          <h1 className="text-2xl font-black text-white tracking-tight">Créer un compte</h1>
          <p className="text-xs text-[#71767B] mt-1">
            Regardez des formations ou commencez à vendre vos vidéos.
          </p>
        </div>

        {error && (
          <div className="mb-5 p-3 bg-red-950/40 border border-red-500/30 rounded-xl text-red-300 text-xs flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] font-bold text-[#A3A3A3] mb-1.5 uppercase tracking-wider">
              Nom complet ou Nom créateur
            </label>
            <div className="relative">
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Daril Nzepang"
                className="w-full bg-[#0A0A0A] border border-[#262626] focus:border-[#E50914] rounded-xl pl-10 pr-4 py-2.5 text-xs sm:text-sm text-white focus:outline-none focus:ring-1 focus:ring-[#E50914]"
              />
              <User className="w-4 h-4 text-[#71767B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#A3A3A3] mb-1.5 uppercase tracking-wider">
              Adresse e-mail
            </label>
            <div className="relative">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nom@exemple.com"
                className="w-full bg-[#0A0A0A] border border-[#262626] focus:border-[#E50914] rounded-xl pl-10 pr-4 py-2.5 text-xs sm:text-sm text-white focus:outline-none focus:ring-1 focus:ring-[#E50914]"
              />
              <Mail className="w-4 h-4 text-[#71767B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#A3A3A3] mb-1.5 uppercase tracking-wider">
              Numéro de téléphone (Mobile Money)
            </label>
            <div className="relative">
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+237 6xx xxx xxx"
                className="w-full bg-[#0A0A0A] border border-[#262626] focus:border-[#E50914] rounded-xl pl-10 pr-4 py-2.5 text-xs sm:text-sm text-white focus:outline-none focus:ring-1 focus:ring-[#E50914]"
              />
              <Phone className="w-4 h-4 text-[#71767B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#A3A3A3] mb-1.5 uppercase tracking-wider">
              Mot de passe
            </label>
            <div className="relative">
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Au moins 6 caractères"
                className="w-full bg-[#0A0A0A] border border-[#262626] focus:border-[#E50914] rounded-xl pl-10 pr-4 py-2.5 text-xs sm:text-sm text-white focus:outline-none focus:ring-1 focus:ring-[#E50914]"
              />
              <Lock className="w-4 h-4 text-[#71767B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#E50914] hover:bg-[#F40612] text-white font-bold py-3 rounded-full transition-all shadow-lg shadow-[#E50914]/25 flex items-center justify-center gap-2 text-xs sm:text-sm disabled:opacity-50"
            >
              {loading ? "Création..." : "Commencer maintenant"}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>

        <p className="text-center text-xs text-[#71767B] mt-5">
          Vous avez déjà un compte ?{" "}
          <Link href="/login" className="text-white hover:underline font-bold">
            S'identifier
          </Link>
        </p>
      </div>
    </div>
  );
}
