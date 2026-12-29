export interface CompressedImageResult {
  dataUrl: string;
  mime: string;
  sizeKB: number;
}

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

/**
 * Mengompresi gambar di browser menggunakan Canvas agar aman dikirim ke
 * Vercel Serverless dan disimpan di database Neon PostgreSQL.
 */
export async function compressImageFile(
  file: File,
  maxWidth = 1200,
  quality = 0.72
): Promise<CompressedImageResult> {
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error("Format foto harus JPG, PNG, atau WebP.");
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error("Ukuran foto maksimal 12 MB sebelum kompresi.");
  }

  const dataUrlOriginal = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Gagal membaca file foto."));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("File gambar tidak dapat diproses."));
    image.src = dataUrlOriginal;
  });

  let width = img.naturalWidth;
  let height = img.naturalHeight;
  if (width > maxWidth) {
    height = Math.round((height * maxWidth) / width);
    width = maxWidth;
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Browser tidak mendukung kompresi gambar.");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  let compressed = canvas.toDataURL("image/jpeg", quality);
  if (compressed.length > 1_200_000) {
    compressed = canvas.toDataURL("image/jpeg", 0.56);
  }
  if (compressed.length > 1_350_000) {
    const scale = 0.7;
    const c2 = document.createElement("canvas");
    c2.width = Math.max(400, Math.round(width * scale));
    c2.height = Math.max(300, Math.round(height * scale));
    const ctx2 = c2.getContext("2d");
    if (ctx2) {
      ctx2.fillStyle = "#ffffff";
      ctx2.fillRect(0, 0, c2.width, c2.height);
      ctx2.drawImage(img, 0, 0, c2.width, c2.height);
      compressed = c2.toDataURL("image/jpeg", 0.55);
    }
  }

  const approxBytes = Math.round((compressed.length * 3) / 4);
  return {
    dataUrl: compressed,
    mime: "image/jpeg",
    sizeKB: Math.max(1, Math.round(approxBytes / 1024)),
  };
}
