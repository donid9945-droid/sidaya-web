"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  Camera,
  CheckCircle2,
  Copy,
  Crosshair,
  FilePlus2,
  Loader2,
  MapPin,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";
import { COMPLAINT_CATEGORIES, formatCategoryLabel } from "@/lib/constants";
import { compressImageFile } from "@/lib/image-client";
import { invalidateClientCachePrefix } from "@/lib/cache";
import { useToast } from "@/components/ToastProvider";

const LocationPickerMap = dynamic(
  () =>
    import("@/components/LocationPickerMap").then((m) => m.LocationPickerMap),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-[260px] rounded-2xl border border-[#dbe7e1] bg-emerald-50/40 flex items-center justify-center text-sm text-slate-500">
        Memuat peta lokasi...
      </div>
    ),
  }
);

export default function PengaduanPage() {
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [nextTicketPreview, setNextTicketPreview] = useState("Otomatis dibuat");
  const [category, setCategory] = useState<string>(COMPLAINT_CATEGORIES[0]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [reporterName, setReporterName] = useState("");
  const [reporterPhone, setReporterPhone] = useState("");
  const [locationText, setLocationText] = useState("");
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [locLoading, setLocLoading] = useState(false);

  const [photoData, setPhotoData] = useState<string | null>(null);
  const [photoMime, setPhotoMime] = useState<string | null>(null);
  const [photoSizeKB, setPhotoSizeKB] = useState<number>(0);
  const [photoLoading, setPhotoLoading] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [submittedTicket, setSubmittedTicket] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/complaints/next-ticket")
      .then((r) => r.json())
      .then((res) => {
        if (res.ok && res.data?.nextTicket) {
          setNextTicketPreview(res.data.nextTicket);
        }
      })
      .catch(() => {
        // biarkan default preview
      });
  }, [submittedTicket]);

  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      showToast(
        "Browser tidak mendukung GPS. Silakan klik titik langsung di peta.",
        "error"
      );
      return;
    }
    setLocLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setLatitude(lat);
        setLongitude(lng);
        setLocLoading(false);
        showToast("Titik lokasi GPS berhasil diambil.", "success");
      },
      (err) => {
        setLocLoading(false);
        if (err.code === err.PERMISSION_DENIED) {
          showToast(
            "Izin lokasi ditolak. Anda tetap bisa mengklik titik lokasi langsung pada peta.",
            "error"
          );
        } else {
          showToast(
            "Gagal mendapatkan sinyal GPS. Silakan pilih titik lokasi secara manual di peta.",
            "error"
          );
        }
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoLoading(true);
    try {
      const result = await compressImageFile(file);
      setPhotoData(result.dataUrl);
      setPhotoMime(result.mime);
      setPhotoSizeKB(result.sizeKB);
      showToast(`Foto siap diunggah (${result.sizeKB} KB).`, "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Gagal memproses foto.",
        "error"
      );
    } finally {
      setPhotoLoading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    if (title.trim().length < 5) {
      showToast("Judul pengaduan minimal 5 karakter.", "error");
      return;
    }
    if (description.trim().length < 10) {
      showToast("Uraian pengaduan minimal 10 karakter.", "error");
      return;
    }
    if (locationText.trim().length < 4) {
      showToast("Alamat / patokan lokasi wajib diisi.", "error");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        category: String(category),
        title: title.trim(),
        description: description.trim(),
        isAnonymous: Boolean(isAnonymous),
        reporterName: isAnonymous ? "Anonim" : reporterName.trim(),
        reporterPhone: reporterPhone.trim(),
        locationText: locationText.trim(),
        latitude: typeof latitude === "number" ? latitude : null,
        longitude: typeof longitude === "number" ? longitude : null,
        photoData: photoData || null,
        photoMime: photoMime || null,
        isPublic: true,
      };

      const res = await fetch("/api/complaints", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();

      if (!res.ok || !json.ok) {
        showToast(json.message || "Gagal mengirim pengaduan.", "error");
        return;
      }

      invalidateClientCachePrefix("complaints:");
      invalidateClientCachePrefix("map:");
      setSubmittedTicket(json.data.ticketCode);
      showToast("Pengaduan Anda berhasil tercatat!", "success");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      showToast("Terjadi gangguan koneksi. Silakan coba kirim ulang.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setSubmittedTicket(null);
    setTitle("");
    setDescription("");
    setLocationText("");
    setReporterName("");
    setReporterPhone("");
    setIsAnonymous(false);
    setLatitude(null);
    setLongitude(null);
    setPhotoData(null);
    setPhotoMime(null);
    setPhotoSizeKB(0);
  };

  const copyTicket = async () => {
    if (!submittedTicket) return;
    try {
      await navigator.clipboard.writeText(submittedTicket);
      showToast("Nomor tiket disalin ke clipboard.", "success");
    } catch {
      showToast("Silakan salin nomor tiket secara manual.", "info");
    }
  };

  if (submittedTicket) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white rounded-3xl border border-[#dbe7e1] p-8 sm:p-10 shadow-sm text-center space-y-6">
          <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              Pengaduan Berhasil Dikirim!
            </h1>
            <p className="text-sm sm:text-base text-slate-600">
              Simpan nomor tiket berikut untuk memantau proses tindak lanjut
              laporan Anda kapan saja.
            </p>
          </div>

          <div className="bg-[#f2f8f5] border border-emerald-200 rounded-2xl p-5 inline-flex flex-col sm:flex-row items-center gap-4">
            <span className="text-2xl sm:text-3xl font-extrabold tracking-wide text-[#047857]">
              {submittedTicket}
            </span>
            <button
              type="button"
              onClick={copyTicket}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-emerald-300 text-emerald-800 text-sm font-semibold hover:bg-emerald-50 cursor-pointer"
            >
              <Copy className="w-4 h-4" />
              Salin Kode
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Link
              href={`/lacak/${encodeURIComponent(submittedTicket)}`}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#009e66] hover:bg-[#008858] text-white font-semibold text-sm"
            >
              <Search className="w-4 h-4" />
              Lacak Status Laporan
            </Link>
            <button
              type="button"
              onClick={resetForm}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-white border border-[#d6e4dd] text-slate-800 font-semibold text-sm hover:bg-slate-50 cursor-pointer"
            >
              <FilePlus2 className="w-4 h-4" />
              Kirim Laporan Lain
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      <div className="bg-gradient-to-br from-[#034330] to-[#022e21] text-white rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-emerald-200 text-xs font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-[#00e092]" />
            Formulir Resmi SIDAYA
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Kirim Pengaduan Masyarakat
          </h1>
          <p className="text-sm text-emerald-100/80 max-w-xl">
            Lengkapi rincian keluhan beserta foto pendukung dan titik lokasi
            agar aparatur desa dapat menindaklanjuti lebih cepat dan tepat.
          </p>
        </div>
        <div className="bg-white/10 border border-white/15 rounded-2xl px-4 py-3 text-left sm:text-right shrink-0">
          <p className="text-[11px] uppercase tracking-wider text-emerald-200/80 font-semibold">
            Perkiraan Nomor Tiket
          </p>
          <p className="text-lg font-extrabold text-[#6ee7b7] mt-0.5">
            {nextTicketPreview}
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-3xl border border-[#dbe7e1] p-6 sm:p-8 shadow-sm space-y-6"
      >
        {/* Kategori & Judul */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label className="text-sm font-bold text-slate-800 block">
              Kategori Laporan <span className="text-rose-500">*</span>
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#ceddd6] bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              {COMPLAINT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {formatCategoryLabel(cat)}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2 space-y-1.5">
            <label className="text-sm font-bold text-slate-800 block">
              Judul Pengaduan <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Jalan berlubang di depan SD Negeri 01"
              maxLength={180}
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#ceddd6] text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>

        {/* Deskripsi */}
        <div className="space-y-1.5">
          <label className="text-sm font-bold text-slate-800 block">
            Uraian Lengkap Kejadian / Keluhan{" "}
            <span className="text-rose-500">*</span>
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Jelaskan kondisi di lapangan, sejak kapan terjadi, dan dampaknya bagi warga..."
            rows={4}
            maxLength={3000}
            required
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#ceddd6] text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-y"
          />
        </div>

        {/* Upload Foto Pendukung */}
        <div className="space-y-2.5 pt-2 border-t border-slate-100">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <label className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <Camera className="w-4 h-4 text-[#047857]" />
              Foto Pendukung (Opsional, Sangat Disarankan)
            </label>
            <span className="text-xs text-slate-500">
              JPG/PNG/WebP • otomatis dikompresi ringan
            </span>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            capture="environment"
            onChange={handleFileChange}
            className="hidden"
          />

          {!photoData ? (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={photoLoading}
              className="w-full border-2 border-dashed border-[#c2d8ce] hover:border-emerald-500 bg-[#f7fbf9] hover:bg-emerald-50/50 rounded-2xl p-7 flex flex-col items-center justify-center gap-2 text-center cursor-pointer disabled:opacity-60"
            >
              {photoLoading ? (
                <>
                  <Loader2 className="w-6 h-6 text-emerald-700 animate-spin" />
                  <span className="text-sm font-semibold text-emerald-800">
                    Mengompresi foto...
                  </span>
                </>
              ) : (
                <>
                  <div className="w-11 h-11 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                    <Upload className="w-5 h-5" />
                  </div>
                  <p className="text-sm font-bold text-slate-800">
                    Klik untuk unggah foto atau ambil dari kamera HP
                  </p>
                  <p className="text-xs text-slate-500">
                    Foto bukti membantu mempercepat verifikasi oleh petugas desa
                  </p>
                </>
              )}
            </button>
          ) : (
            <div className="relative rounded-2xl overflow-hidden border border-[#dbe7e1] bg-slate-50">
              <img
                src={photoData}
                alt="Pratinjau foto pendukung"
                className="w-full max-h-72 object-cover"
              />
              <div className="p-3 bg-white flex items-center justify-between gap-2 border-t border-slate-100">
                <span className="text-xs font-semibold text-emerald-700">
                  Foto terpasang • {photoSizeKB} KB (siap dikirim)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Ganti Foto
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPhotoData(null);
                      setPhotoMime(null);
                      setPhotoSizeKB(0);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-50 text-rose-700 text-xs font-semibold hover:bg-rose-100 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Hapus
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Share Location & Peta Interaktif */}
        <div className="space-y-3 pt-2 border-t border-slate-100">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <label className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#047857]" />
              Lokasi Kejadian &amp; Share Location
            </label>
            <button
              type="button"
              onClick={handleGetLocation}
              disabled={locLoading}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-[#047857] text-xs font-bold cursor-pointer disabled:opacity-60"
            >
              {locLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Crosshair className="w-3.5 h-3.5" />
              )}
              {locLoading ? "Mencari GPS..." : "Ambil Lokasi GPS Saya"}
            </button>
          </div>

          <input
            type="text"
            value={locationText}
            onChange={(e) => setLocationText(e.target.value)}
            placeholder="Contoh: Dusun Krajan RT 03/RW 02, dekat jembatan timur"
            maxLength={255}
            required
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#ceddd6] text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />

          <p className="text-xs text-slate-500">
            Klik langsung pada peta di bawah atau gunakan tombol{" "}
            <strong>Ambil Lokasi GPS Saya</strong> agar pengaduan muncul pada{" "}
            <Link href="/peta" className="text-emerald-700 font-semibold underline">
              Peta Sebaran Pengaduan
            </Link>
            .
          </p>

          <LocationPickerMap
            latitude={latitude}
            longitude={longitude}
            onChange={(lat, lng) => {
              setLatitude(lat);
              setLongitude(lng);
            }}
          />

          {latitude !== null && longitude !== null ? (
            <div className="flex items-center justify-between gap-2 flex-wrap bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2 text-xs text-emerald-900">
              <span>
                Titik koordinat terpilih:{" "}
                <strong>
                  {latitude}, {longitude}
                </strong>
              </span>
              <button
                type="button"
                onClick={() => {
                  setLatitude(null);
                  setLongitude(null);
                }}
                className="text-rose-700 font-semibold hover:underline cursor-pointer"
              >
                Reset titik
              </button>
            </div>
          ) : (
            <p className="text-xs text-amber-700">
              Belum ada titik koordinat peta yang dipilih (opsional, namun
              sangat membantu pemetaan pemerintah).
            </p>
          )}
        </div>

        {/* Identitas Pelapor */}
        <div className="space-y-4 pt-2 border-t border-slate-100">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <label className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#047857]" />
              Identitas Pelapor
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer select-none bg-[#f2f8f5] border border-[#dbe7e1] px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-800">
              <input
                type="checkbox"
                checked={isAnonymous}
                onChange={(e) => setIsAnonymous(e.target.checked)}
                className="rounded accent-emerald-600 w-4 h-4"
              />
              Laporkan sebagai Anonim
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 block">
                Nama Lengkap {isAnonymous && "(Disembunyikan di publik)"}
              </label>
              <input
                type="text"
                value={reporterName}
                onChange={(e) => setReporterName(e.target.value)}
                disabled={isAnonymous}
                placeholder={isAnonymous ? "Tampil sebagai Anonim" : "Nama Anda"}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#ceddd6] text-sm text-slate-900 disabled:bg-slate-100 disabled:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 block">
                Nomor WhatsApp (Opsional — selalu dirahasiakan)
              </label>
              <input
                type="tel"
                value={reporterPhone}
                onChange={(e) => setReporterPhone(e.target.value)}
                placeholder="Contoh: 0812xxxxxxxx"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#ceddd6] text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>
        </div>

        {/* Submit Button */}
        <div className="pt-2 flex flex-col sm:flex-row items-center justify-end gap-3">
          <Link
            href="/"
            className="w-full sm:w-auto text-center px-5 py-3 rounded-xl border border-[#d6e4dd] text-slate-700 text-sm font-semibold hover:bg-slate-50"
          >
            Batal
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3 rounded-xl bg-[#009e66] hover:bg-[#008858] text-white text-sm font-bold shadow-sm disabled:opacity-60 cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Mengirim Laporan...
              </>
            ) : (
              <>
                <FilePlus2 className="w-4 h-4" />
                Kirim Pengaduan Sekarang
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
