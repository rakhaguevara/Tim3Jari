import { describe, expect, it } from "vitest";
import {
  BLOK_MAKS_MENIT,
  BLOK_MIN_MENIT,
  addDays,
  bagiJadiBlok,
  dateRange,
  planTaskSteps,
  weekOf,
} from "@/lib/engine/scheduler";
import { calculateWeeklyScore, detectTimeConflicts } from "@/lib/engine/rules";
import type { EventItem, SubTaskItem, TaskItem } from "@/lib/engine/types";
import { PROFIL, ev, langkah, tugas } from "./helpers";

const MULAI = "2026-12-01";

/** Invarian PRD U10: tidak di luar kapasitas, tidak melampaui tenggat, tidak bentrok, blok 45 menit-3 jam. */
function periksaInvarian(
  task: TaskItem,
  events: EventItem[],
  blok: EventItem[],
  profile = PROFIL
) {
  const batas = addDays(task.deadlineTanggal, -1);
  for (const b of blok) {
    expect(b.tanggal <= batas).toBe(true);
    expect(b.tanggal >= MULAI).toBe(true);
    const dur = b.selesaiMenit - b.mulaiMenit;
    expect(dur).toBeGreaterThanOrEqual(BLOK_MIN_MENIT);
    expect(dur).toBeLessThanOrEqual(BLOK_MAKS_MENIT);
    expect(b.status).toBe("draf");
  }
  const semua = [...events, ...blok];
  const tanggal = [...new Set(blok.map((b) => b.tanggal))];
  for (const d of tanggal) {
    const hariIni = semua.filter((e) => e.tanggal === d);
    const jam = hariIni.reduce(
      (a, e) => a + (e.selesaiMenit - e.mulaiMenit) / 60,
      0
    );
    expect(jam).toBeLessThanOrEqual(profile.kapasitasJamPerHari);
    const { weekly } = calculateWeeklyScore([d], semua, [], profile);
    expect(weekly.harian[0].skor).toBeLessThan(75);
  }
  const konflik = detectTimeConflicts(
    semua,
    profile,
    dateRange(MULAI, task.deadlineTanggal)
  ).filter((c) => c.eventIds.some((id) => blok.some((b) => b.id === id)));
  expect(konflik).toHaveLength(0);
}

function kasus(
  nama: string,
  task: TaskItem,
  steps: SubTaskItem[],
  events: EventItem[],
  harapMuat: boolean
) {
  it(nama, () => {
    const hasil = planTaskSteps({
      task,
      langkah: steps,
      events,
      profile: PROFIL,
      mulaiTanggal: MULAI,
    });
    periksaInvarian(task, events, hasil.blok);
    expect(hasil.muat).toBe(harapMuat);
    if (hasil.muat) {
      expect(hasil.menitKurang).toBe(0);
      expect(hasil.saran).toHaveLength(0);
    } else {
      expect(hasil.menitKurang).toBeGreaterThan(0);
      expect(hasil.saran.length).toBeGreaterThan(0);
      expect(hasil.langkahBelumMuat.length).toBeGreaterThan(0);
    }
  });
}

describe("penyusunan jadwal F10 (10 kasus)", () => {
  kasus(
    "1. tiga langkah, kalender kosong",
    tugas(),
    langkah([[1, 1.5], [1.5, 2.5], [0.5, 1]]),
    [],
    true
  );
  kasus(
    "2. satu langkah panjang dibagi blok",
    tugas(),
    langkah([[6, 8]]),
    [],
    true
  );
  kasus(
    "3. kalender cukup padat tetapi masih muat",
    tugas({ deadlineTanggal: "2026-12-06" }),
    langkah([[2, 3], [2, 3]]),
    [
      ev("2026-12-01", "08.00", "14.00"),
      ev("2026-12-02", "08.00", "13.00"),
      ev("2026-12-03", "09.00", "12.00"),
    ],
    true
  );
  kasus(
    "4. tenggat besok: tidak ada hari penyangga, tidak dipaksa",
    tugas({ deadlineTanggal: "2026-12-02" }),
    langkah([[1, 2]]),
    [ev("2026-12-01", "08.00", "10.00")],
    true
  );
  kasus(
    "5. pekerjaan melebihi kapasitas semua hari",
    tugas({ deadlineTanggal: "2026-12-03" }),
    langkah([[10, 12], [10, 12]]),
    [],
    false
  );
  kasus(
    "6. hari penuh oleh kuliah",
    tugas({ deadlineTanggal: "2026-12-03" }),
    langkah([[3, 4]]),
    [
      ev("2026-12-01", "08.00", "18.00"),
      ev("2026-12-02", "08.00", "18.00"),
    ],
    false
  );
  kasus(
    "7. langkah kecil 30 menit dibulatkan ke blok minimum",
    tugas(),
    langkah([[0.5, 0.5]]),
    [],
    true
  );
  kasus(
    "8. banyak langkah pendek",
    tugas({ deadlineTanggal: "2026-12-06" }),
    langkah([[1, 1], [1, 1], [1, 1], [1, 1], [1, 1]]),
    [ev("2026-12-02", "10.00", "15.00")],
    true
  );
  kasus(
    "9. jeda dan lokasi berbeda dihormati",
    tugas(),
    langkah([[1, 2], [1, 2]]),
    [
      ev("2026-12-01", "08.00", "12.00", { lokasi: "Gd. A" }),
      ev("2026-12-01", "13.00", "17.00", { lokasi: "Gd. B" }),
      ev("2026-12-02", "08.00", "17.00", { lokasi: "Gd. B" }),
    ],
    true
  );
  kasus(
    "10. tenggat hari ini: tidak ada hari tersedia",
    tugas({ deadlineTanggal: MULAI }),
    langkah([[1, 1]]),
    [],
    false
  );

  it("urutan langkah terjaga: langkah awal selesai sebelum langkah akhir mulai", () => {
    const steps = langkah([[1, 1], [1, 1], [1, 1]]);
    const hasil = planTaskSteps({
      task: tugas({ deadlineTanggal: "2026-12-06" }),
      langkah: steps,
      events: [],
      profile: PROFIL,
      mulaiTanggal: MULAI,
    });
    const akhir = (i: number) =>
      hasil.blok.filter((b) => b.id.startsWith(`slot-t1-${i}-`));
    for (let i = 0; i < 2; i++) {
      const a = akhir(i)[0];
      const b = akhir(i + 1)[0];
      const kunciA = a.tanggal + String(a.selesaiMenit).padStart(4, "0");
      const kunciB = b.tanggal + String(b.mulaiMenit).padStart(4, "0");
      expect(kunciA <= kunciB).toBe(true);
    }
  });

  it("tidak mengubah kalender asli", () => {
    const events = [ev("2026-12-02", "09.00", "11.00")];
    const salinan = JSON.stringify(events);
    planTaskSteps({
      task: tugas(),
      langkah: langkah([[1, 2]]),
      events,
      profile: PROFIL,
      mulaiTanggal: MULAI,
    });
    expect(JSON.stringify(events)).toBe(salinan);
  });
});

describe("pembagian blok dan tanggal", () => {
  it("blok 45 menit sampai 3 jam", () => {
    for (const total of [15, 30, 45, 60, 90, 180, 181, 240, 480]) {
      const blok = bagiJadiBlok(total);
      for (const b of blok) {
        expect(b).toBeGreaterThanOrEqual(BLOK_MIN_MENIT);
        expect(b).toBeLessThanOrEqual(BLOK_MAKS_MENIT);
      }
      expect(blok.reduce((a, b) => a + b, 0)).toBeGreaterThanOrEqual(
        Math.min(total, BLOK_MIN_MENIT)
      );
    }
  });
  it("weekOf dan dateRange", () => {
    expect(weekOf("2026-12-04")[0]).toBe("2026-11-30");
    expect(weekOf("2026-12-06")[6]).toBe("2026-12-06");
    expect(dateRange("2026-12-01", "2026-12-03")).toHaveLength(3);
    expect(dateRange("2026-12-03", "2026-12-01")).toHaveLength(0);
  });
});
