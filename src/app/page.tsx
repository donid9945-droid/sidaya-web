import Link from "next/link";
import { unstable_cache } from "next/cache";
import { asc, desc, eq, sql } from "drizzle-orm";
import {
  ArrowRight,
  FilePlus2,
  Map as MapIcon,
  MapPin,
  MessageCircle,
  PhoneCall,
  SearchCheck,
  ShieldAlert,
} from "lucide-react";
import { db } from "@/db";
import { complaints, emergencyContacts } from "@/db/schema";
import { HeroSection } from "@/components/HeroSection";
import { StatusBadge } from "@/components/StatusBadge";
import { buildWhatsappUrl, formatIndonesianDate } from "@/lib/constants";

export const dynamic = "force-dynamic";

const getHomePageData = unstable_cache(
  async () => {
    const [statsRows, latestRows, contactRows] = await Promise.all([
      db
        .select({
          total: sql<number>`count(*)::int`,
          menunggu: sql<number>`count(*) filter (where ${complaints.status} = 'Menunggu')::int`,
          diproses: sql<number>`count(*) filter (where ${complaints.status} = 'Diproses')::int`,
          selesai: sql<number>`count(*) filter (where ${complaints.status} = 'Selesai')::int`,
        })
        .from(complaints)
        .where(eq(complaints.isPublic, true)),
      db
        .select({
          id: complaints.id,
          ticketCode: complaints.ticketCode,
          category: complaints.category,
          title: complaints.title,
          locationText: complaints.locationText,
          status: complaints.status,
          reporterName: complaints.reporterName,
          createdAt: complaints.createdAt,
          hasPhoto: sql<boolean>`${complaints.photoData} is not null`,
        })
        .from(complaints)
        .where(eq(complaints.isPublic, true))
        .orderBy(desc(complaints.createdAt))
        .limit(3),
      db
        .select({
          id: emergencyContacts.id,
          name: emergencyContacts.name,
          roleLabel: emergencyContacts.roleLabel,
          phoneDisplay: emergencyContacts.phoneDisplay,
          whatsappNumber: emergencyContacts.whatsappNumber,
          whatsappTemplate: emergencyContacts.whatsappTemplate,
          operatingHours: emergencyContacts.operatingHours,
        })
        .from(emergencyContacts)
        .where(eq(emergencyContacts.isActive, true))
        .orderBy(asc(emergencyContacts.priorityOrder))
        .limit(3),
    ]);

    const agg = statsRows[0];
    return {
      stats: {
        total: Number(agg?.total ?? 0),
        menunggu: Number(agg?.menunggu ?? 0),
        diproses: Number(agg?.diproses ?? 0),
        selesai: Number(agg?.selesai ?? 0),
      },
      latestReports: latestRows.map((r) => ({
        ...r,
        createdAt:
          r.createdAt instanceof Date
            ? r.createdAt.toISOString()
            : String(r.createdAt),
      })),
      quickContacts: contactRows,
    };
  },
  ["sidaya-home-data-v1"],
  { revalidate: 30, tags: ["home-data"] }
);

export default async function HomePage() {
  let stats = { total: 0, menunggu: 0, diproses: 0, selesai: 0 };
  let latestReports: {
    id: number;
    ticketCode: string;
    category: string;
    title: string;
    locationText: string;
    status: string;
    reporterName: string;
    createdAt: string;
    hasPhoto: boolean;
  }[] = [];
  let quickContacts: {
    id: number;
    name: string;
    roleLabel: string;
    phoneDisplay: string;
    whatsappNumber: string;
    whatsappTemplate: string;
    operatingHours: string;
  }[] = [];
  let dbError = false;

  try {
    const data = await getHomePageData();
    stats = data.stats;
    latestReports = data.latestReports;
    quickContacts = data.quickContacts;
  } catch (err) {
    console.error("HomePage DB load warning:", err);
    dbError = true;
  }

  return (
    <div>
      {/* Hero section split layout: konten kiri, 4 statistik kanan */}
      <HeroSection stats={stats} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 space-y-12">

        {dbError && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-sm text-amber-800">
            Koneksi database sedang disiapkan atau belum tersedia. Silakan coba
            muat ulang beberapa saat lagi.
          </div>
        )}

        {/* Akses Cepat Layanan Utama */}
        <section className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                Akses Cepat Layanan Masyarakat
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Pilih layanan yang Anda butuhkan secara langsung dari satu portal.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Link
              href="/pengaduan"
              className="group bg-white rounded-2xl border border-[#dbe7e1] p-5 hover:border-emerald-400 hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center mb-4 group-hover:bg-[#009e66] group-hover:text-white transition-colors">
                  <FilePlus2 className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-slate-900 text-base">
                  Pengaduan Masyarakat
                </h3>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                  Kirim keluhan lengkap dengan upload foto pendukung dan share
                  location GPS.
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-[#047857]">
                Buat Laporan <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </span>
            </Link>

            <Link
              href="/peta"
              className="group bg-white rounded-2xl border border-[#dbe7e1] p-5 hover:border-emerald-400 hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="w-11 h-11 rounded-2xl bg-sky-50 text-sky-700 flex items-center justify-center mb-4 group-hover:bg-sky-600 group-hover:text-white transition-colors">
                  <MapIcon className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-slate-900 text-base">
                  Peta Sebaran Aduan
                </h3>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                  Visualisasi sebaran lokasi permasalahan untuk pemetaan &amp;
                  prioritas pemerintah.
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-sky-700">
                Buka Peta <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </span>
            </Link>

            <Link
              href="/transparansi"
              className="group bg-white rounded-2xl border border-[#dbe7e1] p-5 hover:border-emerald-400 hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="w-11 h-11 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center mb-4 group-hover:bg-teal-600 group-hover:text-white transition-colors">
                  <SearchCheck className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-slate-900 text-base">
                  Transparansi &amp; Lacak
                </h3>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                  Pantau progres tindak lanjut seluruh laporan masyarakat secara
                  terbuka.
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-teal-700">
                Lihat Laporan <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </span>
            </Link>

            <Link
              href="/darurat"
              className="group bg-white rounded-2xl border border-[#dbe7e1] p-5 hover:border-rose-300 hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="w-11 h-11 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mb-4 group-hover:bg-rose-600 group-hover:text-white transition-colors">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-slate-900 text-base">
                  Kontak Darurat Desa
                </h3>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                  Ambulans, Babinsa, PLN, Damkar — terhubung langsung ke WhatsApp
                  &amp; telepon.
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-rose-600">
                Hubungi Cepat <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </span>
            </Link>
          </div>
        </section>

        {/* Pengaduan Terbaru Publik */}
        <section className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 sm:gap-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                Pengaduan &amp; Tindak Lanjut Terbaru
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Data langsung dari basis data layanan SIDAYA secara real-time.
              </p>
            </div>
            <Link
              href="/transparansi"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#047857] hover:text-emerald-800 whitespace-nowrap self-start sm:self-auto"
            >
              Lihat Semua <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {latestReports.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-[#c7d9d1] p-10 text-center space-y-3">
              <p className="text-slate-600 font-medium">
                Belum ada pengaduan yang tercatat.
              </p>
              <Link
                href="/pengaduan"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#009e66] text-white text-sm font-semibold hover:bg-[#008858]"
              >
                <FilePlus2 className="w-4 h-4" />
                Jadilah yang pertama melapor
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {latestReports.map((item) => (
                <Link
                  key={item.id}
                  href={`/lacak/${encodeURIComponent(item.ticketCode)}`}
                  className="group bg-white rounded-2xl border border-[#dbe7e1] overflow-hidden hover:border-emerald-400 hover:shadow-md transition-all flex flex-col"
                >
                  {item.hasPhoto && (
                    <div className="h-40 w-full overflow-hidden bg-slate-100">
                      <img
                        src={`/api/complaints/photo/${item.id}`}
                        alt={item.title}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                  )}
                  <div className="p-5 flex-1 flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-xs font-bold text-[#047857] bg-emerald-50 border border-emerald-200/70 px-2.5 py-0.5 rounded-lg">
                        {item.ticketCode}
                      </span>
                      <StatusBadge status={item.status} />
                    </div>
                    <h3 className="font-bold text-slate-900 leading-snug group-hover:text-[#047857]">
                      {item.title}
                    </h3>
                    <div className="mt-auto pt-3 border-t border-slate-100 space-y-1.5 text-xs text-slate-500">
                      <p className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>{item.locationText}</span>
                      </p>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-slate-600">
                          {item.category}
                        </span>
                        <span>{formatIndonesianDate(item.createdAt)}</span>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Pratinjau Kontak Darurat WhatsApp */}
        {quickContacts.length > 0 && (
          <section className="bg-white rounded-3xl border border-[#dbe7e1] p-6 sm:p-8 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold mb-2">
                  <PhoneCall className="w-3.5 h-3.5" />
                  Siaga Darurat Desa
                </span>
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                  Butuh Bantuan Mendesak?
                </h2>
              </div>
              <Link
                href="/darurat"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[#047857] hover:text-emerald-800 whitespace-nowrap"
              >
                Semua Kontak Darurat <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {quickContacts.map((c) => (
                <div
                  key={c.id}
                  className="rounded-2xl border border-[#dbe7e1] bg-[#f8fbf9] p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <p className="text-xs font-semibold text-emerald-700">
                      {c.operatingHours}
                    </p>
                    <h3 className="mt-1 font-bold text-slate-900 text-base">
                      {c.name}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">{c.roleLabel}</p>
                    <p className="mt-2 text-sm font-extrabold text-slate-800">
                      {c.phoneDisplay}
                    </p>
                  </div>
                  <a
                    href={buildWhatsappUrl(c.whatsappNumber, c.whatsappTemplate)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#009e66] hover:bg-[#008858] text-white text-sm font-semibold shadow-sm"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Hubungi WhatsApp
                  </a>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
