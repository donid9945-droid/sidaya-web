import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  FilePlus2,
  Hourglass,
  PlusCircle,
  Search,
} from "lucide-react";

export interface HeroStats {
  total: number;
  menunggu: number;
  diproses: number;
  selesai: number;
}

export function HeroSection({ stats }: { stats: HeroStats }) {
  return (
    <section className="hero-dot-grid text-white relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 lg:py-16 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Kolom Kiri (Desktop) / Atas (HP): Badge, Judul, Deskripsi, Tombol */}
          <div className="lg:col-span-7 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 border border-emerald-300/20 backdrop-blur-sm text-xs sm:text-[13px] font-medium text-emerald-50 mb-6">
              <span className="w-2 h-2 rounded-full bg-[#00e092] shadow-[0_0_8px_rgba(0,224,146,0.9)]" />
              Portal Resmi Pengaduan &amp; Layanan Masyarakat
            </div>

            <h1 className="text-[34px] sm:text-[48px] lg:text-[56px] font-extrabold tracking-tight leading-[1.1] max-w-2xl mx-auto lg:mx-0">
              Suara Warga Membangun{" "}
              <span className="text-[#6ee7b7]">Desa</span>
            </h1>

            <p className="mt-5 text-[15px] sm:text-[17px] text-[#cfe7dc] max-w-xl mx-auto lg:mx-0 leading-relaxed font-normal">
              Sampaikan pengaduan fasilitas, keluhan layanan, atau laporan kondisi
              wilayah lengkap dengan foto &amp; lokasi. Pantau tindak lanjutnya
              secara transparan dalam satu pintu.
            </p>

            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5">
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

          {/* Kolom Kanan (Desktop) / Bawah (HP): 4 Kartu Statistik Grid 2x2 */}
          <div className="lg:col-span-5 grid grid-cols-2 gap-3 sm:gap-4 text-left">
            <div className="bg-white rounded-2xl border border-[#dbe7e1] p-4 sm:p-5 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-slate-500">
                  Total Aduan
                </span>
                <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 hidden sm:flex items-center justify-center shrink-0">
                  <FilePlus2 className="w-4 h-4" />
                </div>
              </div>
              <p className="mt-2 text-2xl sm:text-4xl font-extrabold text-slate-900">
                {stats.total}
              </p>
              <p className="mt-1 text-[11px] sm:text-xs text-slate-500">
                Tercatat transparan
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-[#dbe7e1] p-4 sm:p-5 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-slate-500">
                  Menunggu
                </span>
                <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 hidden sm:flex items-center justify-center shrink-0">
                  <Hourglass className="w-4 h-4" />
                </div>
              </div>
              <p className="mt-2 text-2xl sm:text-4xl font-extrabold text-amber-600">
                {stats.menunggu}
              </p>
              <p className="mt-1 text-[11px] sm:text-xs text-slate-500">
                Belum ditindaklanjuti
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-[#dbe7e1] p-4 sm:p-5 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-slate-500">
                  Diproses
                </span>
                <div className="w-8 h-8 rounded-xl bg-sky-50 text-sky-700 hidden sm:flex items-center justify-center shrink-0">
                  <Clock className="w-4 h-4" />
                </div>
              </div>
              <p className="mt-2 text-2xl sm:text-4xl font-extrabold text-sky-700">
                {stats.diproses}
              </p>
              <p className="mt-1 text-[11px] sm:text-xs text-slate-500">
                Tindak lanjut aktif
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-[#dbe7e1] p-4 sm:p-5 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-slate-500">
                  Selesai
                </span>
                <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 hidden sm:flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
              </div>
              <p className="mt-2 text-2xl sm:text-4xl font-extrabold text-emerald-700">
                {stats.selesai}
              </p>
              <p className="mt-1 text-[11px] sm:text-xs text-slate-500">
                Laporan tuntas
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
