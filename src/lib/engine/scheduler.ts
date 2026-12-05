import type {
  CapacityProfile,
  EventItem,
  PlanResult,
  SubTaskItem,
  TaskItem,
} from "./types";
import {
  calculateDailyScore,
  detectTimeConflicts,
  diffDays,
  formatAngka,
} from "./rules";

/** Batas blok kerja (PRD F10: 45 menit sampai 3 jam). */
export const BLOK_MIN_MENIT = 45;
export const BLOK_MAKS_MENIT = 180;
/** Jam kerja yang boleh dipakai untuk menempatkan langkah. */
const MULAI_HARIAN_MENIT = 8 * 60;
const SELESAI_HARIAN_MENIT = 21 * 60 + 30;
const LANGKAH_GESER_MENIT = 15;
const LOKASI_SLOT = "Slot belajar mandiri";

export function addDays(dateStr: string, n: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return dt.toISOString().slice(0, 10);
}

/** Daftar tanggal dari `from` sampai `to` (inklusif). Kosong bila to < from. */
export function dateRange(from: string, to: string): string[] {
  const n = diffDays(from, to);
  if (n < 0) return [];
  return Array.from({ length: n + 1 }, (_, i) => addDays(from, i));
}

/** Senin sampai Minggu dari minggu yang memuat `dateStr`. */
export function weekOf(dateStr: string): string[] {
  const [y, m, d] = dateStr.split("-").map(Number);
  const jsDay = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  const mon0 = jsDay === 0 ? 6 : jsDay - 1;
  const monday = addDays(dateStr, -mon0);
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

/** Durasi satu langkah (menit): nilai tengah rentang estimasi, dibulatkan ke atas per 15 menit. */
export function durasiLangkahMenit(st: SubTaskItem): number {
  const jam = (st.estimasiJamMin + st.estimasiJamMaks) / 2;
  return Math.max(
    LANGKAH_GESER_MENIT,
    Math.ceil((jam * 60) / LANGKAH_GESER_MENIT) * LANGKAH_GESER_MENIT
  );
}

/** Bagi durasi menjadi blok sama besar, masing-masing 45 menit sampai 3 jam. */
export function bagiJadiBlok(totalMenit: number): number[] {
  if (totalMenit <= 0) return [];
  const n = Math.ceil(totalMenit / BLOK_MAKS_MENIT);
  let ukuran =
    Math.ceil(totalMenit / n / LANGKAH_GESER_MENIT) * LANGKAH_GESER_MENIT;
  ukuran = Math.min(BLOK_MAKS_MENIT, Math.max(BLOK_MIN_MENIT, ukuran));
  return Array.from({ length: n }, () => ukuran);
}

interface PlanInput {
  task: TaskItem;
  langkah: SubTaskItem[];
  /** Acara aktif di kalender. Kalender asli tidak diubah. */
  events: EventItem[];
  /** Tugas lain (tanpa tugas ini) untuk faktor Q. */
  otherTasks?: TaskItem[];
  profile: CapacityProfile;
  /** Hari pertama yang boleh dipakai (biasanya hari ini). */
  mulaiTanggal: string;
}

/**
 * Penyusun jadwal F10 (mesin aturan, bukan LLM).
 * - Langkah ditempatkan dari yang terakhir ke yang pertama, mulai satu hari sebelum tenggat.
 * - Hari dengan skor beban terendah didahulukan; urutan langkah tetap terjaga.
 * - Penempatan ditolak bila membuat hari berskor >= 75, melewati kapasitas harian, atau menimbulkan bentrok.
 * - Bila ada yang tidak muat, hasilnya melaporkan kekurangan jam dan saran, tanpa penempatan paksa.
 */
export function planTaskSteps(input: PlanInput): PlanResult {
  // Utama: hari dengan skor terendah didahulukan. Bila ada yang tidak muat,
  // coba merapatkan ke tenggat (menyisakan hari awal untuk langkah awal) dan ambil yang lebih banyak muat.
  const utama = susun(input, "terendah");
  if (utama.muat) return utama;
  const rapat = susun(input, "terlambat");
  return rapat.menitTertempatkan > utama.menitTertempatkan ? rapat : utama;
}

function susun(input: PlanInput, strategi: "terendah" | "terlambat"): PlanResult {
  const { task, langkah, events, profile, mulaiTanggal } = input;
  const otherTasks = input.otherTasks ?? [];
  const K = Math.max(1, profile.kapasitasJamPerHari);

  const hariTerakhir = addDays(task.deadlineTanggal, -1); // penyangga satu hari
  const hari = dateRange(mulaiTanggal, hariTerakhir);

  const working: EventItem[] = events.filter((e) => e.status === "aktif");
  const blok: EventItem[] = [];
  const belumMuat: PlanResult["langkahBelumMuat"] = [];
  let dibutuhkan = 0;
  let tertempatkan = 0;

  // batas atas urutan: langkah yang lebih awal harus selesai sebelum langkah berikutnya mulai
  let batas: { tanggal: string; menit: number } | null = null;

  const cekKandidat = (cand: EventItem): boolean => {
    const harian = [...working, cand];
    const jadwalHari = harian.filter((e) => e.tanggal === cand.tanggal);
    const totalJam =
      jadwalHari.reduce(
        (acc, e) => acc + Math.max(0, e.selesaiMenit - e.mulaiMenit) / 60,
        0
      );
    if (totalJam > K) return false;

    // jendela tiga hari cukup untuk bentrok jeda dan potong istirahat di sekitar kandidat
    const jendela = [
      addDays(cand.tanggal, -1),
      cand.tanggal,
      addDays(cand.tanggal, 1),
    ];
    const konflik = detectTimeConflicts(harian, profile, jendela);
    if (konflik.some((c) => c.eventIds.includes(cand.id))) return false;

    const konflikHari = detectTimeConflicts(harian, profile, [cand.tanggal]);
    const skor = calculateDailyScore(
      cand.tanggal,
      harian,
      otherTasks,
      profile,
      konflikHari
    ).skor;
    return skor < 75;
  };

  const skorHari = (tanggal: string): number => {
    const konflik = detectTimeConflicts(working, profile, [tanggal]);
    return calculateDailyScore(tanggal, working, otherTasks, profile, konflik)
      .skor;
  };

  for (let i = langkah.length - 1; i >= 0; i--) {
    const st = langkah[i];
    const total = durasiLangkahMenit(st);
    dibutuhkan += total;
    const ukuranBlok = bagiJadiBlok(total);
    let kurang = 0;
    let awalTerdini: { tanggal: string; menit: number } | null = null;

    for (let b = ukuranBlok.length - 1; b >= 0; b--) {
      const durasi = ukuranBlok[b];

      const kandidatHari = hari
        .filter((d) => (batas ? d <= batas.tanggal : true))
        .map((d) => ({ d, skor: skorHari(d) }))
        .sort((x, y) =>
          strategi === "terlambat"
            ? (x.d < y.d ? 1 : -1)
            : x.skor - y.skor || (x.d < y.d ? 1 : -1)
        );

      let dipilih: EventItem | null = null;
      for (const { d } of kandidatHari) {
        // dari belakang ke depan: langkah akhir mengambil slot paling akhir,
        // menyisakan ruang di hari yang sama untuk langkah sebelumnya
        let maksMulai = SELESAI_HARIAN_MENIT - durasi;
        if (batas && d === batas.tanggal) {
          maksMulai = Math.min(maksMulai, batas.menit - durasi);
        }
        maksMulai -= maksMulai % LANGKAH_GESER_MENIT;
        for (
          let mulai = maksMulai;
          mulai >= MULAI_HARIAN_MENIT;
          mulai -= LANGKAH_GESER_MENIT
        ) {
          const selesai = mulai + durasi;
          const cand: EventItem = {
            id: `slot-${task.id}-${i}-${b}`,
            judul: `${task.mataKuliah}: ${st.judul}`,
            kategori: "tugas",
            tanggal: d,
            mulaiMenit: mulai,
            selesaiMenit: selesai,
            lokasi: LOKASI_SLOT,
            status: "draf",
            sumber: "tugas",
            fleksibel: true,
          };
          if (cekKandidat(cand)) {
            dipilih = cand;
            break;
          }
        }
        if (dipilih) break;
      }

      if (dipilih) {
        blok.push(dipilih);
        working.push(dipilih);
        tertempatkan += durasi;
        if (
          !awalTerdini ||
          dipilih.tanggal < awalTerdini.tanggal ||
          (dipilih.tanggal === awalTerdini.tanggal &&
            dipilih.mulaiMenit < awalTerdini.menit)
        ) {
          awalTerdini = { tanggal: dipilih.tanggal, menit: dipilih.mulaiMenit };
        }
      } else {
        kurang += durasi;
      }
    }

    if (kurang > 0) {
      belumMuat.push({ langkahId: st.id, judul: st.judul, menitKurang: kurang });
    }
    if (awalTerdini) {
      batas = {
        tanggal: awalTerdini.tanggal,
        menit: awalTerdini.menit - profile.jedaMinMenit,
      };
    }
  }

  const menitKurang = Math.max(0, dibutuhkan - tertempatkan);
  const saran: string[] = [];
  if (menitKurang > 0) {
    const jamKurang = formatAngka(Number((menitKurang / 60).toFixed(1)));
    if (hari.length === 0) {
      saran.push(
        "Tidak ada hari kosong sebelum tenggat. Geser tenggat bila memungkinkan, atau pertimbangkan ulang kegiatan ini."
      );
    }
    saran.push(
      `Geser tenggat satu atau dua hari agar ${jamKurang} jam yang belum muat mendapat slot.`
    );
    saran.push(
      `Kurangi lingkup pekerjaan sekitar ${jamKurang} jam, atau perpendek estimasi langkah.`
    );
    saran.push(
      "Pertimbangkan ulang komitmen lain di minggu yang sama lewat simulasi dan kartu keputusan."
    );
  }

  blok.sort(
    (a, b) => (a.tanggal < b.tanggal ? -1 : a.tanggal > b.tanggal ? 1 : a.mulaiMenit - b.mulaiMenit)
  );

  return {
    blok,
    menitDibutuhkan: dibutuhkan,
    menitTertempatkan: tertempatkan,
    menitKurang,
    langkahBelumMuat: belumMuat.reverse(),
    muat: menitKurang === 0,
    saran,
  };
}
