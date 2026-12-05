"use client";

import React from "react";
import type { CheckInLevel, LoadBand } from "@/lib/engine/types";
import {
  LABEL_CHECKIN,
  NASIHAT,
  SARAN_KEWALAHAN_BERULANG,
  type PoinHarian,
} from "@/lib/engine/overwhelmed";
import { formatHariSaja, labelPita } from "@/lib/engine/rules";
import { AppButton, GlassCard } from "@/ui";

interface CheckInCardProps {
  hariIni: PoinHarian;
  pekan: PoinHarian[];
  hariKewalahan: number;
  onCheckIn: (tingkat: CheckInLevel) => void;
  onKurangiBeban: () => void;
}

const WARNA_PITA: Record<LoadBand, string> = {
  ringan: "bg-[#E3F3EA] text-[#124D31] border-[#1E7A4F]/25",
  padat: "bg-[#FFF0D1] text-[#5C3700] border-[#B4690E]/30",
  overload: "bg-[#FBE4E1] text-[#7A1812] border-[#B3261E]/30",
};

const PILIHAN: CheckInLevel[] = ["lega", "lumayan_penuh", "kewalahan"];

/** F17: poin overwhelmed harian, check-in satu ketukan, dan nasihat dari templat. */
export function CheckInCard({
  hariIni,
  pekan,
  hariKewalahan,
  onCheckIn,
  onKurangiBeban,
}: CheckInCardProps) {
  return (
    <GlassCard className="flex flex-col gap-3.5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-semibold text-[#131B2A]">
            Bagaimana perasaanmu hari ini?
          </h2>
          <p className="text-xs text-[#5B677D] mt-0.5">
            Check-in satu ketukan. Boleh dilewati, tanpa hukuman.
          </p>
        </div>
        <div
          className={`shrink-0 rounded-[14px] border px-3 py-1.5 text-center ${WARNA_PITA[hariIni.pita]}`}
        >
          <p className="text-[22px] font-semibold leading-none tnum">
            {hariIni.poin}
          </p>
          <p className="text-[11px] font-medium mt-0.5">
            {labelPita(hariIni.pita)}
          </p>
        </div>
      </div>

      <div
        role="group"
        aria-label="Check-in perasaan hari ini"
        className="grid grid-cols-3 gap-2"
      >
        {PILIHAN.map((p) => {
          const aktif = hariIni.checkIn === p;
          return (
            <button
              key={p}
              type="button"
              aria-pressed={aktif}
              onClick={() => onCheckIn(p)}
              className={`h-11 rounded-[12px] border text-sm font-medium transition-colors ${
                aktif
                  ? "bg-[#DCE7FC] border-[#2457D6] text-[#13317D]"
                  : "bg-white/85 border-[rgba(19,27,42,0.12)] text-[#131B2A] hover:bg-white"
              }`}
            >
              {LABEL_CHECKIN[p]}
            </button>
          );
        })}
      </div>

      <p className="text-xs text-[#445066] tnum">
        Poin = skor beban {hariIni.skorBeban}
        {hariIni.bonus > 0 ? ` + ${hariIni.bonus} dari check-in` : ""}
        {" "}= {hariIni.poin}
      </p>

      <p className="text-sm text-[#131B2A] leading-[1.5]">
        {NASIHAT[hariIni.pita]}
      </p>

      {hariKewalahan >= 3 && (
        <div
          role="status"
          className="rounded-[12px] bg-[#FBE4E1] text-[#7A1812] px-3.5 py-3 text-xs flex flex-col gap-2"
        >
          <p className="leading-[1.5]">{SARAN_KEWALAHAN_BERULANG}</p>
          <AppButton tone="glass" size="sm" onClick={onKurangiBeban}>
            Tinjau tugas dan kurangi beban
          </AppButton>
        </div>
      )}

      <ul className="grid grid-cols-7 gap-1.5" aria-label="Poin overwhelmed pekan ini">
        {pekan.map((p) => (
          <li
            key={p.tanggal}
            className={`rounded-[10px] border py-1.5 text-center ${WARNA_PITA[p.pita]}`}
          >
            <p className="text-[10px] font-medium">
              {formatHariSaja(p.tanggal).slice(0, 3)}
            </p>
            <p className="text-sm font-semibold tnum">{p.poin}</p>
            <p className="text-[10px] leading-tight">{labelPita(p.pita)}</p>
          </li>
        ))}
      </ul>
    </GlassCard>
  );
}
