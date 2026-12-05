import { describe, expect, it } from "vitest";
import {
  calculateWeeklyScore,
  getLoadBand,
  simulateDraft,
} from "@/lib/engine/rules";
import { MINGGU, PROFIL, ev, tugas } from "./helpers";

describe("skor beban harian", () => {
  it("hari kosong berskor 0 (ringan)", () => {
    const { weekly } = calculateWeeklyScore(MINGGU, [], [], PROFIL);
    expect(weekly.harian.every((h) => h.skor === 0)).toBe(true);
    expect(weekly.skor).toBe(0);
  });

  it("R = jam terikat / K dan bobot 70", () => {
    const e = [ev("2026-12-01", "08.00", "12.00")]; // 4 jam / 8
    const { weekly } = calculateWeeklyScore(MINGGU, e, [], PROFIL);
    const hari = weekly.harian[1];
    expect(hari.rincian.R).toBe(0.5);
    expect(hari.skor).toBe(35);
    expect(hari.pita).toBe("ringan");
  });

  it("mengubah kapasitas K mengubah skor", () => {
    const e = [ev("2026-12-01", "08.00", "12.00")];
    const k4 = { ...PROFIL, kapasitasJamPerHari: 4 };
    const a = calculateWeeklyScore(MINGGU, e, [], PROFIL).weekly.harian[1].skor;
    const b = calculateWeeklyScore(MINGGU, e, [], k4).weekly.harian[1].skor;
    expect(b).toBeGreaterThan(a);
  });

  it("skor dibatasi 100", () => {
    const e = [ev("2026-12-01", "06.00", "22.00")];
    const { weekly } = calculateWeeklyScore(MINGGU, e, [], PROFIL);
    expect(weekly.harian[1].skor).toBe(100);
  });

  it("Q: tugas deadline 48 jam tanpa slot menambah 10 poin per 2 tugas", () => {
    const t = [
      tugas({ id: "a", deadlineTanggal: "2026-12-02" }),
      tugas({ id: "b", deadlineTanggal: "2026-12-03" }),
    ];
    const { weekly } = calculateWeeklyScore(MINGGU, [], t, PROFIL);
    expect(weekly.harian[1].rincian.Q).toBe(1);
    expect(weekly.harian[1].skor).toBe(10);
  });

  it("kategori: <50 ringan, 50-74 padat, >=75 overload", () => {
    expect(getLoadBand(49)).toBe("ringan");
    expect(getLoadBand(50)).toBe("padat");
    expect(getLoadBand(74)).toBe("padat");
    expect(getLoadBand(75)).toBe("overload");
  });
});

describe("skor mingguan dan status rawan", () => {
  it("W = 0,5 * rata-rata + 0,5 * maksimum", () => {
    const e = [ev("2026-12-01", "08.00", "16.00")]; // R=1 -> 70
    const { weekly } = calculateWeeklyScore(MINGGU, e, [], PROFIL);
    expect(weekly.maksimum).toBe(70);
    expect(weekly.skor).toBe(Math.round(0.5 * (70 / 7) + 0.5 * 70));
  });

  it("rawan bila tiga hari berturut-turut padat", () => {
    const e = ["2026-12-01", "2026-12-02", "2026-12-03"].map((d) =>
      ev(d, "08.00", "15.00")
    );
    const { weekly } = calculateWeeklyScore(MINGGU, e, [], PROFIL);
    expect(weekly.harian.slice(1, 4).every((h) => h.pita === "padat")).toBe(true);
    expect(weekly.isRawan).toBe(true);
  });
});

describe("aturan keputusan", () => {
  it("aman bila muat tanpa bentrok", () => {
    const sim = simulateDraft(
      [],
      [ev("2026-12-02", "10.00", "11.00", { status: "draf" })],
      [],
      PROFIL,
      MINGGU
    );
    expect(sim.keputusan).toBe("aman");
  });

  it("bisa dengan syarat bila ada bentrok lunak baru", () => {
    const sim = simulateDraft(
      [ev("2026-12-02", "09.00", "10.00")],
      [ev("2026-12-02", "10.10", "11.00", { status: "draf" })],
      [],
      PROFIL,
      MINGGU
    );
    expect(sim.keputusan).not.toBe("aman");
    expect(sim.konflikBaru.some((c) => c.level === "lunak")).toBe(true);
  });

  it("draf tidak mengubah kalender asli", () => {
    const asli = [ev("2026-12-02", "09.00", "10.00")];
    const salinan = JSON.stringify(asli);
    simulateDraft(
      asli,
      [ev("2026-12-02", "09.30", "11.00", { status: "draf" })],
      [],
      PROFIL,
      MINGGU
    );
    expect(JSON.stringify(asli)).toBe(salinan);
  });
});
