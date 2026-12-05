import { describe, expect, it } from "vitest";
import { DEMO_PERSONAS, DEMO_WEEK_DATES, TODAY_DATE } from "@/lib/demo/personas";
import { POSTER_CONTOH, buatItemDariPoster, validasiPoster } from "@/lib/engine/poster";
import { planTaskSteps } from "@/lib/engine/scheduler";
import { calculateWeeklyScore } from "@/lib/engine/rules";
import { langkah } from "./helpers";

describe("alur demo: poster -> tenggat -> penyusunan jadwal, untuk tiap persona", () => {
  for (const persona of DEMO_PERSONAS) {
    it(`${persona.nama}: tenggat pengumpulan karya tersusun tanpa membuat hari overload`, () => {
      const valid = validasiPoster(POSTER_CONTOH);
      if (!valid.ok) throw new Error("contoh rusak");
      const pengumpulan = valid.data.tanggalPenting[1];
      const { tugas } = buatItemDariPoster(valid.data.namaAcara, "dok", [
        { tanggal: pengumpulan, peran: "tenggat" },
      ]);
      const task = tugas[0];
      const aktif = persona.acara.filter((e) => e.status === "aktif");
      const hasil = planTaskSteps({
        task,
        langkah: langkah([[1, 1.5], [1.5, 2.5], [0.5, 1]]),
        events: aktif,
        otherTasks: persona.tugas,
        profile: persona.profil,
        mulaiTanggal: TODAY_DATE,
      });
      const sesudah = calculateWeeklyScore(
        DEMO_WEEK_DATES,
        [...aktif, ...hasil.blok],
        persona.tugas,
        persona.profil
      ).weekly;
      const sebelum = calculateWeeklyScore(
        DEMO_WEEK_DATES,
        aktif,
        persona.tugas,
        persona.profil
      ).weekly;
      for (const h of hasil.blok) expect(h.tanggal < task.deadlineTanggal).toBe(true);
      // hari yang sudah overload sebelumnya tidak boleh menerima blok baru
      for (const h of sesudah.harian) {
        const awal = sebelum.harian.find((x) => x.tanggal === h.tanggal)!;
        if (h.pita === "overload") expect(awal.pita).toBe("overload");
      }
      expect(hasil.muat).toBe(true);
    });
  }
});
