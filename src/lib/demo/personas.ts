import type { DemoPersona, OrgTemplate } from "@/lib/engine/types";

/** Active demo week starting Monday, 30 Nov 2026 – Sunday, 6 Dec 2026 */
export const DEMO_WEEK_DATES = [
  "2026-11-30", // Sen
  "2026-12-01", // Sel (hari ini)
  "2026-12-02", // Rab
  "2026-12-03", // Kam
  "2026-12-04", // Jum
  "2026-12-05", // Sab
  "2026-12-06", // Min
];

export const TODAY_DATE = "2026-12-01"; // Selasa, 1 Des 2026

export const DEMO_PERSONAS: DemoPersona[] = [
  {
    id: "aktivis-berlapis",
    nama: "Raka",
    peran: "Aktivis berlapis",
    ringkasan: "Aktif di Himpunan, sedang ditawari masuk UKM kedua.",
    contohKalimat: "Rapat UKM Selasa dan Kamis jam 7 malam, 2 jam",
    profil: {
      kapasitasJamPerHari: 8,
      jedaMinMenit: 30,
      tidurMinJam: 7,
      transitMenit: 30,
      zonaWaktu: "Asia/Jakarta",
    },
    acara: [
      // Senin 30 Nov
      {
        id: "raka-1",
        judul: "Kuliah Basis Data",
        kategori: "kuliah",
        tanggal: "2026-11-30",
        mulaiMenit: 480, // 08.00
        selesaiMenit: 600, // 10.00
        lokasi: "Gd. FTI R.201",
        status: "aktif",
      },
      {
        id: "raka-2",
        judul: "Praktikum Jaringan",
        kategori: "kuliah",
        tanggal: "2026-11-30",
        mulaiMenit: 780, // 13.00
        selesaiMenit: 900, // 15.00
        lokasi: "Lab Jaringan",
        status: "aktif",
      },
      // Selasa 1 Des
      {
        id: "raka-3",
        judul: "Kuliah Pemrograman Web",
        kategori: "kuliah",
        tanggal: "2026-12-01",
        mulaiMenit: 540, // 09.00
        selesaiMenit: 690, // 11.30
        lokasi: "Gd. FTI R.204",
        status: "aktif",
      },
      {
        id: "raka-4",
        judul: "Rapat Koordinasi Himpunan",
        kategori: "organisasi",
        tanggal: "2026-12-01",
        mulaiMenit: 900, // 15.00
        selesaiMenit: 1020, // 17.00
        lokasi: "Sekretariat HMTI",
        status: "aktif",
      },
      // Rabu 2 Des (sengaja longgar sore agar menjadi slot alternatif ideal!)
      {
        id: "raka-5",
        judul: "Kuliah Interaksi Manusia & Komputer",
        kategori: "kuliah",
        tanggal: "2026-12-02",
        mulaiMenit: 540, // 09.00
        selesaiMenit: 660, // 11.00
        lokasi: "Gd. FTI R.302",
        status: "aktif",
      },
      // Kamis 3 Des (padat tapi belum overload: ~65; jika ditambah UKM 19.00 jadi jeda 10 mnt & naik ke Overload)
      {
        id: "raka-6",
        judul: "Kuliah Rekayasa Perangkat Lunak",
        kategori: "kuliah",
        tanggal: "2026-12-03",
        mulaiMenit: 510, // 08.30
        selesaiMenit: 630, // 10.30 (2 jam)
        lokasi: "Gd. FTI R.105",
        status: "aktif",
      },
      {
        id: "raka-7",
        judul: "Asistensi Proyek Akhir",
        kategori: "kuliah",
        tanggal: "2026-12-03",
        mulaiMenit: 780, // 13.00
        selesaiMenit: 870, // 14.30 (1.5 jam)
        lokasi: "Lab RPL",
        status: "aktif",
      },
      {
        id: "raka-8",
        judul: "Rapat Divisi Acara Himpunan",
        kategori: "organisasi",
        tanggal: "2026-12-03",
        mulaiMenit: 990, // 16.30
        selesaiMenit: 1130, // 18.50 (2 jam 20 mnt -> jeda hanya 10 menit sebelum 19.00)
        lokasi: "Sekretariat HMTI",
        status: "aktif",
      },
      // Jumat 4 Des (kuliah pagi 07.30 -> jadi kalau Kamis selesai 21.00, tidur terpotong jika mepet; sore kosong)
      {
        id: "raka-9",
        judul: "Kuliah Etika Profesi",
        kategori: "kuliah",
        tanggal: "2026-12-04",
        mulaiMenit: 540, // 09.00
        selesaiMenit: 660, // 11.00
        lokasi: "Gd. FTI R.202",
        status: "aktif",
      },
      {
        id: "raka-10",
        judul: "Kerja Kelompok UI/UX",
        kategori: "tugas",
        tanggal: "2026-12-04",
        mulaiMenit: 810, // 13.30
        selesaiMenit: 930, // 15.30
        lokasi: "Perpustakaan Pusat",
        status: "aktif",
      },
      // Sabtu 5 Des
      {
        id: "raka-11",
        judul: "Olahraga Pagi",
        kategori: "pribadi",
        tanggal: "2026-12-05",
        mulaiMenit: 420, // 07.00
        selesaiMenit: 510, // 08.30
        lokasi: "Lapangan Kampus",
        status: "aktif",
      },
    ],
    tugas: [
      {
        id: "t-raka-1",
        judul: "Laporan Praktikum Basis Data",
        mataKuliah: "Basis Data",
        deadlineTanggal: "2026-12-04",
        deadlineJam: "23.59",
        estimasiJamMin: 2,
        estimasiJamMaks: 3,
        punyaSlotKerja: false,
        selesai: false,
      },
      {
        id: "t-raka-2",
        judul: "Wireframe & Evaluasi Heuristik",
        mataKuliah: "IMK",
        deadlineTanggal: "2026-12-05",
        deadlineJam: "21.00",
        estimasiJamMin: 3,
        estimasiJamMaks: 4,
        punyaSlotKerja: true,
        selesai: false,
      },
    ],
  },
  {
    id: "kerja-sampingan",
    nama: "Nadia",
    peran: "Kerja sampingan",
    ringkasan: "Kuliah plus desain lepas, sedang ditawari proyek kilat klien.",
    contohKalimat: "Briefing & revisi proyek klien Selasa dan Rabu jam 4 sore, 3 jam",
    profil: {
      kapasitasJamPerHari: 8,
      jedaMinMenit: 30,
      tidurMinJam: 7,
      transitMenit: 30,
      zonaWaktu: "Asia/Jakarta",
    },
    acara: [
      {
        id: "nad-1",
        judul: "Kuliah Desain Komunikasi Visual",
        kategori: "kuliah",
        tanggal: "2026-11-30",
        mulaiMenit: 480,
        selesaiMenit: 660,
        lokasi: "Studio DKV",
        status: "aktif",
      },
      {
        id: "nad-2",
        judul: "Shift Barista Paruh Waktu",
        kategori: "kerja",
        tanggal: "2026-11-30",
        mulaiMenit: 900,
        selesaiMenit: 1140,
        lokasi: "Kedai Kopi Utara",
        status: "aktif",
      },
      {
        id: "nad-3",
        judul: "Kuliah Tipografi",
        kategori: "kuliah",
        tanggal: "2026-12-01",
        mulaiMenit: 540,
        selesaiMenit: 720,
        lokasi: "Gd. Seni R.102",
        status: "aktif",
      },
      {
        id: "nad-4",
        judul: "Pengerjaan Konten Sosmed Klien A",
        kategori: "kerja",
        tanggal: "2026-12-01",
        mulaiMenit: 840, // 14.00
        selesaiMenit: 1050, // 17.30 -> akan bentrok keras jika tambah 16.00!
        lokasi: "Kos",
        status: "aktif",
      },
      {
        id: "nad-5",
        judul: "Kuliah Metodologi Desain",
        kategori: "kuliah",
        tanggal: "2026-12-02",
        mulaiMenit: 480,
        selesaiMenit: 660,
        lokasi: "Gd. Seni R.201",
        status: "aktif",
      },
      {
        id: "nad-6",
        judul: "Shift Barista Paruh Waktu",
        kategori: "kerja",
        tanggal: "2026-12-02",
        mulaiMenit: 780,
        selesaiMenit: 990,
        lokasi: "Kedai Kopi Utara",
        status: "aktif",
      },
      {
        id: "nad-7",
        judul: "Kuliah Fotografi",
        kategori: "kuliah",
        tanggal: "2026-12-03",
        mulaiMenit: 540,
        selesaiMenit: 720,
        lokasi: "Lab Foto",
        status: "aktif",
      },
      {
        id: "nad-8",
        judul: "Shift Barista Paruh Waktu",
        kategori: "kerja",
        tanggal: "2026-12-03",
        mulaiMenit: 840,
        selesaiMenit: 1080,
        lokasi: "Kedai Kopi Utara",
        status: "aktif",
      },
    ],
    tugas: [
      {
        id: "t-nad-1",
        judul: "Poster Kampanye Sosial",
        mataKuliah: "DKV",
        deadlineTanggal: "2026-12-02",
        deadlineJam: "23.59",
        estimasiJamMin: 3,
        estimasiJamMaks: 5,
        punyaSlotKerja: false,
        selesai: false,
      },
      {
        id: "t-nad-2",
        judul: "Esai Analisis Tipografi",
        mataKuliah: "Tipografi",
        deadlineTanggal: "2026-12-03",
        deadlineJam: "18.00",
        estimasiJamMin: 2,
        estimasiJamMaks: 3,
        punyaSlotKerja: false,
        selesai: false,
      },
    ],
  },
  {
    id: "mahasiswa-baru",
    nama: "Bima",
    peran: "Mahasiswa baru",
    ringkasan: "Semester awal, ingin mencoba ikut satu UKM robotika.",
    contohKalimat: "Latihan rutin UKM Robotika Rabu jam 4 sore, 2 jam",
    profil: {
      kapasitasJamPerHari: 8,
      jedaMinMenit: 30,
      tidurMinJam: 7,
      transitMenit: 30,
      zonaWaktu: "Asia/Jakarta",
    },
    acara: [
      {
        id: "bima-1",
        judul: "Kalkulus I",
        kategori: "kuliah",
        tanggal: "2026-11-30",
        mulaiMenit: 540,
        selesaiMenit: 660,
        lokasi: "Gd. Kuliah Umum 1",
        status: "aktif",
      },
      {
        id: "bima-2",
        judul: "Pengantar Algoritma",
        kategori: "kuliah",
        tanggal: "2026-12-01",
        mulaiMenit: 480,
        selesaiMenit: 630,
        lokasi: "Gd. FTI R.101",
        status: "aktif",
      },
      {
        id: "bima-3",
        judul: "Bahasa Inggris Akademik",
        kategori: "kuliah",
        tanggal: "2026-12-02",
        mulaiMenit: 600,
        selesaiMenit: 720,
        lokasi: "Gd. Kuliah Umum 3",
        status: "aktif",
      },
      {
        id: "bima-4",
        judul: "Fisika Dasar",
        kategori: "kuliah",
        tanggal: "2026-12-03",
        mulaiMenit: 540,
        selesaiMenit: 690,
        lokasi: "Lab Fisika",
        status: "aktif",
      },
      {
        id: "bima-5",
        judul: "Pendidikan Agama",
        kategori: "kuliah",
        tanggal: "2026-12-04",
        mulaiMenit: 480,
        selesaiMenit: 600,
        lokasi: "Masjid Kampus",
        status: "aktif",
      },
    ],
    tugas: [
      {
        id: "t-bima-1",
        judul: "Latihan Soal Limit & Turunan",
        mataKuliah: "Kalkulus I",
        deadlineTanggal: "2026-12-05",
        deadlineJam: "23.59",
        estimasiJamMin: 1,
        estimasiJamMaks: 2,
        punyaSlotKerja: true,
        selesai: false,
      },
    ],
  },
];

/** F9 Organization Templates (Tahap 1: berbasis templat, rentang jam berlabel perkiraan) */
export const ORG_TEMPLATES: OrgTemplate[] = [
  {
    id: "org-ukm-tech",
    nama: "UKM Penalaran & Riset",
    jenis: "UKM",
    peranContoh: "Staf Divisi Riset & Kompetisi",
    masaKepengurusan: "1 periode (2 semester)",
    jamPerMingguMin: 4,
    jamPerMingguMaks: 6,
    fasePuncak: "Minggu 7–9 (pendaftaran lomba nasional)",
    rapatRutin: [
      {
        offsetHari: 1, // Selasa
        mulaiMenit: 1140, // 19.00
        selesaiMenit: 1260, // 21.00
        judul: "Rapat Rutin UKM Riset",
        lokasi: "Student Center Lt.2",
      },
      {
        offsetHari: 3, // Kamis
        mulaiMenit: 1140, // 19.00
        selesaiMenit: 1260, // 21.00
        judul: "Sesi Diskusi UKM Riset",
        lokasi: "Student Center Lt.2",
      },
    ],
  },
  {
    id: "org-panitia-besar",
    nama: "Kepanitiaan Festival Kampus",
    jenis: "Kepanitiaan",
    peranContoh: "Koordinator Divisi Acara",
    masaKepengurusan: "4 bulan (pra-acara s.d. LPJ)",
    jamPerMingguMin: 6,
    jamPerMingguMaks: 10,
    fasePuncak: "3 minggu menjelang hari-H",
    rapatRutin: [
      {
        offsetHari: 0, // Senin
        mulaiMenit: 1110, // 18.30
        selesaiMenit: 1230, // 20.30
        judul: "Rapat Pleno Festival Kampus",
        lokasi: "Auditorium Lt.1",
      },
      {
        offsetHari: 3, // Kamis
        mulaiMenit: 1140, // 19.00
        selesaiMenit: 1290, // 21.30
        judul: "Koordinasi Teknis Acara",
        lokasi: "Student Center Lt.1",
      },
      {
        offsetHari: 5, // Sabtu
        mulaiMenit: 600, // 10.00
        selesaiMenit: 780, // 13.00
        judul: "Survei & Gladi Lapangan",
        lokasi: "Lapangan Utama",
      },
    ],
  },
  {
    id: "org-ukm-seni",
    nama: "UKM Fotografi & Media",
    jenis: "UKM",
    peranContoh: "Anggota Aktif",
    masaKepengurusan: "1 periode (2 semester)",
    jamPerMingguMin: 2,
    jamPerMingguMaks: 4,
    fasePuncak: "Pameran akhir semester",
    rapatRutin: [
      {
        offsetHari: 2, // Rabu
        mulaiMenit: 960, // 16.00
        selesaiMenit: 1080, // 18.00
        judul: "Hunting & Kurasi Foto UKM",
        lokasi: "Taman Kampus",
      },
    ],
  },
];
