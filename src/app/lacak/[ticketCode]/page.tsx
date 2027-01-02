"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Calendar,
  Clock,
  ExternalLink,
  MapPin,
  MessageSquareText,
  User,
} from "lucide-react";
import { formatCategoryLabel, formatIndonesianDate } from "@/lib/constants";
import { StatusBadge } from "@/components/StatusBadge";

const MiniMapPreview = dynamic(
  () => import("@/components/MiniMapPreview").then((m) => m.MiniMapPreview),
  { ssr: false }
);

interface ComplaintDetail {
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
  photoData: string | null;
  status: string;
  officialResponse: string | null;
  createdAt: string;
  updatedAt: string;
}

interface LogItem {
  id: number;
  status: string;
  note: string;
  actor: string;
  createdAt: string;
}

export default function LacakDetailPage() {
  const params = useParams<{ ticketCode: string }>();
  const ticketCode = decodeURIComponent(params.ticketCode || "").toUpperCase();

  const [complaint, setComplaint] = useState<ComplaintDetail | null>(null);
  const [logs, setLogs] = useState<LogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setErrorMsg(null);
      try {
        const res = await fetch(
          `/api/complaints/${encodeURIComponent(ticketCode)}`
        );
        const json = await res.json();
        if (!active) return;
        if (!res.ok || !json.ok) {
          setErrorMsg(json.message || "Nomor tiket tidak ditemukan.");
          setComplaint(null);
          return;
        }
        setComplaint(json.data.complaint);
        setLogs(json.data.logs || []);
      } catch {
        if (active) setErrorMsg("Gagal terhubung ke server.");
      } finally {
        if (active) setLoading(false);
      }
    }
    if (ticketCode) load();
    return () => {
      active = false;
    };
  }, [ticketCode]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-14 text-center text-sm text-slate-500">
        Mencari laporan <strong>{ticketCode}</strong>...
      </div>
    );
  }

  if (errorMsg || !complaint) {
    return (
      <div className="max-w-xl mx-auto px-4 py-14">
        <div className="bg-white rounded-3xl border border-[#dbe7e1] p-8 text-center space-y-4 shadow-sm">
          <h1 className="text-xl font-extrabold text-slate-900">
            Tiket Tidak Ditemukan
          </h1>
          <p className="text-sm text-slate-600">{errorMsg}</p>
          <div className="flex flex-col sm:flex-row justify-center gap-2.5 pt-2">
            <Link
              href="/transparansi"
              className="px-5 py-2.5 rounded-xl bg-[#009e66] text-white text-sm font-semibold hover:bg-[#008858]"
            >
              Lihat Daftar Pengaduan
            </Link>
            <Link
              href="/"
              className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50"
            >
              Kembali ke Beranda
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const mapsLink =
    complaint.latitude !== null && complaint.longitude !== null
      ? `https://www.google.com/maps?q=${complaint.latitude},${complaint.longitude}`
      : null;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <Link
        href="/transparansi"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#047857] hover:underline"
      >
        <ArrowLeft className="w-4 h-4" />
        Kembali ke Transparansi
      </Link>

      <div className="bg-white rounded-3xl border border-[#dbe7e1] overflow-hidden shadow-sm">
        <div className="bg-gradient-to-br from-[#034330] to-[#022e21] text-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-3 py-1 rounded-lg bg-white/15 border border-white/20 text-xs font-extrabold tracking-wider text-[#6ee7b7]">
                {complaint.ticketCode}
              </span>
              <span className="px-3 py-1 rounded-lg bg-white/10 text-xs font-medium text-emerald-100">
                {formatCategoryLabel(complaint.category)}
              </span>
            </div>
            <h1 className="text-xl sm:text-3xl font-extrabold leading-tight">
              {complaint.title}
            </h1>
          </div>
          <div className="shrink-0">
            <StatusBadge status={complaint.status} />
          </div>
        </div>

        <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-6">
            {complaint.photoData && (
              <div className="rounded-2xl overflow-hidden border border-[#dbe7e1] bg-slate-50">
                <img
                  src={complaint.photoData}
                  alt={complaint.title}
                  className="w-full max-h-96 object-cover"
                />
              </div>
            )}

            <div className="space-y-2">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                Uraian Laporan
              </h2>
              <p className="text-sm sm:text-[15px] text-slate-800 leading-relaxed whitespace-pre-line">
                {complaint.description}
              </p>
            </div>

            {complaint.officialResponse && (
              <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-5 space-y-2">
                <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
                  <MessageSquareText className="w-4 h-4" />
                  Tanggapan Resmi Aparatur Desa
                </div>
                <p className="text-sm text-emerald-950 leading-relaxed whitespace-pre-line">
                  {complaint.officialResponse}
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl bg-[#f7fbf9] border border-[#dbe7e1] p-3.5 flex items-center gap-3">
                <User className="w-4 h-4 text-emerald-700 shrink-0" />
                <div>
                  <p className="text-[11px] text-slate-500">Pelapor</p>
                  <p className="font-bold text-slate-800">
                    {complaint.isAnonymous ? "Anonim" : complaint.reporterName}
                  </p>
                </div>
              </div>
              <div className="rounded-xl bg-[#f7fbf9] border border-[#dbe7e1] p-3.5 flex items-center gap-3">
                <Calendar className="w-4 h-4 text-emerald-700 shrink-0" />
                <div>
                  <p className="text-[11px] text-slate-500">Tanggal Masuk</p>
                  <p className="font-bold text-slate-800">
                    {formatIndonesianDate(complaint.createdAt)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-2xl border border-[#dbe7e1] p-5 space-y-3 bg-[#f9fcfa]">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#047857]" />
                Lokasi Kejadian
              </h2>
              <p className="text-sm text-slate-700">{complaint.locationText}</p>
              {complaint.latitude !== null && complaint.longitude !== null && (
                <>
                  <MiniMapPreview
                    latitude={complaint.latitude}
                    longitude={complaint.longitude}
                    status={complaint.status}
                  />
                  {mapsLink && (
                    <a
                      href={mapsLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#047857] hover:underline"
                    >
                      Buka di Google Maps
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </>
              )}
            </div>

            <div className="rounded-2xl border border-[#dbe7e1] p-5 space-y-4">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#047857]" />
                Riwayat Tindak Lanjut
              </h2>
              <ol className="relative border-l-2 border-emerald-200 ml-2 space-y-5">
                {logs.map((log) => (
                  <li key={log.id} className="ml-4 space-y-1">
                    <span className="absolute -left-[7px] mt-1.5 w-3 h-3 rounded-full bg-emerald-600 ring-4 ring-white" />
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <StatusBadge status={log.status} />
                      <span className="text-[11px] text-slate-400">
                        {formatIndonesianDate(log.createdAt)}
                      </span>
                    </div>
                    <p className="text-sm text-slate-700 leading-snug">
                      {log.note}
                    </p>
                    <p className="text-[11px] font-semibold text-slate-500">
                      Oleh: {log.actor}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
