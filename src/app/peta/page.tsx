"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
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
import type { MapComplaintPoint } from "@/components/ComplaintsMapClient";
import { useToast } from "@/components/ToastProvider";

const ComplaintsMapClient = dynamic(
  () =>
    import("@/components/ComplaintsMapClient").then(
      (m) => m.ComplaintsMapClient
    ),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-[420px] lg:h-[580px] rounded-2xl border border-[#dbe7e1] bg-emerald-50/40 flex items-center justify-center text-sm text-slate-500">
        Memuat peta sebaran...
      </div>
    ),
  }
);

export default function PetaSebaranPage() {
  const { showToast } = useToast();
  const [points, setPoints] = useState<MapComplaintPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("Semua");
  const [status, setStatus] = useState("Semua");
  const [q, setQ] = useState("");
  const [appliedQ, setAppliedQ] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const loadPoints = useCallback(
    async (forceRefresh = false) => {
      const cacheKey = `map:${category}:${status}:${appliedQ}`;
      if (!forceRefresh) {
        const cached = getClientCache<MapComplaintPoint[]>(cacheKey);
        if (cached) {
          setPoints(cached);
          setLoading(false);
          return;
        }
      }

      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (category !== "Semua") params.set("category", category);
        if (status !== "Semua") params.set("status", status);
        if (appliedQ) params.set("q", appliedQ);

        const res = await fetch(`/api/complaints/map?${params.toString()}`);
        const json = await res.json();
        if (!res.ok || !json.ok) {
          showToast(json.message || "Gagal memuat peta sebaran.", "error");
          return;
        }
        const items = json.data.items as MapComplaintPoint[];
        setPoints(items);
        setClientCache(cacheKey, items);
      } catch {
        showToast("Tidak dapat terhubung ke server.", "error");
      } finally {
        setLoading(false);
      }
    },
    [category, status, appliedQ, showToast]
  );

  useEffect(() => {
    loadPoints(false);
  }, [loadPoints]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSelectedId(null);
    setAppliedQ(q.trim());
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[#047857] text-xs font-bold mb-2">
            <MapPin className="w-3.5 h-3.5" />
            Pemetaan Masalah Wilayah
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Peta Sebaran Pengaduan
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            Membantu pemerintah desa mengidentifikasi titik permasalahan warga
            berdasarkan kategori dan status penanganan secara visual.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => loadPoints(true)}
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
            Lapor Titik Baru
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
              placeholder="Cari nomor tiket, judul, atau lokasi..."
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
              setSelectedId(null);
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
              setSelectedId(null);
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

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-600 px-1">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-amber-500 border-2 border-white shadow-sm" />
          Menunggu
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-sky-600 border-2 border-white shadow-sm" />
          Diproses
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-emerald-600 border-2 border-white shadow-sm" />
          Selesai
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-rose-600 border-2 border-white shadow-sm" />
          Ditolak
        </span>
        <span className="ml-auto text-slate-500">
          Menampilkan <strong className="text-slate-800">{points.length}</strong>{" "}
          titik laporan
        </span>
      </div>

      {/* Map + List Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8">
          <ComplaintsMapClient
            points={points}
            selectedId={selectedId}
            onSelectPoint={(p) => setSelectedId(p.id)}
          />
        </div>

        <aside className="lg:col-span-4 bg-white rounded-2xl border border-[#dbe7e1] shadow-sm overflow-hidden">
          <div className="px-4 py-3.5 border-b border-slate-100 bg-[#f6faf8]">
            <h2 className="font-bold text-slate-900 text-sm">
              Daftar Titik Laporan
            </h2>
          </div>
          <div className="max-h-[380px] lg:max-h-[530px] overflow-y-auto divide-y divide-slate-100">
            {loading ? (
              <div className="p-6 text-center text-sm text-slate-500">
                Memuat data titik lokasi...
              </div>
            ) : points.length === 0 ? (
              <div className="p-6 text-center text-sm text-slate-500 space-y-2">
                <p>Tidak ada pengaduan berkoordinat yang cocok.</p>
                <Link
                  href="/pengaduan"
                  className="inline-block text-emerald-700 font-bold hover:underline"
                >
                  Kirim pengaduan dengan lokasi GPS →
                </Link>
              </div>
            ) : (
              points.map((p) => {
                const active = selectedId === p.id;
                return (
                  <div
                    key={p.id}
                    onClick={() => setSelectedId(p.id)}
                    className={`p-4 cursor-pointer transition-colors ${
                      active
                        ? "bg-emerald-50/80 border-l-4 border-l-emerald-600"
                        : "hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-[11px] font-bold text-[#047857]">
                        {p.ticketCode}
                      </span>
                      <StatusBadge status={p.status} />
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 leading-snug">
                      {p.title}
                    </h3>
                    <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                      <MapPin className="w-3 h-3 shrink-0 text-emerald-600" />
                      <span>{p.locationText}</span>
                    </p>
                    <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-slate-400">
                      <span>{formatIndonesianDate(p.createdAt)}</span>
                      <Link
                        href={`/lacak/${encodeURIComponent(p.ticketCode)}`}
                        onClick={(e) => e.stopPropagation()}
                        className="font-bold text-emerald-700 hover:underline"
                      >
                        Detail →
                      </Link>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
