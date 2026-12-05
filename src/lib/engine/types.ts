export type EventCategory =
  | "kuliah"
  | "organisasi"
  | "kerja"
  | "pribadi"
  | "tugas";

export type EventStatus = "aktif" | "draf";

export type EventSource =
  | "manual"
  | "ai"
  | "whatsapp"
  | "krs"
  | "ics"
  | "google_calendar"
  | "organisasi"
  | "tugas";

export type LoadBand = "ringan" | "padat" | "overload";

export type ConflictLevel = "keras" | "lunak" | "beban";

export type DecisionType =
  | "aman"
  | "bisa_dengan_syarat"
  | "pertimbangkan_ulang";

export interface EventItem {
  id: string;
  judul: string;
  kategori: EventCategory;
  tanggal: string; // YYYY-MM-DD (Asia/Jakarta)
  mulaiMenit: number; // minutes from 00:00
  selesaiMenit: number; // minutes from 00:00
  lokasi: string;
  status: EventStatus;
  catatan?: string;
  fleksibel?: boolean;
  sumberAI?: boolean;
  sumber?: EventSource;
  terlaksana?: boolean; // dipakai pada F14 Review Mingguan
}

export interface SubTaskItem {
  id: string;
  judul: string;
  estimasiJamMin: number;
  estimasiJamMaks: number;
  terjadwal?: boolean;
}

export interface TaskItem {
  id: string;
  judul: string;
  mataKuliah: string;
  deadlineTanggal: string; // YYYY-MM-DD
  deadlineJam: string; // e.g. "23.59"
  estimasiJamMin: number;
  estimasiJamMaks: number;
  punyaSlotKerja: boolean;
  selesai: boolean;
  subtugas?: SubTaskItem[];
  pengingatStatus?: "aktif" | "ditunda" | "diabaikan";
  /** tugas: pekerjaan biasa; tenggat: dari dokumen, butuh slot kerja; milestone: penanda tanggal tanpa pekerjaan */
  jenis?: "tugas" | "tenggat" | "milestone";
  dokumenId?: string;
}

export interface CapacityProfile {
  kapasitasJamPerHari: number; // K, default 8
  jedaMinMenit: number; // default 30
  tidurMinJam: number; // default 7
  transitMenit: number; // default 30
  zonaWaktu: string; // Asia/Jakarta
}

export interface ConflictItem {
  id: string;
  level: ConflictLevel;
  subtipe:
    | "irisan_waktu"
    | "jeda_kurang"
    | "potong_istirahat"
    | "hari_overload"
    | "minggu_rawan";
  tanggal: string;
  eventIds: string[];
  judulTerkait: string[];
  pesan: string;
  jedaMenit?: number;
}

export interface DailyScore {
  tanggal: string;
  skor: number; // 0..100
  pita: LoadBand;
  jamTerikat: number;
  jamTugas: number;
  jamTransit: number;
  jamKosong: number;
  rincian: {
    R: number;
    J: number;
    M: number;
    Q: number;
    poinR: number;
    poinJ: number;
    poinM: number;
    poinQ: number;
    poinREksak: number;
    poinJEksak: number;
    poinMEksak: number;
    poinQEksak: number;
    totalSebelumCap: number;
    jumlahJedaKurang: number;
    jumlahTugasMendesak: number;
    jumlahPerpindahanLokasi: number;
  };
}

export interface WeeklyScore {
  skor: number; // 0..100
  pita: LoadBand;
  rataRata: number;
  maksimum: number;
  isRawan: boolean;
  jumlahOverload: number;
  jumlahPadat: number;
  hariBerturutPadat: number;
  harian: DailyScore[];
}

export interface StructuredReason {
  kode:
    | "BENTROK_KERAS"
    | "BENTROK_LUNAK_JEDA"
    | "BENTROK_LUNAK_TIDUR"
    | "HARI_OVERLOAD_BARU"
    | "MINGGU_RAWAN"
    | "SKOR_MINGGUAN_NAIK"
    | "AMAN_MUAT";
  teks: string;
  angka?: Record<string, number | string>;
}

export interface AlternativeSlot {
  id: string;
  label: string;
  targetEventId: string;
  dariTanggal: string;
  keTanggal: string;
  mulaiMenit: number;
  selesaiMenit: number;
  skorHariBaru: number;
  pitaHariBaru: LoadBand;
  skorMingguBaru: number;
  draftEventsAdjusted: EventItem[];
}

export interface SimulationResult {
  sebelum: WeeklyScore;
  sesudah: WeeklyScore;
  konflikBaru: ConflictItem[];
  semuaKonflikSesudah: ConflictItem[];
  keputusan: DecisionType;
  alasan: StructuredReason[];
  slotAlternatif: AlternativeSlot[];
  penjelasanCadangan: string;
  langkahCadangan: string[];
  hariTerdampak: Array<{
    tanggal: string;
    skorSebelum: number;
    pitaSebelum: LoadBand;
    skorSesudah: number;
    pitaSesudah: LoadBand;
  }>;
}

export interface SimulationHistoryItem {
  id: string;
  judulRingkas: string;
  waktuSimulasi: string;
  keputusan: DecisionType;
  skorSebelum: number;
  skorSesudah: number;
  tindakan: "disimpan" | "pakai_alternatif" | "dibatalkan";
  draftEvents: EventItem[];
}

export interface OrgTemplate {
  id: string;
  nama: string;
  jenis: string;
  peranContoh: string;
  masaKepengurusan: string;
  jamPerMingguMin: number;
  jamPerMingguMaks: number;
  fasePuncak: string;
  sumber?: "templat" | "teks_ai";
  tingkatKeyakinan?: number;
  rapatRutin: Array<{
    offsetHari: number; // 0=Sen .. 6=Min
    mulaiMenit: number;
    selesaiMenit: number;
    judul: string;
    lokasi: string;
  }>;
}

export interface DemoPersona {
  id: string;
  nama: string;
  peran: string;
  ringkasan: string;
  contohKalimat: string;
  profil: CapacityProfile;
  acara: EventItem[];
  tugas: TaskItem[];
}

export interface AIExtractDraft {
  acara: EventItem[];
  perluKonfirmasi: string[];
  keyakinan: number;
  sumber: "ai" | "cadangan_lokal";
}

export interface AIExplainOutput {
  ringkasan: string;
  langkahSaran: string[];
  sumber: "ai" | "templat_cadangan";
}

export interface KrsExtractedRow {
  id: string;
  judul: string;
  tanggal: string;
  mulaiMenit: number;
  selesaiMenit: number;
  lokasi: string;
  keyakinan: number;
  dipilih: boolean;
}

export interface SemesterWeekItem {
  mingguKe: number;
  rentangTanggal: string;
  skor: number;
  pita: LoadBand;
  agendaAkademik?: string;
  faseOrganisasi?: string;
  catatan: string;
}

export interface WeeklyReviewResult {
  totalRencana: number;
  totalTerlaksana: number;
  persentaseRealisasi: number;
  jamRencana: number;
  jamTerlaksana: number;
  usulanKapasitas: number | null;
  alasanKalibrasi: string;
  ringkasanAI: string;
}

export type CheckInLevel = "lega" | "lumayan_penuh" | "kewalahan";

export interface CheckIn {
  tanggal: string; // YYYY-MM-DD, satu per hari
  tingkat: CheckInLevel;
}

export type PosterDateKind =
  | "pendaftaran"
  | "pengumpulan"
  | "pengumuman"
  | "final"
  | "lainnya";

/** Satu tanggal penting hasil F16 (sebelum dan sesudah ditinjau pengguna) */
export interface PosterDate {
  id: string;
  jenis: PosterDateKind;
  label: string;
  tanggal: string | null; // YYYY-MM-DD
  tanggalSelesai: string | null;
  jam: string | null; // HH:MM
  keyakinan: number; // 0..1
  sumber: string; // halaman atau bagian poster
  tahunTidakDisebut: boolean;
  masalah: string[]; // alasan tanggal tidak bisa dipilih sebelum diperbaiki
  peringatan: string[];
}

export interface PosterExtraction {
  namaAcara: string;
  penyelenggara: string;
  tanggalPenting: PosterDate[];
}

export type PosterRole = "tenggat" | "milestone" | "acara";

/** Hasil penyusunan jadwal F10 */
export interface PlanResult {
  blok: EventItem[];
  menitDibutuhkan: number;
  menitTertempatkan: number;
  menitKurang: number;
  langkahBelumMuat: Array<{ langkahId: string; judul: string; menitKurang: number }>;
  muat: boolean;
  saran: string[];
}
