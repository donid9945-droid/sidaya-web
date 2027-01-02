export const COMPLAINT_CATEGORIES = [
  "Infrastruktur Jalan",
  "Penerangan",
  "Air & Drainase",
  "Kebersihan",
  "Layanan Publik",
  "Keamanan",
  "Lainnya",
] as const;

export const COMPLAINT_STATUSES = [
  "Menunggu",
  "Diproses",
  "Selesai",
  "Ditolak",
] as const;

export const EMERGENCY_CATEGORIES = [
  "Kesehatan",
  "Keamanan",
  "Listrik & Utilitas",
  "Kebencanaan",
  "Pemerintahan",
] as const;

export type ComplaintStatus = (typeof COMPLAINT_STATUSES)[number];
export type ComplaintCategory = (typeof COMPLAINT_CATEGORIES)[number];
export type EmergencyCategory = (typeof EMERGENCY_CATEGORIES)[number];

export const STATUS_STYLES: Record<
  string,
  { bg: string; text: string; dot: string; border: string; marker: string }
> = {
  Menunggu: {
    bg: "bg-amber-50",
    text: "text-amber-700",
    dot: "bg-amber-500",
    border: "border-amber-200",
    marker: "#d97706",
  },
  Diproses: {
    bg: "bg-sky-50",
    text: "text-sky-700",
    dot: "bg-sky-500",
    border: "border-sky-200",
    marker: "#0284c7",
  },
  Selesai: {
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    dot: "bg-emerald-500",
    border: "border-emerald-200",
    marker: "#059669",
  },
  Ditolak: {
    bg: "bg-rose-50",
    text: "text-rose-700",
    dot: "bg-rose-500",
    border: "border-rose-200",
    marker: "#e11d48",
  },
};

export const DEFAULT_MAP_CENTER: [number, number] = [-6.9175, 107.6191];
export const DEFAULT_MAP_ZOOM = 14;

export function formatIndonesianDate(input: string | Date): string {
  const date = typeof input === "string" ? new Date(input) : input;
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

export function formatCategoryLabel(category: string): string {
  const trimmed = (category || "").trim();
  if (!trimmed) return "";
  if (/^aduan\b/i.test(trimmed)) return trimmed;
  return `Aduan ${trimmed}`;
}

export function buildWhatsappUrl(number: string, message: string): string {
  const digits = number.replace(/[^0-9]/g, "");
  const normalized = digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}
