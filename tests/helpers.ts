import type {
  CapacityProfile,
  EventItem,
  SubTaskItem,
  TaskItem,
} from "@/lib/engine/types";

export const PROFIL: CapacityProfile = {
  kapasitasJamPerHari: 8,
  jedaMinMenit: 30,
  tidurMinJam: 7,
  transitMenit: 30,
  zonaWaktu: "Asia/Jakarta",
};

export const MINGGU = [
  "2026-11-30",
  "2026-12-01",
  "2026-12-02",
  "2026-12-03",
  "2026-12-04",
  "2026-12-05",
  "2026-12-06",
];

let n = 0;
export function ev(
  tanggal: string,
  mulai: string,
  selesai: string,
  opsi: Partial<EventItem> = {}
): EventItem {
  const m = (s: string) => {
    const [h, mm] = s.split(".").map(Number);
    return h * 60 + (mm || 0);
  };
  n += 1;
  return {
    id: `e${n}`,
    judul: `Acara ${n}`,
    kategori: "kuliah",
    tanggal,
    mulaiMenit: m(mulai),
    selesaiMenit: m(selesai),
    lokasi: "Gd. A",
    status: "aktif",
    ...opsi,
  };
}

export function tugas(opsi: Partial<TaskItem> = {}): TaskItem {
  return {
    id: "t1",
    judul: "Tugas besar",
    mataKuliah: "Proyek",
    deadlineTanggal: "2026-12-05",
    deadlineJam: "23.59",
    estimasiJamMin: 4,
    estimasiJamMaks: 6,
    punyaSlotKerja: false,
    selesai: false,
    ...opsi,
  };
}

export function langkah(jam: Array<[number, number]>): SubTaskItem[] {
  return jam.map(([a, b], i) => ({
    id: `s${i}`,
    judul: `Langkah ${i + 1}`,
    estimasiJamMin: a,
    estimasiJamMaks: b,
  }));
}
