import type {
  EventItem,
  PosterDate,
  PosterDateKind,
  PosterExtraction,
  PosterRole,
  TaskItem,
} from "./types";
import { formatTanggalPendek } from "./rules";

const JENIS_VALID: PosterDateKind[] = [
  "pendaftaran",
  "pengumpulan",
  "pengumuman",
  "final",
  "lainnya",
];

export const LABEL_JENIS: Record<PosterDateKind, string> = {
  pendaftaran: "Pendaftaran",
  pengumpulan: "Pengumpulan",
  pengumuman: "Pengumuman",
  final: "Final",
  lainnya: "Lainnya",
};

export const MAKS_TANGGAL = 40;

export function isTanggalValid(s: unknown): s is string {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export function isJamValid(s: unknown): s is string {
  if (typeof s !== "string") return false;
  const m = s.match(/^(\d{2}):(\d{2})$/);
  return !!m && Number(m[1]) < 24 && Number(m[2]) < 60;
}

function teks(v: unknown, maks: number): string {
  return typeof v === "string" ? v.trim().slice(0, maks) : "";
}

/** Periksa ulang satu tanggal setelah pengguna mengubahnya di layar tinjau. */
export function periksaTanggal(d: PosterDate): PosterDate {
  const masalah: string[] = [];
  const peringatan = d.peringatan.filter((p) => !p.startsWith("Tahun"));
  if (!isTanggalValid(d.tanggal)) {
    masalah.push("Tanggal belum valid. Isi tanggal yang benar.");
  }
  if (d.tanggalSelesai) {
    if (!isTanggalValid(d.tanggalSelesai)) {
      masalah.push("Tanggal selesai tidak valid.");
    } else if (isTanggalValid(d.tanggal) && d.tanggalSelesai < d.tanggal) {
      masalah.push("Rentang tanggal terbalik: tanggal selesai lebih awal dari mulai.");
    }
  }
  if (d.jam && !isJamValid(d.jam)) {
    masalah.push("Format jam tidak valid (gunakan JJ:MM).");
  }
  if (d.tahunTidakDisebut) {
    peringatan.push("Tahun tidak disebut di sumber. Pastikan tahunnya benar.");
  }
  if (d.keyakinan < 0.6) {
    peringatan.push("Tingkat keyakinan rendah. Cek ulang dengan sumbernya.");
  }
  return { ...d, masalah, peringatan };
}

/**
 * Validasi keluaran AI (F16). Isi berkas dianggap data; hanya bentuk yang cocok skema yang diterima.
 * Tanggal tidak valid atau rentang terbalik tetap tampil, tetapi ditandai agar diperbaiki sebelum dipilih.
 */
export function validasiPoster(
  raw: unknown,
  prefixId = "pd"
): { ok: true; data: PosterExtraction } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object") {
    return { ok: false, error: "Keluaran pembacaan tidak berbentuk objek." };
  }
  const r = raw as Record<string, unknown>;
  if (!Array.isArray(r.tanggalPenting)) {
    return { ok: false, error: "Daftar tanggal penting tidak ditemukan." };
  }
  const daftar: PosterDate[] = r.tanggalPenting
    .slice(0, MAKS_TANGGAL)
    .filter((x): x is Record<string, unknown> => !!x && typeof x === "object")
    .map((x, i) => {
      const jenis = JENIS_VALID.includes(x.jenis as PosterDateKind)
        ? (x.jenis as PosterDateKind)
        : "lainnya";
      const keyakinanRaw = typeof x.keyakinan === "number" ? x.keyakinan : 0.5;
      const item: PosterDate = {
        id: `${prefixId}-${i}`,
        jenis,
        label: teks(x.label, 120) || LABEL_JENIS[jenis],
        tanggal: typeof x.tanggal === "string" ? x.tanggal : null,
        tanggalSelesai:
          typeof x.tanggalSelesai === "string" ? x.tanggalSelesai : null,
        jam: typeof x.jam === "string" && x.jam ? x.jam : null,
        keyakinan: Math.min(1, Math.max(0, keyakinanRaw)),
        sumber: teks(x.sumber, 120) || "Tidak disebutkan",
        tahunTidakDisebut: x.tahunTidakDisebut === true,
        masalah: [],
        peringatan: [],
      };
      return periksaTanggal(item);
    });

  return {
    ok: true,
    data: {
      namaAcara: teks(r.namaAcara, 160) || "Acara tanpa nama",
      penyelenggara: teks(r.penyelenggara, 160),
      tanggalPenting: daftar,
    },
  };
}

/** Peran awal yang disarankan untuk tiap jenis tanggal (pengguna bisa mengubahnya). */
export function peranDisarankan(d: PosterDate): PosterRole {
  if (d.jenis === "pendaftaran" || d.jenis === "pengumpulan") return "tenggat";
  if (d.jenis === "final" && d.jam) return "acara";
  return "milestone";
}

export function jamKeMenit(jam: string): number {
  const [h, m] = jam.split(":").map(Number);
  return h * 60 + m;
}

export interface HasilPilihPoster {
  tugas: TaskItem[];
  acara: EventItem[];
}

/** Ubah tanggal terpilih menjadi tugas/penanda atau acara draf. Tidak menyimpan apa pun. */
export function buatItemDariPoster(
  namaAcara: string,
  dokumenId: string,
  pilihan: Array<{ tanggal: PosterDate; peran: PosterRole }>
): HasilPilihPoster {
  const tugas: TaskItem[] = [];
  const acara: EventItem[] = [];
  for (const { tanggal: d, peran } of pilihan) {
    if (!isTanggalValid(d.tanggal)) continue;
    const judul = `${d.label} ${namaAcara}`.trim();
    if (peran === "acara" && d.jam) {
      const mulai = jamKeMenit(d.jam);
      acara.push({
        id: `${dokumenId}-ev-${d.id}`,
        judul,
        kategori: "organisasi",
        tanggal: d.tanggal,
        mulaiMenit: mulai,
        selesaiMenit: Math.min(1439, mulai + 120),
        lokasi: "",
        status: "draf",
        sumber: "ai",
        sumberAI: true,
        catatan: `Dari dokumen · sumber: ${d.sumber}`,
      });
    } else if (peran === "milestone" || peran === "acara") {
      tugas.push({
        id: `${dokumenId}-ms-${d.id}`,
        judul,
        mataKuliah: namaAcara,
        deadlineTanggal: d.tanggal,
        deadlineJam: d.jam ? d.jam.replace(":", ".") : "00.00",
        estimasiJamMin: 0,
        estimasiJamMaks: 0,
        punyaSlotKerja: true,
        selesai: false,
        jenis: "milestone",
        dokumenId,
      });
    } else {
      tugas.push({
        id: `${dokumenId}-td-${d.id}`,
        judul,
        mataKuliah: namaAcara,
        deadlineTanggal: d.tanggal,
        deadlineJam: d.jam ? d.jam.replace(":", ".") : "23.59",
        estimasiJamMin: 4,
        estimasiJamMaks: 6,
        punyaSlotKerja: false,
        selesai: false,
        pengingatStatus: "aktif",
        jenis: "tenggat",
        dokumenId,
      });
    }
  }
  return { tugas, acara };
}

export function ringkasTanggal(d: PosterDate): string {
  if (!isTanggalValid(d.tanggal)) return "Tanggal belum valid";
  const awal = formatTanggalPendek(d.tanggal);
  const akhir =
    d.tanggalSelesai && isTanggalValid(d.tanggalSelesai)
      ? ` – ${formatTanggalPendek(d.tanggalSelesai)}`
      : "";
  return `${awal}${akhir}${d.jam ? ` · ${d.jam.replace(":", ".")}` : ""}`;
}

/** Respons tersimpan untuk demo bila layanan AI tidak tersedia. */
export const POSTER_CONTOH: PosterExtraction = {
  namaAcara: "Lomba Karya Inovasi Digital Mahasiswa 2026",
  penyelenggara: "Himpunan Teknologi Informasi (contoh)",
  tanggalPenting: [
    {
      id: "pd-0",
      jenis: "pendaftaran",
      label: "Pendaftaran ditutup",
      tanggal: "2026-12-02",
      tanggalSelesai: null,
      jam: "23:59",
      keyakinan: 0.95,
      sumber: "Poster, kotak 'Pendaftaran' di bagian atas",
      tahunTidakDisebut: false,
      masalah: [],
      peringatan: [],
    },
    {
      id: "pd-1",
      jenis: "pengumpulan",
      label: "Pengumpulan karya",
      tanggal: "2026-12-05",
      tanggalSelesai: null,
      jam: "23:59",
      keyakinan: 0.93,
      sumber: "Poster, bagian 'Timeline'",
      tahunTidakDisebut: false,
      masalah: [],
      peringatan: [],
    },
    {
      id: "pd-2",
      jenis: "pengumuman",
      label: "Pengumuman finalis",
      tanggal: "2026-12-10",
      tanggalSelesai: null,
      jam: null,
      keyakinan: 0.88,
      sumber: "Poster, bagian 'Timeline'",
      tahunTidakDisebut: false,
      masalah: [],
      peringatan: [],
    },
    {
      id: "pd-3",
      jenis: "final",
      label: "Final dan presentasi",
      tanggal: "2026-12-19",
      tanggalSelesai: null,
      jam: "08:00",
      keyakinan: 0.62,
      sumber: "Poster, catatan kaki",
      tahunTidakDisebut: true,
      masalah: [],
      peringatan: [
        "Tahun tidak disebut di sumber. Pastikan tahunnya benar.",
      ],
    },
  ],
};
