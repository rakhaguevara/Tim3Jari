import type { ConflictItem, DailyScore, EventItem } from "@/lib/engine/types";

export function formatDurasiMenit(menit: number): string {
  if (menit <= 0) return "0 mnt";
  const jam = Math.floor(menit / 60);
  const sisa = menit % 60;
  if (jam === 0) return `${sisa} mnt`;
  if (sisa === 0) return `${jam} jam`;
  return `${jam} jam ${sisa} mnt`;
}

/** Semantic full-perimeter outline & UX load-cause metadata (no curved left-border slop) */
export function getEventOutlineMeta(
  ev: EventItem,
  dayScore: DailyScore | undefined,
  conflict: ConflictItem | undefined,
  maxDurInDay: number
): {
  cardClass: string;
  loadDriverLabel: string | null;
  driverTone: "alert" | "caution" | null;
} {
  if (ev.status === "draf") {
    return {
      cardClass:
        "bg-[#EFE9FD]/80 border-[1.5px] border-dashed border-[#6740D0]/55 hover:bg-[#EFE9FD] hover:border-[#6740D0]/85 transition-[background-color,border-color,box-shadow] duration-150",
      loadDriverLabel: null,
      driverTone: null,
    };
  }

  if (conflict?.level === "keras") {
    return {
      cardClass:
        "bg-[#FBE4E1]/42 backdrop-blur-md border-[1.5px] border-[#C9342B]/55 hover:bg-[#FBE4E1]/62 hover:border-[#C9342B]/85 shadow-subtle transition-[background-color,border-color,box-shadow,transform] duration-150 active:scale-[0.994]",
      loadDriverLabel: null,
      driverTone: "alert",
    };
  }

  if (conflict?.level === "lunak") {
    const isOverloadDay = dayScore?.pita === "overload";
    return {
      cardClass: isOverloadDay
        ? "bg-[#FBE4E1]/34 backdrop-blur-md border-[1.5px] border-[#C9342B]/50 hover:bg-[#FBE4E1]/54 hover:border-[#C9342B]/80 shadow-subtle transition-[background-color,border-color,box-shadow,transform] duration-150 active:scale-[0.994]"
        : "bg-[#FFF0D1]/46 backdrop-blur-md border-[1.5px] border-[#B4690E]/52 hover:bg-[#FFF0D1]/68 hover:border-[#B4690E]/80 shadow-subtle transition-[background-color,border-color,box-shadow,transform] duration-150 active:scale-[0.994]",
      loadDriverLabel: null,
      driverTone: isOverloadDay ? "alert" : "caution",
    };
  }

  const durasi = Math.max(0, ev.selesaiMenit - ev.mulaiMenit);
  const isFlexibleOrExtra =
    Boolean(ev.fleksibel) ||
    ev.kategori === "organisasi" ||
    ev.kategori === "kerja";
  const isLongestHeavy = durasi >= 120 && durasi === maxDurInDay;

  if (
    (dayScore?.pita === "overload" || dayScore?.pita === "padat") &&
    (isFlexibleOrExtra || isLongestHeavy)
  ) {
    const durText = formatDurasiMenit(durasi);
    if (dayScore.pita === "overload") {
      return {
        cardClass:
          "bg-[#FBE4E1]/32 backdrop-blur-md border-[1.5px] border-[#C9342B]/48 hover:bg-[#FBE4E1]/52 hover:border-[#C9342B]/78 shadow-subtle transition-[background-color,border-color,box-shadow,transform] duration-150 active:scale-[0.994]",
        loadDriverLabel: isFlexibleOrExtra
          ? `Pemicu beban berlebih · ${durText} · fleksibel`
          : `Pemicu beban berlebih · sesi ${durText}`,
        driverTone: "alert",
      };
    }

    return {
      cardClass:
        "bg-[#FFF0D1]/40 backdrop-blur-md border-[1.5px] border-[#B4690E]/48 hover:bg-[#FFF0D1]/62 hover:border-[#B4690E]/78 shadow-subtle transition-[background-color,border-color,box-shadow,transform] duration-150 active:scale-[0.994]",
      loadDriverLabel: isFlexibleOrExtra
        ? `Penyumbang padat · ${durText} · fleksibel`
        : `Sesi panjang · ${durText}`,
      driverTone: "caution",
    };
  }

  return {
    cardClass: "glass-subtle interactive-row",
    loadDriverLabel: null,
    driverTone: null,
  };
}
