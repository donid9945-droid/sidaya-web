"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Landmark,
  Menu,
  PlusCircle,
  UserCheck,
  X,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/", label: "Beranda" },
  { href: "/transparansi", label: "Transparansi" },
  { href: "/peta", label: "Peta Sebaran" },
  { href: "/darurat", label: "Kontak Darurat" },
];

export function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [pendingHref, setPendingHref] = useState<string | null>(null);

  useEffect(() => {
    setPendingHref(null);
  }, [pathname]);

  const currentPath = pendingHref ?? pathname;

  const isActive = (href: string) => {
    if (href === "/") return currentPath === "/";
    return currentPath.startsWith(href);
  };

  return (
    <header className="sticky top-0 z-50 bg-[#f2f7f5]/95 backdrop-blur-md border-b border-[#dbe7e1]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[72px] flex items-center justify-between gap-4">
        {/* Brand Identity (Matching HaloDesa reference layout) */}
        <Link
          href="/"
          className="flex items-center gap-3 shrink-0 group focus:outline-none"
          onClick={() => setOpen(false)}
        >
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#00b875] to-[#048458] flex items-center justify-center shadow-sm shadow-emerald-900/15 group-hover:scale-[1.03] transition-transform">
            <Landmark className="w-5 h-5 text-white stroke-[2.2]" />
          </div>
          <div className="leading-tight">
            <div className="flex items-center gap-2">
              <span className="text-[19px] font-extrabold tracking-tight text-slate-900">
                SIDAYA
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#e3f5ec] border border-[#bfe8d4] text-[10px] font-bold tracking-wider text-[#047857]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#00a86b]" />
                RESMI
              </span>
            </div>
            <p className="text-[11.5px] text-slate-500 font-medium hidden sm:block">
              Sistem Aduan &amp; Layanan Masyarakat
            </p>
          </div>
        </Link>

        {/* Center Navigation Pills (Desktop) */}
        <nav className="hidden lg:flex items-center gap-1">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={true}
                onClick={() => {
                  if (pathname !== item.href) setPendingHref(item.href);
                }}
                className={`px-4 py-2 rounded-xl text-[14px] font-semibold whitespace-nowrap ${
                  active
                    ? "bg-[#e3f5ec] text-[#047857] shadow-[inset_0_0_0_1px_rgba(5,150,105,0.16)]"
                    : "text-slate-700 hover:bg-emerald-50/70 hover:text-[#047857]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Action Buttons (Desktop) */}
        <div className="hidden lg:flex items-center gap-2.5 shrink-0">
          <Link
            href="/pengaduan"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#009e66] hover:bg-[#008858] text-white text-[14px] font-semibold shadow-sm shadow-emerald-900/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            <PlusCircle className="w-4 h-4 stroke-[2.2]" />
            Kirim Pengaduan
          </Link>
          <Link
            href="/admin"
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-[14px] font-semibold shadow-sm ${
              isActive("/admin")
                ? "bg-[#023b2a] text-white border-[#023b2a]"
                : "bg-white hover:bg-emerald-50/60 text-slate-800 border-[#d6e4dd]"
            }`}
          >
            <UserCheck className="w-4 h-4 stroke-[2]" />
            Aparatur Desa
          </Link>
        </div>

        {/* Mobile Actions: Quick Add + Hamburger */}
        <div className="flex lg:hidden items-center gap-2">
          <Link
            href="/pengaduan"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#009e66] text-white text-xs font-semibold shadow-sm"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>Aduan</span>
          </Link>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="p-2 rounded-xl bg-white border border-[#d6e4dd] text-slate-800 hover:bg-emerald-50"
            aria-label={open ? "Tutup menu" : "Buka menu navigasi"}
            aria-expanded={open}
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Drawer */}
      {open && (
        <div className="lg:hidden border-t border-[#dbe7e1] bg-white px-4 pt-3 pb-4 shadow-lg">
          <div className="flex flex-col gap-1.5">
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={true}
                  onClick={() => {
                    if (pathname !== item.href) setPendingHref(item.href);
                    setOpen(false);
                  }}
                  className={`px-3.5 py-2.5 rounded-xl text-sm font-semibold ${
                    active
                      ? "bg-[#e3f5ec] text-[#047857]"
                      : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <div className="my-1.5 border-t border-slate-100" />
            <Link
              href="/pengaduan"
              onClick={() => setOpen(false)}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#009e66] text-white text-sm font-semibold"
            >
              <PlusCircle className="w-4 h-4" />
              Kirim Pengaduan Baru
            </Link>
            <Link
              href="/admin"
              onClick={() => setOpen(false)}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#d6e4dd] bg-slate-50 text-slate-800 text-sm font-semibold"
            >
              <UserCheck className="w-4 h-4" />
              Login Aparatur Desa
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
