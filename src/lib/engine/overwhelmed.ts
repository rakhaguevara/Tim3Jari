import type { CheckIn, CheckInLevel, LoadBand } from "./types";
import { addDays } from "./scheduler";
import { getLoadBand } from "./rules";

/** Tambahan poin dari check-in (asumsi awal PRD, dikalibrasi lewat uji coba). */
export const BONUS_CHECKIN: Record<CheckInLevel, number> = {
  lega: 0,
  lumayan_penuh: 8,
  kewalahan: 15,
};

export const LABEL_CHECKIN: Record<CheckInLevel, string> = {
  lega: "Lega",
  lumayan_penuh: "Lumayan penuh",
  kewalahan: "Kewalahan",
};

export interface PoinHarian {
  tanggal: string;
  skorBeban: number;
  bonus: number;
  poin: number;
  pita: LoadBand;
  checkIn: CheckInLevel | null;
}

/** P_d = min(100, S_d + c_d). Skor beban S_d tidak diubah. */
export function hitungPoin(
  tanggal: string,
  skorBeban: number,
  checkIn: CheckInLevel | null
): PoinHarian {
  const bonus = checkIn ? BONUS_CHECKIN[checkIn] : 0;
  const poin = Math.min(100, skorBeban + bonus);
  return {
    tanggal,
    skorBeban,
    bonus,
    poin,
    pita: getLoadBand(poin),
    checkIn,
  };
}

/** Jumlah hari berturut-turut (berakhir di `tanggal`) dengan check-in "kewalahan". */
export function hariKewalahanBerturut(
  checkIns: CheckIn[],
  tanggal: string
): number {
  const set = new Set(
    checkIns.filter((c) => c.tingkat === "kewalahan").map((c) => c.tanggal)
  );
  let n = 0;
  let d = tanggal;
  while (set.has(d)) {
    n += 1;
    d = addDays(d, -1);
  }
  return n;
}

export const NASIHAT: Record<LoadBand, string> = {
  ringan:
    "Harimu masih longgar. Langkah kecil yang konsisten lebih berarti daripada mengambil semuanya sekaligus.",
  padat:
    "Banyaknya tanggung jawab tidak otomatis membawa keberhasilan. Menjaga konsistensi lebih penting daripada memenuhi semuanya.",
  overload:
    "Hari ini terasa berat, dan itu wajar. Pilih satu hal terpenting dulu, sisanya boleh digeser.",
};

export const SARAN_KEWALAHAN_BERULANG =
  "Tiga hari terakhir kamu merasa kewalahan. Pertimbangkan mengurangi beban lewat penyusunan ulang jadwal atau simulasi kegiatan, dan ceritakan ke orang terdekat atau layanan konseling kampus.";

export const BATAS_HARI_KEWALAHAN = 3;
