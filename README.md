# Penjadwal Cerdas Mahasiswa (PWA)

Aplikasi web progresif (**PWA**) yang membantu mahasiswa mengecek bentrok jadwal dan menimbang beban aktivitas sebelum menerima ajakan rapat, organisasi, kepanitiaan, atau tugas baru — lengkap dengan skor beban harian & mingguan yang transparan, rekomendasi slot alternatif, serta pemecahan tugas otomatis.

Dikembangkan oleh **Tim Salam 3 Jari**.

---

## Fitur Utama

### 1. Kalender Terpadu (*Schedule Rail* & *Gap Ruler*)
* Tampilan **Hari**, **Minggu**, dan **Bulan** dengan filter cepat (`Semua`, `Bentrok`, `Padat`, `Draf`).
* **Gap Ruler** antar-kegiatan yang otomatis menghitung jeda dan waktu transit antar-lokasi (menandai irisan waktu maupun jeda terlalu mepet).
* **Tepi Semantik Penuh** pada kartu kegiatan untuk menyorot acara bentrok atau kegiatan penyumbang hari padat/overload secara langsung.
* **Ringkasan Beban Mingguan** di bagian atas dengan *progress bar* berarsir marka ambang (`50` Padat · `75` Overload) serta 3 metrik ringkas interaktif (*Ruang kosong*, *Hari padat*, *Bentrok*).

### 2. Input Multi-Kanal & Kartu Keputusan (*Before–After*)
* **Kalimat Natural (AI):** ketik jadwal seperti `"Rapat UKM Selasa dan Kamis jam 7 malam, 2 jam"` untuk menyusun draf acara otomatis.
* **Tempel Pesan WhatsApp:** ekstrak ajakan kegiatan dari chat grup/pribadi menjadi draf yang bisa diedit sebelum masuk kalender.
* **Formulir Manual & Impor Jadwal:** dukung impor **Screenshot KRS** dan berkas **`.ics`** lokal.
* **Kartu Keputusan:** sebelum disimpan, mesin aturan membandingkan skor *sebelum vs sesudah*, mendeteksi bentrok keras/lunak, memberikan penjelasan berbasis angka, menawarkan **slot alternatif** paling longgar, serta tombol kalibrasi kapasitas.

### 3. Analisis Beban, Peta Semester & Review Mingguan
* **Minggu Ini:** *heatmap* 7 hari, rincian beban harian dalam bahasa manusia, serta laci transparansi rumus (*Progressive Disclosure*) untuk komponen `R, J, M, Q`.
* **Profil Komitmen Organisasi:** simulasi dampak bergabung ke UKM/kepanitiaan (bawaan maupun estimasi dari teks poster *oprec*).
* **Peta Semester (16 Minggu):** menggabungkan kalender akademik (UTS/UAS) dan fase puncak organisasi.
* **Review Mingguan:** hitung persentase realisasi kegiatan dan usulan kalibrasi kapasitas harian.

### 4. Tugas, Peringatan Proaktif & *Time-Blocking*
* **Peringatan Proaktif `<48 Jam`:** menyorot tugas yang mendekati tenggat namun belum memiliki slot kerja.
* **Pemecahan Sub-Tugas & Penempatan Otomatis:** memecah tugas besar menjadi sub-tugas dan menempatkannya ke slot kosong di kalender.

### 5. Baca Poster/Guidebook (F16), Penyusunan Jadwal (F10), dan Poin Overwhelmed (F17)
* **Baca poster atau guidebook:** unggah gambar atau PDF (maks 5 MB) dari tab **Tugas → Baca poster**. AI mengekstrak tanggal penting beserta sumber dan tingkat keyakinan; mesin aturan memvalidasi tanggal (tidak valid, rentang terbalik, tahun tidak disebut). Tidak ada yang tersimpan sebelum kamu memilih dan menetapkan perannya: tenggat, penanda tanggal, atau acara berjam.
* **Penyusunan jadwal mundur dari tenggat:** langkah ditempatkan dari yang terakhir, mulai satu hari sebelum tenggat, hari berskor terendah didahulukan, blok 45 menit sampai 3 jam, tidak pernah membuat hari overload. Bila tidak muat, tampil kekurangan jam dan saran, bukan penempatan paksa (`src/lib/engine/scheduler.ts`).
* **Poin overwhelmed:** `P = min(100, S + check-in)` dengan check-in lega 0, lumayan penuh +8, kewalahan +15. Tiga hari kewalahan berturut-turut memunculkan saran mengurangi beban. Skor beban `S` tidak berubah.
* **Mode demo:** tiga persona tanpa login, dipilih dari tab Profil.

### 6. Profil Kapasitas & Dukungan PWA Luring
* Atur batas kapasitas harian (`K` jam/hari), jeda minimum antar-acara, waktu transit, dan durasi tidur minimum.
* Koneksi simulasi **Google Calendar** (*toggle* auto-ekspor) dan kontrol privasi hapus data lokal.
* Tetap bisa melihat jadwal serta menghitung skor beban secara lokal saat koneksi luring (*offline*).

---

## Transparansi Mesin Aturan

Seluruh perhitungan skor beban dan deteksi bentrok bersifat **deterministik** di `src/lib/engine/rules.ts` (bukan tebakan AI):

* **Skor Beban Harian (0–100):**
  $$S = \min(100,\; 70R + 10J + 10M + 10Q)$$
  * `R` — rasio total jam terpakai (acara + tugas + transit) terhadap kapasitas harian `K`
  * `J` — penalti jumlah jeda antar-acara yang kurang dari batas minimum/transit
  * `M` — penalti kegiatan malam yang memotong waktu istirahat minimum
  * `Q` — penalti jumlah tugas mendesak ($\le 2$ hari) yang belum dijadwalkan
* **Skor Beban Mingguan (0–100):**
  $$W = 0{,}5 \times \text{rata-rata 7 hari} + 0{,}5 \times \text{skor hari terpadat}$$
* **Ambang Pita Beban:** `0–49` **Ringan** · `50–74` **Padat** · `75–100` **Overload** (disertai pola arsir diagonal ramah aksesibilitas).

---

## Sistem Desain & Tech Stack

* **Framework:** Next.js 15 (App Router, Turbopack), React 19, TypeScript 5
* **Styling & Komponen UI:** Tailwind CSS v4 + **HeroUI v3** (`@heroui/react`, `@heroui/styles`) berbasis React Aria + Lucide React
* **Tema Visual (*Serene Sky-Glass*):**
  * Kanvas *daylight sky-mist* (`#DCE5F0`) dengan material *frosted glass* dan aksen merek terpadu `#2457D6`
  * Navigasi responsif: Sidebar desktop `264px` ($\ge 1024\text{px}$) dan *Light Liquid Glass Floating Dock* + tombol `+` untuk PWA mobile/tablet ($< 1024\text{px}$)
  * Tipografi terpadu **Plus Jakarta Sans** (`tabular-nums`) untuk seluruh antarmuka dan **IBM Plex Mono** khusus pada laci rumus verifikasi

---

## Struktur Direktori

```text
src/
├── app/                         # Next.js App Router (layout, page, globals.css, manifest, api/*)
├── ui/                          # Primitif UI & wrapper HeroUI v3 (AppButton, SegmentedTabs, StatusBadges, SwitchToggle, GlassCard, SheetModal)
├── views/                       # Halaman utama per tab
│   ├── CalendarPage.tsx         # Kalender (Hari / Minggu / Bulan + Schedule Rail & Gap Ruler)
│   ├── WorkloadPage.tsx         # Analisis Beban (Minggu ini, Semester 16 minggu, Review)
│   ├── TasksPage.tsx            # Daftar Tugas & Auto Time-Blocking
│   └── ProfilePage.tsx          # Pengaturan Kapasitas, Sinkronisasi & Privasi
├── components/
│   ├── PlannerApp.tsx           # Orkestrasi state aplikasi utama
│   ├── layout/                  # DesktopSidebar, MobileHeader, FloatingDock, ToastBanner
│   ├── calendar/                # WeeklyLoadHero, ProactiveDeadlineBanner, event-outline.ts
│   └── modals/                  # AddActivitySheet, DecisionSheet, EventDetailSheet, ImportScheduleSheet
└── lib/
    ├── engine/                  # Mesin aturan deterministik (rules.ts, ics-and-scheduler.ts, types.ts)
    ├── ai/                      # Ekstraktor NLP & bantuan teks (nlp.ts)
    └── demo/                    # Data awal & template organisasi (personas.ts)
```

---

## API Routes Lokal

Endpoint di `src/app/api/` berjalan tanpa kunci API (memakai cadangan lokal atau respons contoh tersimpan). Bila `LLM_API_KEY` diisi (lihat `src/lib/ai/llm.ts`; opsional `LLM_MODEL`, `LLM_BASE_URL`), endpoint memakai LLM nyata, memvalidasi keluarannya dengan skema, dan tetap jatuh ke cadangan bila gagal. Penjelasan kartu keputusan ditolak bila memuat angka yang tidak ada di hasil mesin aturan.

| Endpoint | Fungsi |
|---|---|
| `POST /api/extract-event` | Mengekstrak kalimat natural / pesan WhatsApp menjadi draf jadwal terstruktur |
| `POST /api/explain-result` | Menyusun ringkasan penjelasan naratif dari hasil evaluasi mesin aturan |
| `POST /api/breakdown-task` | Memecah tugas besar menjadi daftar sub-tugas beserta estimasi durasi |
| `POST /api/estimate-org` | Memperkirakan beban jam mingguan & fase puncak dari teks/poster organisasi |
| `POST /api/read-poster` | Membaca poster (gambar) atau guidebook (PDF) menjadi daftar tanggal penting berlabel sumber dan keyakinan (F16) |
| `POST /api/read-krs` | Membaca jadwal mata kuliah dari unggahan gambar/screenshot KRS |

---

## Cara Menjalankan Lokal

### Prasyarat
* **Node.js** v20 atau lebih baru
* **npm** v10 atau lebih baru

### Instalasi & Menjalankan Dev Server

```bash
# 1. Clone repositori
git clone https://github.com/h8naf1/Tim3Jari.git
cd Tim3Jari

# 2. Instal dependensi
npm install

# 3. Jalankan server pengembangan (Turbopack)
npm run dev
```

*(Catatan untuk pengguna **Windows PowerShell**: jika eksekusi `npm.ps1` diblokir oleh Execution Policy, gunakan `npm.cmd install` dan `npm.cmd run dev`.)*

Buka **`http://localhost:3000`** di browser.

### Perintah Lainnya

```bash
# Cek tipe TypeScript
npx tsc --noEmit

# Build produksi
npm run build

# Jalankan hasil build produksi
npm run start

# Uji unit mesin aturan (bentrok, skor, penjadwal F10, poster F16, poin F17)
npm test

# Linting
npm run lint
```

---

## Dokumentasi & Lisensi

* **Panduan Desain & Handoff Figma:** [`docs/CLAUDE-FIGMA-HANDOFF.md`](docs/CLAUDE-FIGMA-HANDOFF.md)
* **Lisensi Pustaka Pihak Ketiga:** [`THIRD_PARTY_LICENSES.md`](THIRD_PARTY_LICENSES.md)
