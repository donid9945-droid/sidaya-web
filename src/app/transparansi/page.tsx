"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  MapPin,
  PlusCircle,
  RefreshCw,
  Search,
} from "lucide-react";
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_STATUSES,
  formatIndonesianDate,
} from "@/lib/constants";
import { getClientCache, setClientCache } from "@/lib/cache";
import { StatusBadge } from "@/components/StatusBadge";
import { useToast } from "@/components/ToastProvider";

interface PublicComplaintItem {
  id: number;
  ticketCode: string;
  category: string;
  title: string;
  description: string;
  reporterName: string;
  isAnonymous: boolean;
  locationText: string;
  latitude: number | null;
  longitude: number | null;
  hasPhoto?: boolean;
  photoUrl: string | null;
  status: string;
  officialResponse: string | null;
  createdAt: string;
}

interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface CachedComplaintsPayload {
  items: PublicComplaintItem[];
  pagination: PaginationInfo;
}

export default function TransparansiPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<PublicComplaintItem[]>([]);
  const [pagination, setPagination] = useState<PaginationInfo>({
    page: 1,
    limit: 9,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [appliedQ, setAppliedQ] = useState("");
  const [category, setCategory] = useState("Semua");
  const [status, setStatus] = useState("Semua");
  const [page, setPage] = useState(1);

  const loadData = useCallback(
    async (forceRefresh = false) => {
      const cacheKey = `complaints:${category}:${status}:${appliedQ}:${page}`;
      if (!forceRefresh) {
        const cached = getClientCache<CachedComplaintsPayload>(cacheKey);
        if (cached) {
          setItems(cached.items);
          setPagination(cached.pagination);
          setLoading(false);
          return;
        }
      }

      setLoading(true);
      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: "9",
        });
        if (category !== "Semua") params.set("category", category);
        if (status !== "Semua") params.set("status", status);
        if (appliedQ) params.set("q", appliedQ);

        const res = await fetch(`/api/complaints?${params.toString()}`);
        const json = await res.json();
        if (!res.ok || !json.ok) {
          showToast(json.message || "Gagal memuat data pengaduan.", "error");
          return;
        }
        const payload = json.data as CachedComplaintsPayload;
        setItems(payload.items);
        setPagination(payload.pagination);
        setClientCache(cacheKey, payload);
      } catch {
        showToast("Terjadi gangguan koneksi.", "error");
      } finally {
        setLoading(false);
      }
    },
    [category, status, appliedQ, page, showToast]
  );

  useEffect(() => {
    loadData(false);
  }, [loadData]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setAppliedQ(q.trim());
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[#047857] text-xs font-bold mb-2">
            Transparansi Publik
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Daftar &amp; Pelacakan Pengaduan
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Cari nomor tiket atau pantau seluruh tindak lanjut pengaduan warga
            secara terbuka.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => loadData(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-[#d6e4dd] text-slate-700 text-sm font-semibold hover:bg-emerald-50 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            Segarkan
          </button>
          <Link
            href="/pengaduan"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#009e66] hover:bg-[#008858] text-white text-sm font-semibold"
          >
            <PlusCircle className="w-4 h-4" />
            Kirim Pengaduan
          </Link>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-[#dbe7e1] p-4 shadow-sm flex flex-col lg:flex-row gap-3">
        <form onSubmit={handleSearch} className="flex-1 flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari nomor tiket (SID-...), judul, atau lokasi..."
              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[#ceddd6] text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold cursor-pointer"
          >
            Cari
          </button>
        </form>

        <div className="grid grid-cols-2 sm:flex gap-2">
          <select
            value={category}
            onChange={(e) => {
              setPage(1);
              setCategory(e.target.value);
            }}
            className="px-3.5 py-2.5 rounded-xl border border-[#ceddd6] bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="Semua">Semua Kategori</option>
            {COMPLAINT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={status}
            onChange={(e) => {
              setPage(1);
              setStatus(e.target.value);
            }}
            className="px-3.5 py-2.5 rounded-xl border border-[#ceddd6] bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="Semua">Semua Status</option>
            {COMPLAINT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="bg-white rounded-2xl border border-[#dbe7e1] h-64 animate-pulse"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-[#c7d9d1] p-12 text-center space-y-2">
          <p className="text-slate-700 font-bold">
            Tidak ada pengaduan yang ditemukan.
          </p>
          <p className="text-sm text-slate-500">
            Coba ubah filter pencarian atau kirim pengaduan baru.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((item) => (
            <Link
              key={item.id}
              href={`/lacak/${encodeURIComponent(item.ticketCode)}`}
              className="group bg-white rounded-2xl border border-[#dbe7e1] overflow-hidden hover:border-emerald-400 hover:shadow-md transition-all flex flex-col"
            >
              {item.photoUrl && (
                <div className="h-44 overflow-hidden bg-slate-100">
                  <img
                    src={item.photoUrl}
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
                <h2 className="font-bold text-slate-900 leading-snug group-hover:text-[#047857]">
                  {item.title}
                </h2>
                <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                  {item.description}
                </p>
                <div className="mt-auto pt-3 border-t border-slate-100 space-y-1.5 text-xs text-slate-500">
                  <p className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>{item.locationText}</span>
                  </p>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-slate-700">
                      {item.isAnonymous ? "Anonim" : item.reporterName}
                    </span>
                    <span>{formatIndonesianDate(item.createdAt)}</span>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Backend Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between gap-4 bg-white rounded-2xl border border-[#dbe7e1] px-4 py-3">
          <p className="text-xs sm:text-sm text-slate-600">
            Halaman <strong>{pagination.page}</strong> dari{" "}
            <strong>{pagination.totalPages}</strong> ({pagination.total} laporan)
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              Sebelumnya
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() =>
                setPage((p) => Math.min(pagination.totalPages, p + 1))
              }
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            >
              Berikutnya
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
