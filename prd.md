# PRD: SIDAYA (Sistem Aduan dan Layanan Masyarakat)

> Dokumen Spesifikasi Produk & Master Context resmi sesuai standar **ZettBOT v5.1**.

================================================================================
ZONA ATAS: SPESIFIKASI KEBUTUHAN PRODUK (BLUEPRINT AWAL)
================================================================================

## 1. Nama Projek & Problem Statement
- **Nama Aplikasi:** **SIDAYA** (*Sistem Aduan dan Layanan Masyarakat*)
- **Target Domain:** `sidaya.vercel.app` *(verifikasi ketersediaan akhir dilakukan sebelum deploy Vercel)*
- **Masalah yang Diselesaikan:**
  Warga desa sering kesulitan menyampaikan keluhan fasilitas umum, aspirasi, atau mengakses nomor kontak darurat secara cepat dan transparan. Di sisi lain, pemerintah desa membutuhkan peta sebaran masalah warga dan alur tindak lanjut yang terstruktur, terdokumentasi, dan dapat dipantau secara terbuka oleh publik.
- **Solusi Digital:**
  Portal web pelayanan masyarakat responsif yang memungkinkan warga mengirim pengaduan lengkap dengan foto pendukung dan titik lokasi GPS (*share location*), melacak status melalui nomor tiket unik, melihat peta sebaran permasalahan wilayah, serta menghubungi layanan darurat desa langsung melalui WhatsApp.

## 2. Peran Pengguna
1. **Warga / Masyarakat Umum (Tanpa Login):**
   - Melihat beranda, ringkasan statistik, pengaduan transparansi publik, dan peta sebaran.
   - Mengirim pengaduan baru (mendukung opsi **Anonim**), upload foto pendukung, dan share location GPS/peta.
   - Melacak tindak lanjut laporan berdasarkan nomor tiket (`SID-YYYYMM-XXX`).
   - Menghubungi kontak darurat desa (Ambulans, Babinsa, PLN, dll.) langsung via WhatsApp atau telepon.
2. **Aparatur Desa / Admin (Dengan Login Aman):**
   - Masuk ke dashboard pengelolaan melalui tombol **Aparatur Desa** di navbar.
   - Memperbarui status pengaduan (`Menunggu` → `Diproses` → `Selesai` / `Ditolak`) dan menambahkan tanggapan resmi aparatur.
   - Menghapus laporan tidak valid / spam jika diperlukan.
   - Mengelola daftar Kontak Darurat Desa (tambah, edit, nonaktifkan/hapus nomor WhatsApp).

## 3. Arsitektur & Lingkungan Kerja
- **Mode Eksekusi:** Full Otomatis oleh Antigravity (mengikuti `Zettbos - Next.js + Neon Full-Stack.md`).
- **Struktur File:** **Modular** (Next.js App Router + komponen & utilitas terpisah per fitur).
- **Target Tampilan Perangkat:** **Responsif Keduanya (Mobile & Desktop)** — mobile-friendly first dengan menu drawer/hamburger di HP dan navigasi pill penuh di desktop.
- **Frontend & Backend:** Next.js (App Router, TypeScript, Tailwind CSS)
- **Database & ORM:** **Neon PostgreSQL (Region Singapore `aws-ap-southeast-1`)** dengan **Drizzle ORM** (`@neondatabase/serverless`)
- **Nama Database Neon:** `sidaya-db`
- **Peta Interaktif:** **Leaflet + OpenStreetMap** (100% gratis, tanpa API key / kartu kredit)
- **Penyimpanan Foto Pendukung:** Kompresi otomatis di browser (Canvas max width 1200px, JPEG quality 0.72) menjadi string Base64 Data URL tervalidasi lalu disimpan di kolom `photo_data` PostgreSQL (aman untuk Vercel Serverless tanpa bergantung pada penyimpanan file lokal sementara).
- **Keamanan Admin:** Kata sandi admin di-hash (`scrypt` + salt), disimpan di tabel `admins` (atau env `ADMIN_PASSWORD`), sesi menggunakan cookie `httpOnly`, `SameSite=Lax`, bertanda tangan HMAC-SHA256 (`SESSION_SECRET`).

## 4. Alur Kerja Aplikasi (User Flow)
1. **Beranda (`/`):** Warga membuka halaman utama bertema *deep emerald* sesuai gambar referensi → melihat ringkasan metrik 3 kolom → dapat langsung mencari nomor tiket di bar pencarian hero, menekan **Kirim Pengaduan**, atau menjelajahi akses cepat layanan.
2. **Pengiriman Pengaduan (`/pengaduan`):** Warga mengisi kategori, judul, deskripsi, nama (opsional jika mencentang **Anonim**), nomor WhatsApp (opsional), lokasi teks, mengunggah foto (kamera/galeri, terkompresi otomatis), mengambil koordinat GPS (*Share Location*) atau klik titik di peta → backend membuat nomor tiket `SID-YYYYMM-XXX` secara atomik → warga langsung menerima kartu bukti nomor tiket yang dapat disalin dan dilacak.
3. **Pelacakan & Transparansi (`/transparansi` & `/lacak/[ticketCode]`):** Warga memfilter daftar pengaduan publik berdasarkan status, kategori, atau kata kunci (filter & pagination murni di backend) → membuka detail laporan untuk melihat foto, peta lokasi mini, tanggapan aparatur, dan riwayat progres status (*timeline*).
4. **Peta Sebaran (`/peta`):** Pemerintah desa dan warga melihat seluruh titik pengaduan berkoordinat di peta wilayah dengan pin berwarna per status (`Menunggu` kuning/amber, `Diproses` biru, `Selesai` hijau emerald) serta filter kategori/status murni di backend.
5. **Kontak Darurat (`/darurat`):** Warga memilih layanan (Ambulans, Babinsa, Bhabinkamtibmas, PLN, Damkar, Kantor Desa) → klik **Chat WhatsApp** (membuka `wa.me/62...` dengan template pesan otomatis) atau **Telepon Langsung**.
6. **Pengelolaan Aparatur (`/admin`):** Admin login → memantau statistik & daftar laporan (search/filter/pagination backend) → mengubah status & mengisi catatan tanggapan resmi (otomatis tercatat di riwayat timeline laporan) → mengelola kontak darurat desa.

## 5. Desain Basis Data (Neon PostgreSQL — `aws-ap-southeast-1`)

### Tabel `complaints` (Pengaduan Masyarakat)
| Kolom | Tipe Data | Keterangan |
| :--- | :--- | :--- |
| `id` | `serial` PK | ID internal |
| `ticket_code` | `varchar(32)` UNIQUE NOT NULL | Nomor tiket unik sekuensial (`SID-YYYYMM-XXX`) |
| `category` | `varchar(64)` NOT NULL | Kategori (`Infrastruktur Jalan`, `Penerangan`, `Kebersihan`, `Air & Drainase`, `Layanan Publik`, `Keamanan`, `Lainnya`) |
| `title` | `varchar(180)` NOT NULL | Judul ringkas laporan |
| `description` | `text` NOT NULL | Uraian lengkap keluhan/aspirasi |
| `reporter_name` | `varchar(120)` NOT NULL | Nama pelapor (tersimpan `"Anonim"` jika dipilih anonim) |
| `reporter_phone` | `varchar(32)` | Nomor WhatsApp pelapor (opsional, disembunyikan di halaman publik) |
| `is_anonymous` | `boolean` DEFAULT `false` | Penanda laporan anonim |
| `location_text` | `varchar(255)` NOT NULL | Alamat / nama dusun / patokan lokasi |
| `latitude` | `doublePrecision` | Koordinat lintang (opsional/disarankan) |
| `longitude` | `doublePrecision` | Koordinat bujur (opsional/disarankan) |
| `photo_data` | `text` | Foto pendukung terkompresi (JPEG/WebP Data URL) |
| `photo_mime` | `varchar(32)` | Tipe MIME foto (`image/jpeg`, dll.) |
| `status` | `varchar(32)` NOT NULL DEFAULT `'Menunggu'` | `Menunggu`, `Diproses`, `Selesai`, `Ditolak` |
| `official_response` | `text` | Tanggapan resmi aparatur desa |
| `is_public` | `boolean` DEFAULT `true` | Tampil pada halaman transparansi & peta publik |
| `created_at` | `timestamp` DEFAULT `now()` | Waktu laporan masuk |
| `updated_at` | `timestamp` DEFAULT `now()` | Waktu pembaruan terakhir |

### Tabel `complaint_logs` (Riwayat Tindak Lanjut)
| Kolom | Tipe Data | Keterangan |
| :--- | :--- | :--- |
| `id` | `serial` PK | ID log |
| `complaint_id` | `integer` FK → `complaints.id` (ON DELETE CASCADE) | Relasi laporan |
| `status` | `varchar(32)` NOT NULL | Status baru |
| `note` | `text` NOT NULL | Catatan perkembangan |
| `actor` | `varchar(100)` NOT NULL | Pelaku (`Sistem SIDAYA` / `Aparatur Desa`) |
| `created_at` | `timestamp` DEFAULT `now()` | Waktu log dicatat |

### Tabel `emergency_contacts` (Kontak Darurat Desa)
| Kolom | Tipe Data | Keterangan |
| :--- | :--- | :--- |
| `id` | `serial` PK | ID kontak |
| `name` | `varchar(120)` NOT NULL | Nama layanan/petugas (mis. `Ambulans Desa`, `Babinsa`) |
| `role_label` | `varchar(120)` NOT NULL | Jabatan/unit (mis. `Layanan Medis 24 Jam`) |
| `category` | `varchar(64)` NOT NULL | `Kesehatan`, `Keamanan`, `Listrik & Utilitas`, `Pemerintahan`, `Kebencanaan` |
| `phone_display` | `varchar(32)` NOT NULL | Nomor tampilan rapi (`0812-3456-7890`) |
| `whatsapp_number` | `varchar(32)` NOT NULL | Nomor internasional tanpa `+` (`6281234567890`) |
| `whatsapp_template` | `text` NOT NULL | Template pesan awal WhatsApp |
| `operating_hours` | `varchar(80)` NOT NULL | Jam layanan (`24 Jam`, `08.00 - 16.00 WIB`) |
| `description` | `text` | Deskripsi singkat cakupan layanan |
| `priority_order` | `integer` NOT NULL DEFAULT `10` | Urutan tampilan |
| `is_active` | `boolean` NOT NULL DEFAULT `true` | Status aktif |
| `created_at` | `timestamp` DEFAULT `now()` | Waktu dibuat |

### Tabel `admins` (Akun Aparatur Desa)
| Kolom | Tipe Data | Keterangan |
| :--- | :--- | :--- |
| `id` | `serial` PK | ID admin |
| `username` | `varchar(64)` UNIQUE NOT NULL | Username login |
| `display_name` | `varchar(120)` NOT NULL | Nama tampilan aparatur |
| `password_hash` | `text` NOT NULL | Hash `scrypt` (`salt:hash`) |
| `created_at` | `timestamp` DEFAULT `now()` | Waktu dibuat |

## 6. Aturan Validasi & Logika Khusus
- **Penomoran Tiket Sekuensial Anti-Tabrakan (`SID-YYYYMM-XXX`):**
  Dihitung di backend dengan mengambil nomor urut maksimum (`MAX + 1`) untuk prefiks bulan berjalan (`SID-202612-`), di dalam transaksi/retry guard `UNIQUE` constraint sehingga aman saat banyak warga melapor bersamaan.
- **Privasi Data Pelapor:**
  Nomor telepon/WhatsApp pelapor **tidak pernah dikirim** ke API publik (`GET /api/complaints`, `GET /api/complaints/map`, `GET /api/complaints/[ticket]`). Hanya tersedia di endpoint terproteksi admin (`/api/admin/complaints`).
- **Validasi Foto Pendukung:**
  Hanya menerima `image/jpeg`, `image/png`, `image/webp`; otomatis dikompresi di klien agar ukuran payload tetap ringan (maks ~900 KB setelah base64).
- **Validasi Share Location:**
  Koordinat divalidasi dalam rentang valid (`-90 <= lat <= 90`, `-180 <= lng <= 180`). Bila GPS ditolak browser, warga tetap dapat memilih titik secara manual langsung di peta Leaflet.
- **Search, Filter & Pagination Murni di Backend:**
  Seluruh API daftar laporan dan kontak menggunakan query parameter (`q`, `category`, `status`, `page`, `limit`) yang dieksekusi langsung via SQL `ILIKE`, `eq`, `LIMIT`, dan `OFFSET`.
- **In-Memory Client Caching:**
  Navigasi/tab yang sudah diambil di klien menyimpan cache lokal sementara dengan tombol refresh manual & invalidasi otomatis setelah mutasi data.
- **Keamanan & Sanitasi Input:**
  Validasi payload dengan `zod`, seluruh query menggunakan parameterized query Drizzle ORM, escape HTML otomatis oleh React, tanpa nested template literals di scriptlet DOM, dan seluruh kredensial disimpan di environment variables.
- **Konfirmasi & Notifikasi Kustom:**
  Tidak menggunakan `alert()` atau `confirm()` bawaan browser; gunakan toast dan modal dialog kustom.

## 7. Rencana Antarmuka (Sesuai Desain Gambar Referensi)
- **Palet Warna:**
  - Navbar & Permukaan Cerah: `#F4F8F6` / `#FFFFFF` dengan border `#E2ECE7`
  - Hero Deep Emerald: `#033B2A` → `#054D37` dengan tekstur *dot-grid* putih transparan halus
  - Aksen Utama (Bright Mint Emerald): `#00D084` / `#10B981` (tombol utama & highlight teks `"Maju & Terbuka"`)
  - Emerald Teks & Ikon: `#047857` / `#059669`
  - Teks Gelap: `#0F172A` / `#1E293B`
- **Tipografi:** `Plus Jakarta Sans` (bersih, tegas, modern, human-crafted).
- **Ikonografi:** 100% ikon vektor SVG minimalis (`lucide-react`), tanpa dominasi emoji.
- **Halaman Utama:**
  1. `/` — **Beranda**: Header navbar sesuai referensi (`SIDAYA • RESMI`, menu pill `Beranda`, `Peta Sebaran`, `Transparansi`, `Kontak Darurat`, tombol `+ Kirim Pengaduan` & `Aparatur Desa`), Hero deep emerald dengan pencarian nomor tiket, grid metrik 3 kolom, akses cepat 4 layanan, pengaduan terbaru, dan pratinjau kontak darurat.
  2. `/pengaduan` — **Form Pengaduan Masyarakat** (+ upload foto + share location GPS & peta).
  3. `/peta` — **Peta Sebaran Pengaduan** (Leaflet interaktif + filter + ringkasan sidebar).
  4. `/transparansi` — **Transparansi & Daftar Pengaduan Publik** (search/filter/pagination backend).
  5. `/lacak/[ticketCode]` — **Detail & Pelacakan Nomor Tiket** (timeline tindak lanjut, foto, lokasi peta).
  6. `/darurat` — **Kontak Darurat Desa** (kartu grid 2-3 kolom terintegrasi WhatsApp & telepon).
  7. `/admin` — **Panel Aparatur Desa** (login + kelola status laporan + kelola kontak darurat).

## 8. Kriteria Pengujian (Checklist Verifikasi)
- [ ] Navbar dan Hero Section beranda tampil rapi di HP & Desktop mengikuti referensi gambar.
- [ ] Form pengaduan dapat mengirim laporan lengkap dengan foto pendukung & titik lokasi GPS/peta.
- [ ] Nomor tiket otomatis terbentuk sekuensial (`SID-YYYYMM-XXX`) dan dapat langsung dilacak dari hero search bar.
- [ ] Peta sebaran menampilkan marker sesuai koordinat & warna status, serta filter berfungsi dari backend.
- [ ] Kontak darurat membuka WhatsApp (`wa.me/62...`) dengan pesan otomatis yang sudah terisi.
- [ ] Admin dapat login di `/admin`, mengubah status tiket + memberi tanggapan, dan menambah/mengedit kontak darurat.
- [ ] Data tetap tersimpan permanen di Neon PostgreSQL Singapore setelah refresh / deploy ulang.
- [ ] `npm run build` lulus tanpa error TypeScript maupun ESLint.

================================================================================
ZONA BAWAH: MASTER CONTEXT & LOGIKA SISTEM TERKINI (LIVING CONTEXT)
================================================================================

- **Status Arsitektur Aktif:** Kode aplikasi Next.js 15.5.31 (App Router, TypeScript, Tailwind CSS v4) + Drizzle ORM + Leaflet OpenStreetMap + Neon PostgreSQL (`aws-ap-southeast-1`) sudah selesai dibangun dan **lulus `npx tsc --noEmit` & `npm run build` tanpa error**.
- **Rute Aktif:**
  - Publik: `/` (Beranda sesuai referensi HaloDesa), `/pengaduan` (form + upload foto + GPS/peta), `/peta` (peta sebaran Leaflet), `/transparansi` (daftar & filter backend), `/lacak/[ticketCode]` (detail & timeline), `/darurat` (kontak darurat WhatsApp & telepon).
  - Admin: `/admin` (login aman `scrypt` + HMAC cookie `httpOnly`, kelola status/tanggapan laporan & kelola kontak darurat).
  - API: `/api/stats`, `/api/complaints`, `/api/complaints/next-ticket`, `/api/complaints/map`, `/api/complaints/[ticketCode]`, `/api/complaints/photo/[id]`, `/api/emergency-contacts`, `/api/auth/{login,logout,me}`, `/api/admin/complaints`, `/api/admin/complaints/[id]`, `/api/admin/emergency-contacts`, `/api/admin/emergency-contacts/[id]`, `/api/admin/users`, `/api/admin/users/[id]`.
- **Skema Database Terkini:** `complaints`, `complaint_logs`, `emergency_contacts`, `admins` (dengan kolom tambahan `role` default `'superadmin'` dan `assigned_category`) di `src/db/schema.ts` — **sudah aktif di Neon PostgreSQL Singapore (`aws-ap-southeast-1`, project `sidaya-db` / ID `muddy-dawn-53694368`)**. Akun `admin` lama berstatus `superadmin`.
- **Repository GitHub:** `https://github.com/donid9945-droid/sidaya-web` (**Public**, 50 berkas sudah ter-push).
- **URL Produksi Live Vercel:** **`https://sidaya-web.vercel.app`** (bersih tanpa kode acak, Deployment ID `dpl_EP8iD5cJ9QpD7bkP9TzSxKj4Syzu`, `READY`, env vars `DATABASE_URL`, `SESSION_SECRET`, `ADMIN_DEFAULT_USERNAME`, `ADMIN_DEFAULT_PASSWORD` sudah aktif di `production` & `preview`).
- **Catatan Akses Publik & Auto-Deploy GitHub:**
  - Bila Vercel mengaktifkan *Deployment Protection*, nonaktifkan di Vercel Dashboard → *Settings → Deployment Protection* agar warga umum dapat membuka tanpa login Vercel.
  - Untuk auto-redeploy setiap `git push`, install Vercel GitHub App di `https://github.com/apps/vercel` lalu hubungkan repo `donid9945-droid/sidaya-web`.
- **Logika Bisnis Aktif:**
  - Format tiket otomatis: `SID-YYYYMM-XXX` (`MAX + 1` per periode bulan berjalan, retry guard `UNIQUE` constraint).
  - Foto pendukung: kompresi client-side JPEG (`Canvas`, max width 1200px) disimpan sebagai Data URL di `complaints.photo_data`.
  - Nomor telepon pelapor disembunyikan dari seluruh endpoint publik dan hanya tersedia di `/api/admin/complaints`.
  - `src/db/index.ts` menggunakan lazy `Proxy` agar `npm run build` aman sebelum `DATABASE_URL` diisi.
  - Beranda (`/`) bagian **Pengaduan & Tindak Lanjut Terbaru** menampilkan maksimal **3 kartu terbaru** dalam grid 1 baris `md:grid-cols-3`, dengan link **Lihat Semua →** tampil baik di layar HP maupun tablet/desktop.
  - Hero Section Beranda (`src/components/HeroSection.tsx`): split 2 kolom di desktop (`lg:col-span-7` kiri berisi badge, judul **`Suara Warga Membangun Desa`**, deskripsi, tombol **`Buat Aduan`** → `/pengaduan` & **`Lacak Aduan`** → `/transparansi`; `lg:col-span-5` kanan berisi 4 kartu statistik grid 2×2: **Total Aduan**, **Menunggu** / `Belum ditindaklanjuti`, **Diproses**, **Selesai**). Di HP tampil vertikal (konten Hero di atas, 4 kartu statistik di bawah). Tanpa kolom input nomor tiket.
  - Performa Navigasi: server Vercel dikunci ke region Singapore (`vercel.json` → `sin1`), `next.config.ts` mengaktifkan `experimental.staleTimes` (`dynamic: 30, static: 180`), `HomePage` memakai 1 query agregasi + `Promise.all` + `unstable_cache` (tag `home-data`, di-invalidate otomatis oleh seluruh mutasi pengaduan & kontak darurat), foto publik pada Beranda/Transparansi/Peta disajikan lewat endpoint binary ter-cache `GET /api/complaints/photo/[id]` (tetap menjaga privasi `isPublic`), plus `src/app/loading.tsx` dan highlight aktif instan di `Navbar.tsx`.
  - Tampilan Transparansi & Kartu Pengaduan Publik: banner judul `/transparansi` berlatar hijau gelap (`from-[#034330] to-[#022e21]`) tanpa tombol **Segarkan** / **Kirim Pengaduan** (tetap ada di Navbar); label nomor tiket `SID-...` disembunyikan dari seluruh kartu pengaduan publik (Beranda, Transparansi, sidebar Peta, dan popup marker Peta) sambil menjaga data tiket, tautan `/lacak/[ticketCode]`, fitur pencarian, halaman detail, dan panel `/admin` tetap utuh.
  - Halaman Peta Sebaran (`/peta`): banner judul hijau gelap tanpa tombol **Segarkan** / **Lapor Titik Baru** (tetap ada di Navbar), placeholder pencarian `Cari judul, keluhan, atau lokasi...` dengan pencarian backend termasuk kolom `description`, serta peta **Leaflet + OpenStreetMap** (stabil, ringan, tanpa label nomor tiket `SID-...` di kartu/popup, foto dimuat lazy via `/api/complaints/photo/[id]`).
- **Log Pembaruan Resmi:**
  - *30 Des 2026 — Rilis awal penuh SIDAYA ke GitHub (`donid9945-droid/sidaya-web`), Neon PostgreSQL Singapore (`sidaya-db`), dan Vercel (`https://sidaya-web.vercel.app`).*
  - *31 Des 2026 (Revisi #1 & #2) — Beranda (`src/app/page.tsx`): batasi Pengaduan & Tindak Lanjut Terbaru menjadi 3 kartu terbaru 1 baris (`grid-cols-1 md:grid-cols-3`) dan tampilkan link **Lihat Semua →** di layar HP juga (`flex-col sm:flex-row`, `inline-flex self-start sm:self-auto`).*
  - *31 Des 2026 (Hero Section) — Sederhanakan `src/components/HeroSection.tsx` & `src/app/page.tsx`: judul menjadi **Suara Warga Membangun Desa**, tombol utama **Buat Aduan**, tombol sekunder **Lacak Aduan** langsung ke `/transparansi`, hapus form input nomor tiket & tombol **Lacak** kecil, serta bersihkan `useState`/`useRouter`/`sampleTicket` (Server Component).*
  - *31 Des 2026 (Split Hero & Kartu Menunggu) — `src/components/HeroSection.tsx` & `src/app/page.tsx`: tambah query & kartu **Menunggu** (`Belum ditindaklanjuti`, aksen amber, ikon `Hourglass`) setelah **Total Aduan**, susun desktop menjadi 2 kolom (konten kiri + 4 kartu grid 2×2 kanan) dan HP menjadi vertikal (konten atas + statistik bawah), tanpa kolom input tiket.*
  - *31 Des 2026 (Optimasi Navigasi Header) — Tambah `vercel.json` (`regions: ["sin1"]`), `experimental.staleTimes`, `src/app/loading.tsx`, dan endpoint foto binary ter-cache `/api/complaints/photo/[id]`; optimalkan query `src/app/page.tsx` jadi agregasi paralel + `unstable_cache` (`revalidateTag("home-data")` pada mutasi); hapus pengiriman Base64 inline dari list/map API; tambah `prefetch={true}` + highlight aktif instan di `Navbar.tsx`.*
  - *1 Jan 2027 (Header Transparansi & Sembunyikan Nomor Tiket Kartu) — `src/app/transparansi/page.tsx`: ubah banner judul jadi hijau gelap seperti `/darurat` & hapus tombol **Segarkan** + **Kirim Pengaduan** (tetap ada di Navbar); sembunyikan badge `SID-...` dari kartu pengaduan di `transparansi/page.tsx`, `page.tsx`, `peta/page.tsx`, dan `ComplaintsMapClient.tsx` tanpa menghapus data tiket maupun fitur pencarian.*
  - *1 Jan 2027 (Placeholder Pencarian Transparansi) — `src/app/transparansi/page.tsx`: ubah placeholder kolom pencarian menjadi `Cari judul, keluhan, atau lokasi...` tanpa mengubah logika pencarian backend.*
  - *1 Jan 2027 (Subjudul Banner Transparansi) — `src/app/transparansi/page.tsx`: ubah subjudul banner menjadi `Cari aduan atau pantau seluruh tindak lanjut pengaduan warga secara terbuka.`*
  - *1 Jan 2027 (Peta Sebaran — Header Hijau, Pencarian Keluhan & Kembali ke Leaflet OSM) — `src/app/peta/page.tsx`: banner hijau gelap seperti `/darurat`, hapus tombol **Segarkan** & **Lapor Titik Baru**, placeholder `Cari judul, keluhan, atau lokasi...`; `src/app/api/complaints/map/route.ts`: tambah filter `ilike(complaints.description, pattern)`; `src/components/ComplaintsMapClient.tsx` dikembalikan ke **Leaflet + OpenStreetMap** (paket `maplibre-gl` dihapus karena bug Web Worker v6 di Next.js 15).*
  - *1 Jan 2027 (Pemisah Kartu Daftar Titik Laporan) — `src/app/peta/page.tsx`: perjelas garis header (`border-[#cfe0d8]`) dan ubah item sidebar jadi kartu terpisah (`p-3 space-y-3 bg-[#f4f8f6]/70`, border `#c8dad1`, `rounded-xl`) tanpa mengubah data maupun fungsi tombol **Detail →**.*
  - *1 Jan 2027 (Susunan Kartu Daftar Titik Laporan) — `src/app/peta/page.tsx`: **judul** & **lokasi** lebar penuh di atas; baris bawah berisi **tanggal & jam** (kiri), **status badge** (tepat di kiri Detail), dan tombol **Detail →** (paling kanan) tanpa mengubah data/fungsi.*
  - *1 Jan 2027 (Hapus Badge RESMI Header & Teks Hero) — `src/components/Navbar.tsx`: hapus badge `• RESMI` di samping `SIDAYA` (berlaku di seluruh halaman); `src/components/HeroSection.tsx`: ubah badge hero menjadi `Portal Pengaduan & Layanan Masyarakat`.*
  - *2 Jan 2027 (Kartu Pengaduan Terbaru Beranda) — `src/app/page.tsx`: susun ulang isi kartu jadi **Foto** → **Kategori** (judul tebal `<h3>`, judul pengaduan dihapus & kategori tidak duplikat) → **Lokasi** → baris bawah **Tanggal** (kiri) & **StatusBadge** (pojok kanan bawah), jarak seragam `p-4 sm:p-5 gap-3 mt-auto pt-3 space-y-2` tanpa mengubah data maupun alur pengaduan.*
  - *2 Jan 2027 (Kartu Pengaduan Transparansi) — `src/app/transparansi/page.tsx`: hanya ubah kartu halaman Transparansi jadi **Foto** → **Kategori** (judul tebal `<h2>`, judul aduan diganti & kategori tidak duplikat) → **Ringkasan** (maks 2 baris `min-h-[2.45rem]`) → **Lokasi** → baris bawah **Nama pelapor + Tanggal** (kiri) & **StatusBadge** (pojok kanan bawah, sejajar semua kartu), tinggi seragam `h-full flex flex-col`, tanpa mengubah data maupun halaman lain.*
  - *2 Jan 2027 (Awalan "Aduan" Label Kategori) — `src/lib/constants.ts`: tambah helper `formatCategoryLabel(category)` (anti-duplikat `/^aduan\b/i`); diterapkan hanya pada label tampilan di `pengaduan/page.tsx`, `page.tsx`, `transparansi/page.tsx`, `peta/page.tsx`, `ComplaintsMapClient.tsx`, `lacak/[ticketCode]/page.tsx`, dan `admin/page.tsx` (tabel pengaduan) tanpa mengubah nilai DB, judul pengaduan, atau filter.*
  - *2 Jan 2027 (Judul Kartu Daftar Titik Laporan) — `src/app/peta/page.tsx`: ganti teks tebal `<h3>` di tiap kartu sidebar dari `{p.title}` menjadi `{formatCategoryLabel(p.category)}` tanpa mengubah data, lokasi, tanggal, status, tombol **Detail →**, pencarian, filter, peta, atau halaman lain.*
  - *2 Jan 2027 (Pin Lokasi Aktif Peta Sebaran) — `src/components/ComplaintsMapClient.tsx`: titik terpilih berubah dari `L.circleMarker` bulat menjadi ikon pin teardrop SVG (`L.divIcon`, warna ikut `STATUS_STYLES`, `zIndexOffset: 1000` di `markerPane` paling depan saat bertumpuk); saat kartu/titik lain diklik, penanda sebelumnya otomatis kembali bulat dan pin berpindah dengan `flyTo` + `openPopup` tanpa flicker/race condition.*
  - *2 Jan 2027 (Hapus Tombol Segarkan Kontak Darurat) — `src/app/darurat/page.tsx`: hapus tombol **Segarkan** & import `RefreshCw` di banner hijau gelap (`space-y-2`, selaras dengan `/transparansi` & `/peta`) tanpa mengubah data, filter, pencarian, tombol WhatsApp/Telepon, atau halaman lain.*
  - *2 Jan 2027 (Form Pengaduan & Footer) — `src/app/pengaduan/page.tsx`: hapus kotak **Perkiraan Nomor Tiket** (plus state/fetch `/api/complaints/next-ticket`) dan kolom **Judul Pengaduan** (kategori jadi lebar penuh); `src/lib/validation.ts` & `src/app/api/complaints/route.ts`: buat `title` opsional dengan fallback `formatCategoryLabel(input.category)` agar skema DB (`NOT NULL`) dan generator nomor tiket asli `SID-YYYYMM-XXX` tetap aman; `src/components/Footer.tsx`: ubah `Transparansi & Lacak Tiket` menjadi `Transparansi & Lacak Aduan`.*
  - *2 Jan 2027 (Halaman Konfirmasi Pengaduan) — `src/app/pengaduan/page.tsx`: pertahankan judul **Pengaduan Berhasil Dikirim!**, ubah teks menjadi `Aduan sudah diterima. Pantau perkembangannya lewat tombol Lacak Status Laporan.`, sembunyikan kotak kode `SID-...` & tombol **Salin Kode** dari tampilan (kode tetap tersimpan & dipakai tombol **Lacak Status Laporan**), tombol **Kirim Laporan Lain** tidak diubah.*
  - *2 Jan 2027 (Badge Banner Kirim Pengaduan) — `src/app/pengaduan/page.tsx`: ubah teks badge banner dari `Formulir Resmi SIDAYA` menjadi `Layanan Warga SIDAYA`.*
  - *2 Jan 2027 (Sistem Admin per Kategori Laporan) — Tambah peran `superadmin` & `category_admin` pada `admins` (`role`, `assigned_category`, migrasi non-destruktif ke Neon Singapore). `getAdminSession()` kini memvalidasi baris `admins` aktif secara langsung. `GET /api/admin/complaints` mengunci daftar & 4 kartu statistik (`total`, `menunggu`, `diproses`, `selesai`) ke `assignedCategory` untuk `category_admin`; `PATCH`/`DELETE /api/admin/complaints/[id]` dan foto privat `GET /api/complaints/photo/[id]` menolak `403` lintas kategori. Tambah endpoint `GET`/`POST /api/admin/users` & `PATCH`/`DELETE /api/admin/users/[id]` khusus `superadmin`. Di `/admin`, tampilkan badge peran/kategori, filter kategori khusus `superadmin`, tab **Kontak Darurat** tetap terbuka untuk keduanya, dan tab **Kelola Admin** khusus `superadmin` (modal tambah/edit/reset password/hapus kustom).*
  - *2 Jan 2027 (Label Peran, Kolom Waktu & Pemisah `/admin`) — `src/app/admin/page.tsx`: ubah badge header menjadi `Superadmin|Semua kategori` / `Admin|[Nama Kategori]` (contoh `Admin|Aduan Keamanan`), ganti judul kolom `TIKET & WAKTU` menjadi `WAKTU` (hanya menampilkan tanggal & jam; sembunyikan kode `SID-...` dan ikon `ExternalLink` dari kolom itu tanpa menghapus data maupun fitur pelacakan), dan ganti pemisah kolom `JUDUL & LOKASI` dari `•` menjadi `|`.*
  - *2 Jan 2027 (Hapus Tombol Refresh Filter `/admin`) — `src/app/admin/page.tsx`: hapus tombol ikon `RefreshCw` (`Segarkan data pengaduan`) di sebelah kanan dropdown **Semua Status** pada tab **Kelola Pengaduan** (berlaku untuk `superadmin` dan semua `category_admin`).*
