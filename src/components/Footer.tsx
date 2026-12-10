import Link from "next/link";
import { Play, ShieldCheck, Smartphone, Zap } from "lucide-react";

export default function Footer() {
  return (
    <footer className="bg-black border-t border-[#1F1F1F] mt-20 text-[#71767B] text-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8 mb-8">
          {/* Brand info (Netflix x X clean look, no MOMO branding) */}
          <div className="space-y-3 sm:col-span-1">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#E50914] flex items-center justify-center text-white shadow-md shadow-[#E50914]/20">
                <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
              </div>
              <span className="font-black text-white text-base tracking-tight">
                VIDÉO<span className="text-[#E50914]">MARKET</span>
              </span>
            </div>
            <p className="text-xs text-[#71767B] leading-relaxed">
              La plateforme de streaming vidéo haute performance pour les créateurs et formateurs indépendants.
            </p>
            <div className="flex items-center gap-2 pt-1">
              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#141414] border border-[#262626] text-[10px] font-semibold text-white">
                Streaming HLS
              </span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#141414] border border-[#262626] text-[10px] font-semibold text-white">
                Anti-piratage
              </span>
            </div>
          </div>

          {/* Navigation */}
          <div>
            <h4 className="text-white font-bold mb-3 uppercase tracking-wider text-[11px]">Plateforme</h4>
            <ul className="space-y-2">
              <li>
                <Link href="/" className="hover:text-white transition-colors">Explorer le catalogue</Link>
              </li>
              <li>
                <Link href="/dashboard/upload" className="hover:text-white transition-colors">Vendre des vidéos</Link>
              </li>
              <li>
                <Link href="/library" className="hover:text-white transition-colors">Ma Liste (Mes achats)</Link>
              </li>
              <li>
                <Link href="/dashboard/seller" className="hover:text-white transition-colors">Tableau de bord Vendeur</Link>
              </li>
            </ul>
          </div>

          {/* Sécurité & Technologies */}
          <div>
            <h4 className="text-white font-bold mb-3 uppercase tracking-wider text-[11px]">Technologies</h4>
            <ul className="space-y-2">
              <li className="flex items-center gap-2">
                <Zap className="w-3.5 h-3.5 text-[#E50914]" />
                <span className="text-neutral-300">Adaptative Bitrate Streaming</span>
              </li>
              <li className="flex items-center gap-2">
                <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-neutral-300">Intégration Mobile Money</span>
              </li>
              <li className="flex items-center gap-2">
                <ShieldCheck className="w-3.5 h-3.5 text-[#E50914]" />
                <span className="text-neutral-300">Protection & Watermark</span>
              </li>
            </ul>
          </div>

          {/* Données & Règles */}
          <div>
            <h4 className="text-white font-bold mb-3 uppercase tracking-wider text-[11px]">Économie</h4>
            <ul className="space-y-2">
              <li>
                <span>Devise officielle : </span>
                <strong className="text-white">XAF (FCFA)</strong>
              </li>
              <li>
                <span>Part reversée : </span>
                <strong className="text-emerald-400">85% au créateur</strong>
              </li>
              <li>
                <span>Commission : </span>
                <strong className="text-[#E50914]">15% plateforme</strong>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-[#1F1F1F] pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-[#71767B]">
          <p>© {new Date().getFullYear()} VidéoMarket. Tous droits réservés.</p>
          <div className="flex gap-4">
            <span className="hover:text-white cursor-pointer transition-colors">Conditions Générales</span>
            <span>•</span>
            <span className="hover:text-white cursor-pointer transition-colors">Confidentialité</span>
            <span>•</span>
            <span className="hover:text-white cursor-pointer transition-colors">Support</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
