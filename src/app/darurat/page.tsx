"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Ambulance,
  Building2,
  Clock,
  Flame,
  MessageCircle,
  Phone,
  PhoneCall,
  RefreshCw,
  Search,
  Shield,
  Zap,
} from "lucide-react";
import { EMERGENCY_CATEGORIES, buildWhatsappUrl } from "@/lib/constants";
import { getClientCache, setClientCache } from "@/lib/cache";
import { useToast } from "@/components/ToastProvider";

interface EmergencyContactItem {
  id: number;
  name: string;
  roleLabel: string;
  category: string;
  phoneDisplay: string;
  whatsappNumber: string;
  whatsappTemplate: string;
  operatingHours: string;
  description: string | null;
}

function getCategoryIcon(category: string) {
  switch (category) {
    case "Kesehatan":
      return { Icon: Ambulance, bg: "bg-rose-50", text: "text-rose-600" };
    case "Keamanan":
      return { Icon: Shield, bg: "bg-indigo-50", text: "text-indigo-600" };
    case "Listrik & Utilitas":
      return { Icon: Zap, bg: "bg-amber-50", text: "text-amber-600" };
    case "Kebencanaan":
      return { Icon: Flame, bg: "bg-orange-50", text: "text-orange-600" };
    default:
      return { Icon: Building2, bg: "bg-emerald-50", text: "text-emerald-700" };
  }
}

export default function KontakDaruratPage() {
  const { showToast } = useToast();
  const [contacts, setContacts] = useState<EmergencyContactItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("Semua");
  const [q, setQ] = useState("");
  const [appliedQ, setAppliedQ] = useState("");

  const loadContacts = useCallback(
    async (forceRefresh = false) => {
      const cacheKey = `emergency:${category}:${appliedQ}`;
      if (!forceRefresh) {
        const cached = getClientCache<EmergencyContactItem[]>(cacheKey);
        if (cached) {
          setContacts(cached);
          setLoading(false);
          return;
        }
      }

      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (category !== "Semua") params.set("category", category);
        if (appliedQ) params.set("q", appliedQ);
        const res = await fetch(`/api/emergency-contacts?${params.toString()}`);
        const json = await res.json();
        if (!res.ok || !json.ok) {
          showToast(json.message || "Gagal memuat kontak darurat.", "error");
          return;
        }
        const items = json.data.items as EmergencyContactItem[];
        setContacts(items);
        setClientCache(cacheKey, items);
      } catch {
        showToast("Terjadi gangguan koneksi.", "error");
      } finally {
        setLoading(false);
      }
    },
    [category, appliedQ, showToast]
  );

  useEffect(() => {
    loadContacts(false);
  }, [loadContacts]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setAppliedQ(q.trim());
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="bg-gradient-to-br from-[#034330] to-[#022e21] text-white rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/20 border border-rose-300/30 text-rose-100 text-xs font-bold">
            <PhoneCall className="w-3.5 h-3.5" />
            Terintegrasi Langsung ke WhatsApp
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Kontak Darurat Desa
          </h1>
          <p className="text-sm text-emerald-100/80 max-w-2xl">
            Hubungi layanan ambulans desa, Babinsa, Bhabinkamtibmas, PLN, Damkar,
            hingga kantor desa dengan satu ketukan ke WhatsApp atau panggilan
            telepon.
          </p>
        </div>
        <button
          type="button"
          onClick={() => loadContacts(true)}
          className="self-start md:self-center inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-sm font-semibold cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          Segarkan
        </button>
      </div>

      {/* Filter & Search */}
      <div className="bg-white rounded-2xl border border-[#dbe7e1] p-4 shadow-sm flex flex-col md:flex-row gap-3">
        <form onSubmit={handleSearch} className="flex-1 flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari ambulans, babinsa, PLN, damkar..."
              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[#ceddd6] text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold cursor-pointer"
          >
            Cari
          </button>
        </form>

        <div className="flex flex-wrap gap-1.5">
          {["Semua", ...EMERGENCY_CATEGORIES].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                category === cat
                  ? "bg-[#009e66] text-white"
                  : "bg-[#f2f7f5] text-slate-700 hover:bg-emerald-100/70"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Grid Kartu Kontak Darurat 2-3 Kolom */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-56 bg-white rounded-2xl border border-[#dbe7e1] animate-pulse"
            />
          ))}
        </div>
      ) : contacts.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-[#c7d9d1] p-12 text-center text-sm text-slate-600">
          Tidak ada kontak darurat yang cocok dengan pencarian Anda.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {contacts.map((c) => {
            const { Icon, bg, text } = getCategoryIcon(c.category);
            const telHref = `tel:${c.phoneDisplay.split("/")[0].replace(/[^0-9+]/g, "")}`;
            const waHref = buildWhatsappUrl(
              c.whatsappNumber,
              c.whatsappTemplate
            );

            return (
              <div
                key={c.id}
                className="bg-white rounded-2xl border border-[#dbe7e1] p-6 shadow-sm hover:shadow-md hover:border-emerald-300 transition-all flex flex-col justify-between gap-5"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`w-12 h-12 rounded-2xl ${bg} ${text} flex items-center justify-center shrink-0`}
                    >
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-[11px] font-bold">
                      {c.category}
                    </span>
                  </div>

                  <div>
                    <h2 className="text-lg font-extrabold text-slate-900">
                      {c.name}
                    </h2>
                    <p className="text-xs font-medium text-slate-500 mt-0.5">
                      {c.roleLabel}
                    </p>
                  </div>

                  {c.description && (
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {c.description}
                    </p>
                  )}

                  <div className="pt-2 space-y-1.5 text-xs text-slate-600">
                    <p className="flex items-center gap-1.5 font-semibold text-emerald-700">
                      <Clock className="w-3.5 h-3.5" />
                      {c.operatingHours}
                    </p>
                    <p className="text-base font-extrabold text-slate-900">
                      {c.phoneDisplay}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-[#009e66] hover:bg-[#008858] text-white text-xs sm:text-sm font-bold shadow-sm"
                  >
                    <MessageCircle className="w-4 h-4" />
                    WhatsApp
                  </a>
                  <a
                    href={telHref}
                    className="inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs sm:text-sm font-bold"
                  >
                    <Phone className="w-4 h-4" />
                    Telepon
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
