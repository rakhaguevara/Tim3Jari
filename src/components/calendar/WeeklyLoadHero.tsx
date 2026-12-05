"use client";

import React from "react";
import { AlertCircle, CheckCircle2, ChevronRight } from "lucide-react";
import type { WeeklyScore } from "@/lib/engine/types";
import { labelPita } from "@/lib/engine/rules";
import { GlassCard, HatchedProgressBar, LoadBadge } from "@/ui";

interface WeeklyLoadHeroProps {
  weeklyScore: WeeklyScore;
  totalJamKosong: number;
  totalKapasitasMinggu: number;
  hariPadatCount: number;
  conflictCount: number;
  onOpenWorkload: () => void;
  onFilterPadat: () => void;
  onFilterBentrok: () => void;
}

/** Hero Angka Besar + Seamless Hatched Progress Bar + 3-Up Interactive Frosted Mini Tiles */
export function WeeklyLoadHero({
  weeklyScore,
  totalJamKosong,
  totalKapasitasMinggu,
  hariPadatCount,
  conflictCount,
  onOpenWorkload,
  onFilterPadat,
  onFilterBentrok,
}: WeeklyLoadHeroProps) {
  const weeklyTone =
    weeklyScore.pita === "overload"
      ? "alert"
      : weeklyScore.pita === "padat"
      ? "caution"
      : "accent";

  const ruangKosongPct = Math.round(
    (totalJamKosong / Math.max(1, totalKapasitasMinggu)) * 100
  );
  const hariPadatPct = Math.round((hariPadatCount / 7) * 100);

  return (
    <GlassCard variant="hero" padding="lg" className="flex flex-col gap-5">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5">
        <div className="flex-1 min-w-0 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-[#5B677D]">
              Ringkasan beban pekan ini
            </span>
            <button
              type="button"
              onClick={onOpenWorkload}
              className="inline-flex items-center gap-1 rounded-full glass-pill px-3 py-1 text-xs font-medium text-[#13317D] hover:bg-white/95 hover:border-[#2457D6]/28 transition-colors"
            >
              <span>Lihat analisis</span>
              <ChevronRight
                className="w-3.5 h-3.5 text-[#2457D6]"
                strokeWidth={1.6}
              />
            </button>
          </div>

          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="text-[44px] sm:text-[52px] font-semibold leading-none tracking-[-0.03em] text-[#131B2A] tnum">
              {weeklyScore.skor}
            </span>
            <span className="text-sm text-[#5B677D] tnum font-medium">
              / 100
            </span>
            <div className="ml-0.5">
              <LoadBadge skor={weeklyScore.skor} pita={weeklyScore.pita} />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <HatchedProgressBar
              percent={weeklyScore.skor}
              tone={weeklyTone}
              height="lg"
              thresholds={[50, 75]}
              label={`Skor beban minggu ${weeklyScore.skor} dari 100`}
            />
            <div className="flex items-center justify-between text-xs text-[#5B677D] tnum">
              <span>
                {labelPita(weeklyScore.pita)} · puncak hari{" "}
                <span className="font-semibold text-[#131B2A]">
                  {weeklyScore.maksimum}
                </span>
              </span>
              <span>Padat 50 · Berlebih 75</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5 lg:w-[420px] shrink-0">
          <button
            type="button"
            onClick={onOpenWorkload}
            className="group rounded-[16px] glass-subtle interactive-tile p-3 sm:p-3.5 text-left flex flex-col justify-between gap-2.5"
          >
            <div className="flex items-center justify-between gap-1">
              <span className="text-xs text-[#5B677D] leading-tight">
                Ruang kosong
              </span>
              <ChevronRight
                className="w-3.5 h-3.5 text-[#5B677D] opacity-0 -translate-x-0.5 group-hover:opacity-100 group-hover:translate-x-0 group-hover:text-[#2457D6] transition-[opacity,transform,color] shrink-0"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </div>
            <div className="flex items-baseline gap-1 tnum">
              <span className="text-base sm:text-lg font-semibold text-[#131B2A] leading-none">
                {totalJamKosong}
              </span>
              <span className="text-xs text-[#5B677D]">
                / {totalKapasitasMinggu}j
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#131B2A]/[0.08] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#2457D6] transition-[width] duration-300"
                style={{ width: `${ruangKosongPct}%` }}
              />
            </div>
          </button>

          <button
            type="button"
            onClick={onFilterPadat}
            className="group rounded-[16px] glass-subtle interactive-tile p-3 sm:p-3.5 text-left flex flex-col justify-between gap-2.5"
          >
            <div className="flex items-center justify-between gap-1">
              <span className="text-xs text-[#5B677D] leading-tight">
                Hari padat
              </span>
              <ChevronRight
                className="w-3.5 h-3.5 text-[#5B677D] opacity-0 -translate-x-0.5 group-hover:opacity-100 group-hover:translate-x-0 group-hover:text-[#2457D6] transition-[opacity,transform,color] shrink-0"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </div>
            <div className="flex items-baseline gap-1 tnum">
              <span className="text-base sm:text-lg font-semibold text-[#131B2A] leading-none">
                {hariPadatCount}
              </span>
              <span className="text-xs text-[#5B677D]">/ 7 hr</span>
            </div>
            {hariPadatCount === 0 ? (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#124D31] leading-none">
                <CheckCircle2
                  className="w-3.5 h-3.5 text-[#1E7A4F] shrink-0"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span className="truncate">Longgar</span>
              </span>
            ) : (
              <div className="h-1.5 w-full rounded-full bg-[#131B2A]/[0.08] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-[width] duration-300 ${
                    weeklyScore.jumlahOverload > 0
                      ? "bg-[#C9342B]"
                      : "bg-[#B4690E]"
                  }`}
                  style={{ width: `${hariPadatPct}%` }}
                />
              </div>
            )}
          </button>

          <button
            type="button"
            onClick={onFilterBentrok}
            className="group rounded-[16px] glass-subtle interactive-tile p-3 sm:p-3.5 text-left flex flex-col justify-between gap-2.5"
          >
            <div className="flex items-center justify-between gap-1">
              <span className="text-xs text-[#5B677D] leading-tight">
                Bentrok
              </span>
              <ChevronRight
                className="w-3.5 h-3.5 text-[#5B677D] opacity-0 -translate-x-0.5 group-hover:opacity-100 group-hover:translate-x-0 group-hover:text-[#2457D6] transition-[opacity,transform,color] shrink-0"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </div>
            <div className="flex items-baseline gap-1 tnum">
              <span
                className={`text-base sm:text-lg font-semibold leading-none ${
                  conflictCount > 0 ? "text-[#7A1812]" : "text-[#131B2A]"
                }`}
              >
                {conflictCount}
              </span>
              <span className="text-xs text-[#5B677D]">kasus</span>
            </div>
            {conflictCount > 0 ? (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#7A1812] leading-none">
                <AlertCircle
                  className="w-3.5 h-3.5 text-[#C9342B] shrink-0"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span className="truncate">Perlu cek</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#124D31] leading-none">
                <CheckCircle2
                  className="w-3.5 h-3.5 text-[#1E7A4F] shrink-0"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span className="truncate">Aman</span>
              </span>
            )}
          </button>
        </div>
      </div>
    </GlassCard>
  );
}
