import { describe, expect, it } from "vitest";
import { detectTimeConflicts } from "@/lib/engine/rules";
import { MINGGU, PROFIL, ev } from "./helpers";

const HARI = "2026-12-02";

describe("bentrok keras (irisan waktu)", () => {
  const irisan: Array<[string, string, string, string]> = [
    ["09.00", "11.00", "10.00", "12.00"],
    ["09.00", "11.00", "08.00", "09.30"],
    ["09.00", "11.00", "09.00", "11.00"],
    ["09.00", "12.00", "10.00", "11.00"],
    ["10.00", "11.00", "09.00", "12.00"],
    ["13.00", "15.00", "14.59", "16.00"],
    ["08.00", "10.00", "09.59", "10.30"],
    ["19.00", "21.00", "20.00", "22.00"],
    ["07.00", "09.00", "08.00", "08.30"],
    ["15.00", "17.00", "16.00", "18.00"],
  ];
  irisan.forEach(([a1, a2, b1, b2], i) => {
    it(`kasus irisan ${i + 1} terdeteksi dan menyebut nama acara`, () => {
      const a = ev(HARI, a1, a2, { judul: "Rapat A" });
      const b = ev(HARI, b1, b2, { judul: "Kuliah B" });
      const hasil = detectTimeConflicts([a, b], PROFIL, MINGGU).filter(
        (c) => c.level === "keras"
      );
      expect(hasil).toHaveLength(1);
      expect(hasil[0].judulTerkait.sort()).toEqual(["Kuliah B", "Rapat A"]);
    });
  });

  it("acara yang hanya bersentuhan (selesai = mulai) bukan bentrok keras", () => {
    const hasil = detectTimeConflicts(
      [ev(HARI, "09.00", "10.00"), ev(HARI, "10.00", "11.00")],
      PROFIL,
      MINGGU
    );
    expect(hasil.filter((c) => c.level === "keras")).toHaveLength(0);
  });

  it("acara di hari berbeda tidak bentrok", () => {
    const hasil = detectTimeConflicts(
      [ev("2026-12-01", "09.00", "11.00"), ev(HARI, "09.00", "11.00")],
      PROFIL,
      MINGGU
    );
    expect(hasil.filter((c) => c.level === "keras")).toHaveLength(0);
  });
});

describe("bentrok lunak", () => {
  it("jeda 20 menit di lokasi sama < 30 menit ditandai", () => {
    const hasil = detectTimeConflicts(
      [ev(HARI, "09.00", "10.00"), ev(HARI, "10.20", "11.00")],
      PROFIL,
      MINGGU
    );
    const lunak = hasil.filter((c) => c.subtipe === "jeda_kurang");
    expect(lunak).toHaveLength(1);
    expect(lunak[0].jedaMenit).toBe(20);
  });

  it("jeda tepat 30 menit di lokasi sama aman", () => {
    const hasil = detectTimeConflicts(
      [ev(HARI, "09.00", "10.00"), ev(HARI, "10.30", "11.00")],
      PROFIL,
      MINGGU
    );
    expect(hasil.filter((c) => c.subtipe === "jeda_kurang")).toHaveLength(0);
  });

  const lokasiBeda: Array<[string, number]> = [
    ["10.20", 1],
    ["10.45", 1],
    ["10.59", 1],
    ["11.00", 0],
    ["11.30", 0],
  ];
  lokasiBeda.forEach(([mulai, jumlah]) => {
    it(`lokasi berbeda: selesai 10.00 lalu mulai ${mulai} -> ${jumlah} bentrok lunak (butuh 60 menit)`, () => {
      const hasil = detectTimeConflicts(
        [
          ev(HARI, "09.00", "10.00", { lokasi: "Gd. A" }),
          ev(HARI, mulai, "13.00", { lokasi: "Gd. B" }),
        ],
        PROFIL,
        MINGGU
      );
      expect(hasil.filter((c) => c.subtipe === "jeda_kurang")).toHaveLength(
        jumlah
      );
    });
  });

  it("istirahat malam 7,5 jam ditandai dengan jeda terhitung", () => {
    const hasil = detectTimeConflicts(
      [ev("2026-12-02", "19.00", "22.00"), ev("2026-12-03", "05.30", "08.00")],
      PROFIL,
      MINGGU
    );
    const rest = hasil.filter((c) => c.subtipe === "potong_istirahat");
    expect(rest).toHaveLength(1);
    expect(rest[0].jedaMenit).toBe(450);
  });
});

describe("istirahat malam", () => {
  // batas: tidur 7 jam + 1 jam persiapan = 8 jam
  const kasus: Array<[string, string]> = [
    ["21.00", "07.00"],
    ["22.00", "07.00"],
    ["23.00", "07.00"],
    ["23.30", "07.00"],
    ["22.00", "05.00"],
    ["20.00", "04.00"],
    ["22.00", "06.00"],
    ["23.59", "08.00"],
  ];
  kasus.forEach(([selesai, mulai], i) => {
    it(`kasus istirahat ${i + 1}: selesai ${selesai}, esok mulai ${mulai}`, () => {
      const hasil = detectTimeConflicts(
        [ev("2026-12-02", "18.00", selesai), ev("2026-12-03", mulai, "10.00")],
        PROFIL,
        MINGGU
      );
      const rest = hasil.filter((c) => c.subtipe === "potong_istirahat");
      const [sh, sm] = selesai.split(".").map(Number);
      const [mh, mm] = mulai.split(".").map(Number);
      const istirahat = 1440 - (sh * 60 + sm) + (mh * 60 + mm);
      expect(rest.length).toBe(istirahat < 480 ? 1 : 0);
    });
  });
});
