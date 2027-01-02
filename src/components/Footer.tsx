import Link from "next/link";
import { Landmark, MapPin, PhoneCall, ShieldCheck } from "lucide-react";

export function Footer() {
  return (
    <footer className="bg-[#022d20] text-emerald-100/80 border-t border-emerald-900/60 mt-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#00b875] flex items-center justify-center text-white">
              <Landmark className="w-4 h-4" />
            </div>
            <div>
              <p className="font-extrabold text-white tracking-tight text-base">
                SIDAYA
              </p>
              <p className="text-[11px] text-emerald-200/70">
                Sistem Aduan &amp; Layanan Masyarakat
              </p>
            </div>
          </div>
          <p className="text-xs leading-relaxed text-emerald-100/70 max-w-sm">
            Platform digital pelayanan publik untuk meningkatkan transparansi,
            kecepatan respon, dan kemudahan akses warga terhadap layanan desa.
          </p>
        </div>

        <div className="space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-300">
            Menu Layanan
          </h3>
          <ul className="space-y-2 text-sm">
            <li>
              <Link href="/pengaduan" className="hover:text-white">
                Kirim Pengaduan Masyarakat
              </Link>
            </li>
            <li>
              <Link href="/transparansi" className="hover:text-white">
                Transparansi &amp; Lacak Aduan
              </Link>
            </li>
            <li>
              <Link href="/peta" className="hover:text-white">
                Peta Sebaran Pengaduan
              </Link>
            </li>
            <li>
              <Link href="/darurat" className="hover:text-white">
                Kontak Darurat Desa (WhatsApp)
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-300">
            Komitmen Layanan
          </h3>
          <div className="space-y-2 text-xs text-emerald-100/75">
            <p className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#00d689] shrink-0" />
              Mendukung opsi pelaporan anonim &amp; perlindungan data pelapor.
            </p>
            <p className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#00d689] shrink-0" />
              Terintegrasi pemetaan lokasi GPS untuk penanganan tepat sasaran.
            </p>
            <p className="flex items-center gap-2">
              <PhoneCall className="w-4 h-4 text-[#00d689] shrink-0" />
              Terhubung langsung dengan nomor WhatsApp darurat desa.
            </p>
          </div>
        </div>
      </div>
      <div className="border-t border-emerald-900/60 py-4 px-4 text-center text-[11px] text-emerald-200/55">
        © {new Date().getFullYear()} SIDAYA — Sistem Aduan dan Layanan Masyarakat.
        Seluruh data tersimpan aman &amp; terkelola secara transparan.
      </div>
    </footer>
  );
}
