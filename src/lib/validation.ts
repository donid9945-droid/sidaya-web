import { z } from "zod";
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_STATUSES,
  EMERGENCY_CATEGORIES,
} from "./constants";

const MAX_PHOTO_DATA_LENGTH = 1_400_000; // ~1 MB base64 JPEG/WebP

export const createComplaintSchema = z.object({
  category: z.enum(COMPLAINT_CATEGORIES),
  title: z
    .string()
    .trim()
    .max(180, "Judul maksimal 180 karakter.")
    .optional()
    .default(""),
  description: z
    .string()
    .trim()
    .min(10, "Uraian pengaduan minimal 10 karakter.")
    .max(3000, "Uraian pengaduan maksimal 3000 karakter."),
  isAnonymous: z.boolean().default(false),
  reporterName: z.string().trim().max(120).optional().default(""),
  reporterPhone: z.string().trim().max(32).optional().default(""),
  locationText: z
    .string()
    .trim()
    .min(4, "Lokasi atau patokan wajib diisi (minimal 4 karakter).")
    .max(255, "Lokasi maksimal 255 karakter."),
  latitude: z
    .number()
    .min(-90, "Latitude tidak valid.")
    .max(90, "Latitude tidak valid.")
    .nullable()
    .optional(),
  longitude: z
    .number()
    .min(-180, "Longitude tidak valid.")
    .max(180, "Longitude tidak valid.")
    .nullable()
    .optional(),
  photoData: z
    .string()
    .max(MAX_PHOTO_DATA_LENGTH, "Ukuran foto terlalu besar setelah kompresi.")
    .refine(
      (val) =>
        val === "" ||
        val.startsWith("data:image/jpeg;base64,") ||
        val.startsWith("data:image/png;base64,") ||
        val.startsWith("data:image/webp;base64,"),
      "Format foto harus JPG, PNG, atau WebP."
    )
    .nullable()
    .optional(),
  photoMime: z.string().trim().max(32).nullable().optional(),
  isPublic: z.boolean().optional().default(true),
});

export const updateComplaintAdminSchema = z.object({
  status: z.enum(COMPLAINT_STATUSES),
  officialResponse: z
    .string()
    .trim()
    .max(2000, "Tanggapan maksimal 2000 karakter.")
    .optional()
    .default(""),
  isPublic: z.boolean().optional(),
});

export const emergencyContactSchema = z.object({
  name: z.string().trim().min(2, "Nama layanan wajib diisi.").max(120),
  roleLabel: z.string().trim().min(2, "Label unit/jabatan wajib diisi.").max(120),
  category: z.enum(EMERGENCY_CATEGORIES),
  phoneDisplay: z.string().trim().min(3, "Nomor telepon wajib diisi.").max(32),
  whatsappNumber: z
    .string()
    .trim()
    .min(8, "Nomor WhatsApp minimal 8 digit.")
    .max(32)
    .regex(/^[0-9+\-\s()]+$/, "Format nomor WhatsApp tidak valid."),
  whatsappTemplate: z
    .string()
    .trim()
    .min(5, "Template pesan WhatsApp minimal 5 karakter.")
    .max(600),
  operatingHours: z.string().trim().min(2, "Jam layanan wajib diisi.").max(80),
  description: z.string().trim().max(400).optional().default(""),
  priorityOrder: z.number().int().min(1).max(999).optional().default(10),
  isActive: z.boolean().optional().default(true),
});

export const loginSchema = z.object({
  username: z.string().trim().min(1, "Username wajib diisi.").max(64),
  password: z.string().min(1, "Kata sandi wajib diisi.").max(128),
});

export const ADMIN_ROLES = ["superadmin", "category_admin"] as const;

export const createAdminUserSchema = z
  .object({
    username: z
      .string()
      .trim()
      .min(3, "Username minimal 3 karakter.")
      .max(64, "Username maksimal 64 karakter.")
      .regex(
        /^[a-zA-Z0-9._-]+$/,
        "Username hanya boleh huruf, angka, titik, garis bawah, atau strip."
      ),
    displayName: z
      .string()
      .trim()
      .min(2, "Nama tampilan minimal 2 karakter.")
      .max(120, "Nama tampilan maksimal 120 karakter."),
    password: z
      .string()
      .min(6, "Kata sandi minimal 6 karakter.")
      .max(128, "Kata sandi maksimal 128 karakter."),
    role: z.enum(ADMIN_ROLES).default("category_admin"),
    assignedCategory: z.enum(COMPLAINT_CATEGORIES).nullable().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.role === "category_admin" && !data.assignedCategory) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["assignedCategory"],
        message: "Kategori laporan wajib dipilih untuk admin kategori.",
      });
    }
  });

export const updateAdminUserSchema = z
  .object({
    displayName: z
      .string()
      .trim()
      .min(2, "Nama tampilan minimal 2 karakter.")
      .max(120, "Nama tampilan maksimal 120 karakter."),
    password: z
      .string()
      .max(128, "Kata sandi maksimal 128 karakter.")
      .optional()
      .default("")
      .refine(
        (val) => val === "" || val.length >= 6,
        "Kata sandi baru minimal 6 karakter."
      ),
    role: z.enum(ADMIN_ROLES),
    assignedCategory: z.enum(COMPLAINT_CATEGORIES).nullable().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.role === "category_admin" && !data.assignedCategory) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["assignedCategory"],
        message: "Kategori laporan wajib dipilih untuk admin kategori.",
      });
    }
  });

export function normalizeWhatsappDigits(raw: string): string {
  const digits = raw.replace(/[^0-9]/g, "");
  if (digits.startsWith("0")) return `62${digits.slice(1)}`;
  if (digits.startsWith("8")) return `62${digits}`;
  return digits;
}
