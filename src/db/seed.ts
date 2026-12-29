import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { count, eq } from "drizzle-orm";
import { db } from "./index";
import { admins, complaintLogs, complaints, emergencyContacts } from "./schema";
import { hashPassword } from "../lib/auth";

async function seed() {
  console.log("Seeding database SIDAYA...");

  // 1. Seed Admin default (idempoten)
  const adminUsername = (process.env.ADMIN_DEFAULT_USERNAME || "admin").trim();
  const adminPassword = process.env.ADMIN_DEFAULT_PASSWORD || "SidayaDesa2026!";

  const existingAdmin = await db
    .select({ id: admins.id })
    .from(admins)
    .where(eq(admins.username, adminUsername))
    .limit(1);

  if (existingAdmin.length === 0) {
    await db.insert(admins).values({
      username: adminUsername,
      displayName: "Aparatur Desa SIDAYA",
      passwordHash: hashPassword(adminPassword),
    });
    console.log(`Admin default '${adminUsername}' dibuat.`);
  } else {
    console.log(`Admin '${adminUsername}' sudah ada, dilewati.`);
  }

  // 2. Seed Kontak Darurat Desa (hanya jika tabel kosong)
  const [{ value: contactCount }] = await db
    .select({ value: count() })
    .from(emergencyContacts);

  if (contactCount === 0) {
    await db.insert(emergencyContacts).values([
      {
        name: "Ambulans Siaga Desa",
        roleLabel: "Layanan Medis & Evakuasi 24 Jam",
        category: "Kesehatan",
        phoneDisplay: "0812-3000-0118",
        whatsappNumber: "6281230000118",
        whatsappTemplate:
          "Halo Ambulans Siaga Desa, saya membutuhkan bantuan medis darurat di lokasi berikut:",
        operatingHours: "24 Jam Nonstop",
        description:
          "Penjemputan darurat pasien, rujukan ke Puskesmas/RSUD, dan pertolongan pertama.",
        priorityOrder: 1,
        isActive: true,
      },
      {
        name: "Babinsa Wilayah Desa",
        roleLabel: "Bintara Pembina Desa (TNI AD)",
        category: "Keamanan",
        phoneDisplay: "0813-4000-0210",
        whatsappNumber: "6281340000210",
        whatsappTemplate:
          "Selamat pagi/siang/malam Pak Babinsa, saya ingin melaporkan kondisi keamanan di wilayah desa:",
        operatingHours: "24 Jam Siaga",
        description:
          "Koordinasi keamanan lingkungan, ketertiban warga, dan tanggap bencana.",
        priorityOrder: 2,
        isActive: true,
      },
      {
        name: "Bhabinkamtibmas",
        roleLabel: "Polri Pembina Masyarakat",
        category: "Keamanan",
        phoneDisplay: "0811-5000-0110",
        whatsappNumber: "6281150000110",
        whatsappTemplate:
          "Halo Pak Bhabinkamtibmas, mohon bantuan tindak lanjut terkait situasi berikut:",
        operatingHours: "24 Jam Siaga",
        description:
          "Penanganan gangguan kamtibmas, mediasi warga, dan laporan kehilangan.",
        priorityOrder: 3,
        isActive: true,
      },
      {
        name: "Layanan Gangguan PLN",
        roleLabel: "Pengaduan Listrik & PJU",
        category: "Listrik & Utilitas",
        phoneDisplay: "123 / 0812-1231-2300",
        whatsappNumber: "6281212312300",
        whatsappTemplate:
          "Halo Petugas PLN, saya ingin melaporkan gangguan listrik/tiang/kabel di wilayah:",
        operatingHours: "24 Jam",
        description:
          "Pemadaman mendadak, kabel putus, trafo bermasalah, dan gangguan jaringan.",
        priorityOrder: 4,
        isActive: true,
      },
      {
        name: "Pos Pemadam Kebakaran",
        roleLabel: "Damkar & Penyelamatan Terdekat",
        category: "Kebencanaan",
        phoneDisplay: "0812-6000-0113",
        whatsappNumber: "6281260000113",
        whatsappTemplate:
          "DARURAT! Halo Pos Damkar, mohon bantuan segera untuk kejadian di alamat:",
        operatingHours: "24 Jam Nonstop",
        description:
          "Penanganan kebakaran, evakuasi hewan berbisa, pohon tumbang, dan penyelamatan.",
        priorityOrder: 5,
        isActive: true,
      },
      {
        name: "Kantor Pelayanan Desa",
        roleLabel: "Sekretariat & Administrasi Warga",
        category: "Pemerintahan",
        phoneDisplay: "0815-7000-0400",
        whatsappNumber: "6281570000400",
        whatsappTemplate:
          "Halo Admin Kantor Desa SIDAYA, saya ingin bertanya terkait layanan administrasi/pengaduan:",
        operatingHours: "Senin–Jumat, 08.00–15.30 WIB",
        description:
          "Surat keterangan, kependudukan, jadwal pelayanan balai desa, dan tindak lanjut aduan.",
        priorityOrder: 6,
        isActive: true,
      },
    ]);
    console.log("6 kontak darurat desa awal berhasil dimasukkan.");
  } else {
    console.log(`Kontak darurat sudah berisi ${contactCount} data, dilewati.`);
  }

  // 3. Seed contoh awal pengaduan transparansi (hanya jika tabel kosong)
  const [{ value: complaintCount }] = await db
    .select({ value: count() })
    .from(complaints);

  if (complaintCount === 0) {
    const now = new Date();
    const ym = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}`;

    const initialReports = [
      {
        ticketCode: `SID-${ym}-001`,
        category: "Infrastruktur Jalan",
        title: "Jalan berlubang di simpang RW 02 menuju balai desa",
        description:
          "Terdapat tiga lubang cukup dalam di bahu jalan utama simpang RW 02. Saat hujan tergenang air sehingga rawan membahayakan pengendara motor.",
        reporterName: "Budi Santoso",
        reporterPhone: null,
        isAnonymous: false,
        locationText: "Jl. Raya Desa Km 1, Simpang RW 02",
        latitude: -6.9175,
        longitude: 107.6191,
        status: "Diproses",
        officialResponse:
          "Tim teknis desa telah melakukan survei lapangan. Perbaikan tambal sulam dijadwalkan bersama dinas terkait pekan ini.",
        isPublic: true,
      },
      {
        ticketCode: `SID-${ym}-002`,
        category: "Penerangan",
        title: "Lampu penerangan jalan umum mati di gang Melati RT 04",
        description:
          "Dua titik lampu PJU di sepanjang gang Melati sudah mati sejak empat hari lalu. Area menjadi cukup gelap pada malam hari.",
        reporterName: "Anonim",
        reporterPhone: null,
        isAnonymous: true,
        locationText: "Gang Melati RT 04 / RW 01",
        latitude: -6.9142,
        longitude: 107.6248,
        status: "Selesai",
        officialResponse:
          "Penggantian modul LED dan pengecekan jaringan kabel telah selesai dilaksanakan oleh petugas lapangan desa.",
        isPublic: true,
      },
      {
        ticketCode: `SID-${ym}-003`,
        category: "Air & Drainase",
        title: "Saluran air tersumbat endapan lumpur dekat lapangan",
        description:
          "Selokan sisi selatan lapangan desa mulai meluap ke jalan ketika hujan deras karena tertutup sampah plastik dan lumpur.",
        reporterName: "Siti Aminah",
        reporterPhone: null,
        isAnonymous: false,
        locationText: "Sisi Selatan Lapangan Desa, Dusun Tengah",
        latitude: -6.9211,
        longitude: 107.6143,
        status: "Menunggu",
        officialResponse: null,
        isPublic: true,
      },
    ];

    for (const r of initialReports) {
      const [inserted] = await db
        .insert(complaints)
        .values(r)
        .returning({ id: complaints.id, status: complaints.status });

      await db.insert(complaintLogs).values({
        complaintId: inserted.id,
        status: "Menunggu",
        note: "Laporan berhasil diterima oleh sistem SIDAYA dan menunggu verifikasi aparatur.",
        actor: "Sistem SIDAYA",
      });

      if (inserted.status !== "Menunggu") {
        await db.insert(complaintLogs).values({
          complaintId: inserted.id,
          status: inserted.status,
          note: r.officialResponse || "Status laporan diperbarui oleh aparatur desa.",
          actor: "Aparatur Desa",
        });
      }
    }
    console.log("3 laporan awal transparansi & peta berhasil dimasukkan.");
  } else {
    console.log(`Tabel complaints sudah berisi ${complaintCount} data, dilewati.`);
  }

  console.log("Seeding selesai!");
}

seed().catch((err) => {
  console.error("Seed gagal:", err);
  process.exit(1);
});
