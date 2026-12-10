"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Play,
  Search,
  Upload,
  BookOpen,
  LayoutDashboard,
  ShieldCheck,
  LogOut,
  User,
  Wallet,
  Menu,
  X as CloseIcon,
  ChevronRight,
} from "lucide-react";
import { formatPriceXAF } from "@/lib/utils";

interface UserSession {
  id: string;
  email: string;
  displayName: string;
  role: string;
  avatarUrl?: string;
  wallet?: {
    availableXaf: number;
    pendingXaf: number;
  };
}

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<UserSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const fetchSession = async () => {
    try {
      const res = await fetch("/api/auth/me");
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSession();
    setMenuOpen(false);
  }, [pathname]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    router.push("/");
    router.refresh();
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/?search=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      router.push("/");
    }
  };

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-300 border-b ${
        scrolled
          ? "bg-black/95 backdrop-blur-md border-[#262626] shadow-xl shadow-black/80"
          : "bg-black/80 backdrop-blur-sm border-[#1F1F1F]"
      }`}
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-18 gap-2 sm:gap-4">
          {/* Logo (Netflix x X sleek aesthetic, NO MOMO tag) */}
          <Link href="/" className="flex items-center gap-2 group flex-shrink-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#E50914] flex items-center justify-center text-white shadow-lg shadow-[#E50914]/25 group-hover:scale-105 transition-transform duration-300">
              <Play className="w-4 h-4 sm:w-5 sm:h-5 fill-current ml-0.5" />
            </div>
            <div className="flex flex-col">
              <span className="font-black text-xl sm:text-2xl tracking-tight text-white flex items-center">
                VIDÉO<span className="text-[#E50914]">MARKET</span>
              </span>
              <span className="text-[9px] uppercase tracking-widest text-[#71767B] -mt-1 font-semibold">
                Streaming & Pro
              </span>
            </div>
          </Link>

          {/* Search bar (Netflix / X pill bar, responsive) */}
          <form
            onSubmit={handleSearchSubmit}
            className="hidden md:flex flex-1 max-w-sm lg:max-w-md relative mx-2"
          >
            <input
              type="text"
              placeholder="Rechercher formations, créateurs, tags..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[#121212] hover:bg-[#161616] border border-[#2A2A2A] focus:border-[#E50914] rounded-full pl-10 pr-4 py-2 text-xs sm:text-sm text-white placeholder-[#71767B] focus:outline-none focus:ring-1 focus:ring-[#E50914] transition-all"
            />
            <Search className="w-4 h-4 text-[#71767B] absolute left-3.5 top-1/2 -translate-y-1/2" />
          </form>

          {/* Desktop Nav Links */}
          <nav className="hidden lg:flex items-center gap-1.5 text-xs font-semibold">
            <Link
              href="/"
              className={`px-3 py-2 rounded-lg transition-all ${
                pathname === "/"
                  ? "text-white bg-[#1A1A1A] border border-[#2E2E2E]"
                  : "text-[#A3A3A3] hover:text-white hover:bg-[#121212]"
              }`}
            >
              Catalogue
            </Link>

            {user && (
              <>
                <Link
                  href="/library"
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg transition-all ${
                    pathname === "/library"
                      ? "text-white bg-[#1A1A1A] border border-[#2E2E2E]"
                      : "text-[#A3A3A3] hover:text-white hover:bg-[#121212]"
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5 text-[#E50914]" />
                  <span>Ma Liste</span>
                </Link>

                <Link
                  href="/dashboard/seller"
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg transition-all ${
                    pathname.startsWith("/dashboard/seller")
                      ? "text-white bg-[#1A1A1A] border border-[#2E2E2E]"
                      : "text-[#A3A3A3] hover:text-white hover:bg-[#121212]"
                  }`}
                >
                  <LayoutDashboard className="w-3.5 h-3.5 text-[#E50914]" />
                  <span>Espace Vendeur</span>
                </Link>

                {user.role === "ADMIN" && (
                  <Link
                    href="/admin"
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-lg transition-all ${
                      pathname.startsWith("/admin")
                        ? "text-[#E50914] bg-[#E50914]/10 border border-[#E50914]/30"
                        : "text-[#71767B] hover:text-[#E50914] hover:bg-[#121212]"
                    }`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Modération</span>
                  </Link>
                )}
              </>
            )}
          </nav>

          {/* Right Action Items */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Vendre une vidéo button (Netflix style red button) */}
            <Link
              href={user ? "/dashboard/upload" : "/login?redirect=/dashboard/upload"}
              className="hidden sm:inline-flex items-center gap-1.5 bg-[#E50914] hover:bg-[#F40612] text-white font-bold text-xs px-3.5 py-2 rounded-full shadow-lg shadow-[#E50914]/20 transition-all hover:scale-105 active:scale-95 flex-shrink-0"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Publier</span>
            </Link>

            {/* User Session Area */}
            {!loading && user ? (
              <div className="flex items-center gap-2">
                {user.wallet && (
                  <Link
                    href="/dashboard/seller"
                    className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-[#141414] border border-[#262626] rounded-full text-xs font-semibold text-emerald-400 hover:border-emerald-500/50 transition-colors"
                  >
                    <Wallet className="w-3.5 h-3.5" />
                    <span>{formatPriceXAF(user.wallet.availableXaf)}</span>
                  </Link>
                )}

                <div className="flex items-center gap-1.5 bg-[#141414] border border-[#262626] rounded-full pl-2.5 pr-1.5 py-1 text-xs">
                  <span className="font-semibold text-white max-w-[100px] sm:max-w-[130px] truncate">
                    {user.displayName}
                  </span>
                  <button
                    onClick={handleLogout}
                    title="Se déconnecter"
                    className="w-7 h-7 rounded-full bg-[#202020] hover:bg-[#E50914] text-[#A3A3A3] hover:text-white flex items-center justify-center transition-colors"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ) : !loading && (
              <div className="flex items-center gap-2">
                <Link
                  href="/login"
                  className="text-xs font-semibold text-[#A3A3A3] hover:text-white px-2.5 sm:px-3 py-1.5 rounded-full hover:bg-[#141414] transition-colors"
                >
                  Connexion
                </Link>
                <Link
                  href="/register"
                  className="text-xs font-bold bg-white text-black hover:bg-neutral-200 px-3.5 py-1.5 rounded-full transition-all"
                >
                  S'inscrire
                </Link>
              </div>
            )}

            {/* Mobile Menu Button */}
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="lg:hidden p-2 rounded-xl text-[#A3A3A3] hover:text-white hover:bg-[#161616] transition-colors"
              aria-label="Menu"
            >
              {menuOpen ? <CloseIcon className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer (Clean, smooth, responsive) */}
      {menuOpen && (
        <div className="lg:hidden border-t border-[#262626] bg-black/95 backdrop-blur-xl px-4 pt-3 pb-6 space-y-4 shadow-2xl animate-fade-in">
          {/* Mobile Search */}
          <form onSubmit={handleSearchSubmit} className="relative">
            <input
              type="text"
              placeholder="Rechercher vidéos, formateurs..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[#141414] border border-[#2A2A2A] rounded-full pl-9 pr-3 py-2 text-xs text-white placeholder-[#71767B] focus:outline-none focus:ring-1 focus:ring-[#E50914]"
            />
            <Search className="w-4 h-4 text-[#71767B] absolute left-3 top-1/2 -translate-y-1/2" />
          </form>

          {/* Mobile Navigation Links */}
          <div className="space-y-1 text-sm font-semibold">
            <Link
              href="/"
              onClick={() => setMenuOpen(false)}
              className="flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-[#141414] text-white"
            >
              <span>Catalogue</span>
              <ChevronRight className="w-4 h-4 text-[#71767B]" />
            </Link>

            {user && (
              <>
                <Link
                  href="/library"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-[#141414] text-white"
                >
                  <div className="flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-[#E50914]" />
                    <span>Ma Liste (Vidéos achetées)</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#71767B]" />
                </Link>

                <Link
                  href="/dashboard/seller"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-[#141414] text-white"
                >
                  <div className="flex items-center gap-2">
                    <LayoutDashboard className="w-4 h-4 text-[#E50914]" />
                    <span>Espace Vendeur & Revenus</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#71767B]" />
                </Link>

                {user.role === "ADMIN" && (
                  <Link
                    href="/admin"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-[#141414] text-[#E50914]"
                  >
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4" />
                      <span>Administration & Modération</span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#71767B]" />
                  </Link>
                )}
              </>
            )}
          </div>

          {/* Quick Publish button in mobile menu */}
          <Link
            href="/dashboard/upload"
            onClick={() => setMenuOpen(false)}
            className="flex items-center justify-center gap-2 w-full bg-[#E50914] text-white font-bold py-3 rounded-full shadow-lg shadow-[#E50914]/25"
          >
            <Upload className="w-4 h-4" />
            <span>Publier une vidéo</span>
          </Link>

          {user && (
            <button
              onClick={() => {
                handleLogout();
                setMenuOpen(false);
              }}
              className="w-full text-left px-3 py-2.5 rounded-xl text-red-500 hover:bg-red-500/10 font-semibold flex items-center justify-between text-xs"
            >
              <span>Se déconnecter</span>
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>
      )}
    </header>
  );
}
