import Link from "next/link";
import { PlusCircle, Search } from "lucide-react";

export function HeroSection() {
  return (
    <section className="hero-dot-grid text-white relative overflow-hidden">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-16 sm:pt-12 sm:pb-20 text-center relative z-10">
        {/* Top pill badge */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 border border-emerald-300/20 backdrop-blur-sm text-xs sm:text-[13px] font-medium text-emerald-50 mb-7">
          <span className="w-2 h-2 rounded-full bg-[#00e092] shadow-[0_0_8px_rgba(0,224,146,0.9)]" />
          Portal Resmi Pengaduan &amp; Layanan Masyarakat
        </div>

        {/* Display headline */}
        <h1 className="text-[36px] sm:text-[52px] lg:text-[64px] font-extrabold tracking-tight leading-[1.1] max-w-4xl mx-auto">
          Suara Warga Membangun{" "}
          <span className="text-[#6ee7b7]">Desa</span>
        </h1>

        {/* Supporting subtitle */}
        <p className="mt-5 text-[15px] sm:text-[18px] text-[#cfe7dc] max-w-2xl mx-auto leading-relaxed font-normal">
          Sampaikan pengaduan fasilitas, keluhan layanan, atau laporan kondisi
          wilayah lengkap dengan foto &amp; lokasi. Pantau tindak lanjutnya
          secara transparan dalam satu pintu.
        </p>

        {/* CTA Buttons */}
        <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3.5">
          <Link
            href="/pengaduan"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-2xl bg-[#00d689] hover:bg-[#00bf7a] text-[#022c1e] font-bold text-[15px] shadow-lg shadow-emerald-950/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
          >
            <PlusCircle className="w-5 h-5 stroke-[2.3]" />
            Buat Aduan
          </Link>
          <Link
            href="/transparansi"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/25 text-white font-semibold text-[15px] backdrop-blur-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
          >
            <Search className="w-5 h-5" />
            Lacak Aduan
          </Link>
        </div>
      </div>
    </section>
  );
}
