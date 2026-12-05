import type {
  AlternativeSlot,
  CapacityProfile,
  ConflictItem,
  DailyScore,
  DecisionType,
  EventItem,
  LoadBand,
  SimulationResult,
  StructuredReason,
  TaskItem,
  WeeklyScore,
} from "./types";

export const HARI_SINGKAT = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"] as const;
export const HARI_PANJANG = [
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
  "Minggu",
] as const;

export const BULAN_SINGKAT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
] as const;

/** Format number cleanly in Indonesian decimal comma style (e.g. 1.5 -> "1,5", 2.0 -> "2") */
export function formatAngka(n: number): string {
  const fixed = Number.isInteger(n) ? String(n) : String(Number(n.toFixed(1)));
  return fixed.replace(".", ",");
}

/** Format minutes from midnight to 24h dot format per DESIGN-PWA.md (e.g. "19.00") */
export function formatJam(menit: number): string {
  const clamped = ((menit % 1440) + 1440) % 1440;
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, "0")}.${String(m).padStart(2, "0")}`;
}

export function getDayIndexMon0(dateStr: string): number {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const jsDay = dt.getUTCDay(); // 0=Sun..6=Sat
  return jsDay === 0 ? 6 : jsDay - 1;
}

export function formatTanggalPendek(dateStr: string): string {
  const [, m, d] = dateStr.split("-").map(Number);
  const idx = getDayIndexMon0(dateStr);
  return `${HARI_PANJANG[idx]}, ${d} ${BULAN_SINGKAT[m - 1]}`;
}

export function formatHariSaja(dateStr: string): string {
  return HARI_PANJANG[getDayIndexMon0(dateStr)];
}

export function diffDays(fromDate: string, toDate: string): number {
  const [y1, m1, d1] = fromDate.split("-").map(Number);
  const [y2, m2, d2] = toDate.split("-").map(Number);
  const t1 = Date.UTC(y1, m1 - 1, d1);
  const t2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((t2 - t1) / 86_400_000);
}

export function getLoadBand(skor: number): LoadBand {
  if (skor < 50) return "ringan";
  if (skor < 75) return "padat";
  return "overload";
}

export function labelPita(pita: LoadBand): string {
  if (pita === "ringan") return "Ringan";
  if (pita === "padat") return "Padat";
  return "Overload";
}

/**
 * Detect hard & soft conflicts deterministically on a list of events.
 * Pure function — no side effects, no system clock.
 */
export function detectTimeConflicts(
  events: EventItem[],
  profile: CapacityProfile,
  weekDates: string[]
): ConflictItem[] {
  const conflicts: ConflictItem[] = [];
  const byDay = new Map<string, EventItem[]>();

  for (const date of weekDates) {
    byDay.set(date, []);
  }
  for (const ev of events) {
    const arr = byDay.get(ev.tanggal);
    if (arr) arr.push(ev);
    else byDay.set(ev.tanggal, [ev]);
  }

  for (const [tanggal, dayEvents] of byDay.entries()) {
    const sorted = [...dayEvents].sort(
      (a, b) => a.mulaiMenit - b.mulaiMenit || a.selesaiMenit - b.selesaiMenit
    );

    // 1. Hard conflicts (all overlapping pairs)
    for (let i = 0; i < sorted.length; i++) {
      for (let j = i + 1; j < sorted.length; j++) {
        const a = sorted[i];
        const b = sorted[j];
        if (a.mulaiMenit < b.selesaiMenit && b.mulaiMenit < a.selesaiMenit) {
          conflicts.push({
            id: `hard-${a.id}-${b.id}`,
            level: "keras",
            subtipe: "irisan_waktu",
            tanggal,
            eventIds: [a.id, b.id],
            judulTerkait: [a.judul, b.judul],
            pesan: `"${a.judul}" (${formatJam(a.mulaiMenit)}–${formatJam(
              a.selesaiMenit
            )}) bertabrakan dengan "${b.judul}" (${formatJam(
              b.mulaiMenit
            )}–${formatJam(b.selesaiMenit)}).`,
          });
        }
      }
    }

    // 2. Soft conflicts: insufficient gap between consecutive non-overlapping events
    for (let i = 0; i < sorted.length - 1; i++) {
      const a = sorted[i];
      const b = sorted[i + 1];
      if (b.mulaiMenit >= a.selesaiMenit) {
        const gap = b.mulaiMenit - a.selesaiMenit;
        const bedaLokasi =
          a.lokasi.trim() !== "" &&
          b.lokasi.trim() !== "" &&
          a.lokasi.trim().toLowerCase() !== b.lokasi.trim().toLowerCase();
        const butuhJeda =
          profile.jedaMinMenit + (bedaLokasi ? profile.transitMenit : 0);

        if (gap < butuhJeda) {
          conflicts.push({
            id: `soft-gap-${a.id}-${b.id}`,
            level: "lunak",
            subtipe: "jeda_kurang",
            tanggal,
            eventIds: [a.id, b.id],
            judulTerkait: [a.judul, b.judul],
            jedaMenit: gap,
            pesan: bedaLokasi
              ? `Jeda antara "${a.judul}" dan "${b.judul}" hanya ${gap} menit (butuh ${butuhJeda} menit termasuk transit).`
              : `Jeda antara "${a.judul}" dan "${b.judul}" hanya ${gap} menit (minimum ${profile.jedaMinMenit} menit).`,
          });
        }
      }
    }
  }

  // 3. Soft conflicts: overnight rest cut between day d and day d+1
  for (let i = 0; i < weekDates.length - 1; i++) {
    const d1 = weekDates[i];
    const d2 = weekDates[i + 1];
    const ev1 = (byDay.get(d1) ?? []).sort(
      (a, b) => a.selesaiMenit - b.selesaiMenit
    );
    const ev2 = (byDay.get(d2) ?? []).sort(
      (a, b) => a.mulaiMenit - b.mulaiMenit
    );

    if (ev1.length > 0 && ev2.length > 0) {
      const lastToday = ev1[ev1.length - 1];
      const firstTomorrow = ev2[0];
      const restMinutes = 1440 - lastToday.selesaiMenit + firstTomorrow.mulaiMenit;
      const requiredRest = (profile.tidurMinJam + 1) * 60;

      if (restMinutes < requiredRest) {
        const restHours = (restMinutes / 60).toFixed(1).replace(".", ",");
        conflicts.push({
          id: `soft-rest-${lastToday.id}-${firstTomorrow.id}`,
          level: "lunak",
          subtipe: "potong_istirahat",
          tanggal: d1,
          eventIds: [lastToday.id, firstTomorrow.id],
          judulTerkait: [lastToday.judul, firstTomorrow.judul],
          jedaMenit: restMinutes,
          pesan: `"${lastToday.judul}" selesai ${formatJam(
            lastToday.selesaiMenit
          )} sehingga waktu istirahat sebelum "${firstTomorrow.judul}" (${formatJam(
            firstTomorrow.mulaiMenit
          )}) hanya ${restHours} jam.`,
        });
      }
    }
  }

  return conflicts;
}

/** Calculate daily score S_d per PRD: min(100, 70*R + 10*J + 10*M + 10*Q) */
export function calculateDailyScore(
  tanggal: string,
  events: EventItem[],
  tasks: TaskItem[],
  profile: CapacityProfile,
  timeConflicts: ConflictItem[]
): DailyScore {
  const dayEvents = events
    .filter((e) => e.tanggal === tanggal)
    .sort((a, b) => a.mulaiMenit - b.mulaiMenit);

  let jamTerikat = 0;
  let jamTugas = 0;
  let perpindahanLokasi = 0;

  for (let i = 0; i < dayEvents.length; i++) {
    const ev = dayEvents[i];
    const durJam = Math.max(0, (ev.selesaiMenit - ev.mulaiMenit) / 60);
    if (ev.kategori === "tugas") {
      jamTugas += durJam;
    } else {
      jamTerikat += durJam;
    }
    if (i > 0) {
      const prev = dayEvents[i - 1];
      if (
        prev.lokasi.trim() !== "" &&
        ev.lokasi.trim() !== "" &&
        prev.lokasi.trim().toLowerCase() !== ev.lokasi.trim().toLowerCase()
      ) {
        perpindahanLokasi += 1;
      }
    }
  }

  const jamTransit = (perpindahanLokasi * profile.transitMenit) / 60;
  const K = Math.max(1, profile.kapasitasJamPerHari);
  const R = (jamTerikat + jamTugas + jamTransit) / K;

  const tightGaps = timeConflicts.filter(
    (c) => c.tanggal === tanggal && c.subtipe === "jeda_kurang"
  ).length;
  const J = Math.min(1, tightGaps / 3);

  const hasOvernightCut = timeConflicts.some(
    (c) => c.tanggal === tanggal && c.subtipe === "potong_istirahat"
  );
  const M = hasOvernightCut ? 1 : 0;

  // Urgent unscheduled tasks due within 48h (0..2 days from tanggal)
  const urgentTasks = tasks.filter((t) => {
    if (t.selesai || t.punyaSlotKerja) return false;
    const d = diffDays(tanggal, t.deadlineTanggal);
    return d >= 0 && d <= 2;
  }).length;
  const Q = Math.min(1, urgentTasks / 2);

  const poinREksak = Number((70 * R).toFixed(1));
  const poinJEksak = Number((10 * J).toFixed(1));
  const poinMEksak = Number((10 * M).toFixed(1));
  const poinQEksak = Number((10 * Q).toFixed(1));
  const totalSebelumCap = Number(
    (poinREksak + poinJEksak + poinMEksak + poinQEksak).toFixed(1)
  );
  const poinR = Math.round(poinREksak);
  const poinJ = Math.round(poinJEksak);
  const poinM = Math.round(poinMEksak);
  const poinQ = Math.round(poinQEksak);
  const skor = Math.min(100, Math.round(totalSebelumCap));
  const totalTerpakai = jamTerikat + jamTugas + jamTransit;
  const jamKosong = Math.max(0, Number((K - totalTerpakai).toFixed(1)));

  return {
    tanggal,
    skor,
    pita: getLoadBand(skor),
    jamTerikat: Number(jamTerikat.toFixed(1)),
    jamTugas: Number(jamTugas.toFixed(1)),
    jamTransit: Number(jamTransit.toFixed(1)),
    jamKosong,
    rincian: {
      R: Number(R.toFixed(2)),
      J: Number(J.toFixed(2)),
      M,
      Q: Number(Q.toFixed(2)),
      poinR,
      poinJ,
      poinM,
      poinQ,
      poinREksak,
      poinJEksak,
      poinMEksak,
      poinQEksak,
      totalSebelumCap,
      jumlahJedaKurang: tightGaps,
      jumlahTugasMendesak: urgentTasks,
      jumlahPerpindahanLokasi: perpindahanLokasi,
    },
  };
}

/** Calculate Weekly Score W = 0.5 * mean(S_d) + 0.5 * max(S_d) */
export function calculateWeeklyScore(
  weekDates: string[],
  events: EventItem[],
  tasks: TaskItem[],
  profile: CapacityProfile
): { weekly: WeeklyScore; conflicts: ConflictItem[] } {
  const timeConflicts = detectTimeConflicts(events, profile, weekDates);
  const harian = weekDates.map((tgl) =>
    calculateDailyScore(tgl, events, tasks, profile, timeConflicts)
  );

  const sum = harian.reduce((acc, d) => acc + d.skor, 0);
  const rataRataExact = harian.length > 0 ? sum / harian.length : 0;
  const rataRata = Number(rataRataExact.toFixed(1));
  const maksimum = harian.reduce((mx, d) => Math.max(mx, d.skor), 0);
  const skor = Math.min(100, Math.round(0.5 * rataRata + 0.5 * maksimum));

  const jumlahOverload = harian.filter((d) => d.pita === "overload").length;
  const jumlahPadat = harian.filter((d) => d.pita === "padat").length;

  let maxConsec = 0;
  let curConsec = 0;
  for (const d of harian) {
    if (d.pita === "padat" || d.pita === "overload") {
      curConsec += 1;
      maxConsec = Math.max(maxConsec, curConsec);
    } else {
      curConsec = 0;
    }
  }

  const isRawan = jumlahOverload >= 2 || maxConsec >= 3;

  // Add load-level conflicts
  const loadConflicts: ConflictItem[] = [];
  for (const d of harian) {
    if (d.pita === "overload") {
      loadConflicts.push({
        id: `load-day-${d.tanggal}`,
        level: "beban",
        subtipe: "hari_overload",
        tanggal: d.tanggal,
        eventIds: events.filter((e) => e.tanggal === d.tanggal).map((e) => e.id),
        judulTerkait: [formatHariSaja(d.tanggal)],
        pesan: `${formatHariSaja(d.tanggal)} mencapai skor ${d.skor} (Overload).`,
      });
    }
  }
  if (isRawan) {
    loadConflicts.push({
      id: `load-week-rawan`,
      level: "beban",
      subtipe: "minggu_rawan",
      tanggal: weekDates[0],
      eventIds: [],
      judulTerkait: ["Minggu ini"],
      pesan:
        jumlahOverload >= 2
          ? `Minggu berstatus rawan karena ada ${jumlahOverload} hari melewati batas kapasitas.`
          : `Minggu berstatus rawan karena ada ${maxConsec} hari berturut-turut Padat/Overload.`,
    });
  }

  return {
    weekly: {
      skor,
      pita: getLoadBand(skor),
      rataRata,
      maksimum,
      isRawan,
      jumlahOverload,
      jumlahPadat,
      hariBerturutPadat: maxConsec,
      harian,
    },
    conflicts: [...timeConflicts, ...loadConflicts],
  };
}

/** Search clean alternative slots for the most problematic draft event */
function findAlternativeSlots(
  existingEvents: EventItem[],
  draftEvents: EventItem[],
  tasks: TaskItem[],
  profile: CapacityProfile,
  weekDates: string[],
  afterWeekly: WeeklyScore,
  afterConflicts: ConflictItem[]
): AlternativeSlot[] {
  if (draftEvents.length === 0) return [];

  // Identify the draft event on the heaviest or most conflicted day
  let targetDraft = draftEvents[0];
  let worstScore = -1;
  for (const d of draftEvents) {
    const dayScore =
      afterWeekly.harian.find((h) => h.tanggal === d.tanggal)?.skor ?? 0;
    const hasHard = afterConflicts.some(
      (c) => c.level === "keras" && c.eventIds.includes(d.id)
    );
    const hasSoft = afterConflicts.some(
      (c) => c.level === "lunak" && c.eventIds.includes(d.id)
    );
    const weight = dayScore + (hasHard ? 100 : 0) + (hasSoft ? 30 : 0);
    if (weight > worstScore) {
      worstScore = weight;
      targetDraft = d;
    }
  }

  const durasi = Math.max(30, targetDraft.selesaiMenit - targetDraft.mulaiMenit);
  const candidateStarts = [960, 1020, 840, 600, 1140]; // 16.00, 17.00, 14.00, 10.00, 19.00
  const candidates: AlternativeSlot[] = [];

  for (const candDate of weekDates) {
    // Prefer different days first, or different time on same day
    for (const startMin of candidateStarts) {
      const endMin = startMin + durasi;
      if (endMin > 21 * 60 + 30) continue;
      if (candDate === targetDraft.tanggal && startMin === targetDraft.mulaiMenit) {
        continue;
      }

      const adjustedDrafts = draftEvents.map((ev) =>
        ev.id === targetDraft.id
          ? {
              ...ev,
              tanggal: candDate,
              mulaiMenit: startMin,
              selesaiMenit: endMin,
            }
          : ev
      );

      const combined = [...existingEvents, ...adjustedDrafts];
      const evalRes = calculateWeeklyScore(weekDates, combined, tasks, profile);

      const hasHard = evalRes.conflicts.some(
        (c) => c.level === "keras" && c.eventIds.includes(targetDraft.id)
      );
      const hasSoft = evalRes.conflicts.some(
        (c) => c.level === "lunak" && c.eventIds.includes(targetDraft.id)
      );
      if (hasHard || hasSoft) continue;

      const dayInfo = evalRes.weekly.harian.find((h) => h.tanggal === candDate);
      if (!dayInfo || dayInfo.pita === "overload") continue;

      // Only recommend if it actually improves the situation
      const currentHard = afterConflicts.some(
        (c) => c.level === "keras" && c.eventIds.includes(targetDraft.id)
      );
      if (
        !currentHard &&
        evalRes.weekly.skor >= afterWeekly.skor &&
        dayInfo.skor >=
          (afterWeekly.harian.find((h) => h.tanggal === targetDraft.tanggal)
            ?.skor ?? 0)
      ) {
        continue;
      }

      const label =
        candDate === targetDraft.tanggal
          ? `Geser jam ${formatHariSaja(candDate)} ke ${formatJam(startMin)}–${formatJam(endMin)}`
          : `Geser ${formatHariSaja(targetDraft.tanggal)} ke ${formatHariSaja(
              candDate
            )} ${formatJam(startMin)}–${formatJam(endMin)}`;

      candidates.push({
        id: `alt-${candDate}-${startMin}`,
        label,
        targetEventId: targetDraft.id,
        dariTanggal: targetDraft.tanggal,
        keTanggal: candDate,
        mulaiMenit: startMin,
        selesaiMenit: endMin,
        skorHariBaru: dayInfo.skor,
        pitaHariBaru: dayInfo.pita,
        skorMingguBaru: evalRes.weekly.skor,
        draftEventsAdjusted: adjustedDrafts,
      });
      break; // one best slot per candidate day
    }
  }

  return candidates
    .sort((a, b) => {
      const aWeekend = getDayIndexMon0(a.keTanggal) >= 5 ? 1 : 0;
      const bWeekend = getDayIndexMon0(b.keTanggal) >= 5 ? 1 : 0;
      if (aWeekend !== bWeekend && a.pitaHariBaru === "ringan" && b.pitaHariBaru === "ringan") {
        return aWeekend - bWeekend;
      }
      return (
        a.skorMingguBaru - b.skorMingguBaru ||
        a.skorHariBaru - b.skorHariBaru
      );
    })
    .slice(0, 3);
}

/**
 * Pure simulation function: analyze(existingEvents, draftEvents, tasks, profile, weekDates)
 * Implements exact PRD decision rules & deterministic fallback explanation.
 */
export function simulateDraft(
  existingEvents: EventItem[],
  draftEvents: EventItem[],
  tasks: TaskItem[],
  profile: CapacityProfile,
  weekDates: string[]
): SimulationResult {
  const activeOnly = existingEvents.filter((e) => e.status === "aktif");
  const normalizedDrafts = draftEvents.map((d) => ({
    ...d,
    status: "draf" as const,
  }));

  const beforeEval = calculateWeeklyScore(weekDates, activeOnly, tasks, profile);
  const afterEval = calculateWeeklyScore(
    weekDates,
    [...activeOnly, ...normalizedDrafts],
    tasks,
    profile
  );

  const beforeIds = new Set(beforeEval.conflicts.map((c) => c.id));
  const konflikBaru = afterEval.conflicts.filter((c) => !beforeIds.has(c.id));

  const hariTerdampak = weekDates
    .map((tgl) => {
      const b = beforeEval.weekly.harian.find((h) => h.tanggal === tgl)!;
      const a = afterEval.weekly.harian.find((h) => h.tanggal === tgl)!;
      return {
        tanggal: tgl,
        skorSebelum: b.skor,
        pitaSebelum: b.pita,
        skorSesudah: a.skor,
        pitaSesudah: a.pita,
      };
    })
    .filter(
      (d) =>
        d.skorSebelum !== d.skorSesudah ||
        normalizedDrafts.some((ev) => ev.tanggal === d.tanggal)
    );

  const newlyOverloadedDays = hariTerdampak.filter(
    (d) => d.pitaSebelum !== "overload" && d.pitaSesudah === "overload"
  );

  const newHardConflicts = konflikBaru.filter((c) => c.level === "keras");
  const newSoftConflicts = konflikBaru.filter((c) => c.level === "lunak");
  const becameRawan = !beforeEval.weekly.isRawan && afterEval.weekly.isRawan;
  const weeklyDelta = afterEval.weekly.skor - beforeEval.weekly.skor;

  const slotAlternatif = findAlternativeSlots(
    activeOnly,
    normalizedDrafts,
    tasks,
    profile,
    weekDates,
    afterEval.weekly,
    afterEval.conflicts
  );

  // PRD Decision Rules (evaluated strictly in order)
  let keputusan: DecisionType = "aman";
  if (
    (newHardConflicts.length > 0 && slotAlternatif.length === 0) ||
    becameRawan ||
    newlyOverloadedDays.length >= 2
  ) {
    keputusan = "pertimbangkan_ulang";
  } else if (
    newHardConflicts.length > 0 ||
    newSoftConflicts.length > 0 ||
    newlyOverloadedDays.length === 1 ||
    weeklyDelta > 5
  ) {
    keputusan = "bisa_dengan_syarat";
  }

  // Structured numeric reasons from rule engine (LLM may not add numbers beyond these)
  const alasan: StructuredReason[] = [];

  for (const hc of newHardConflicts) {
    alasan.push({
      kode: "BENTROK_KERAS",
      teks: `Bentrok keras di ${formatHariSaja(hc.tanggal)}: ${hc.pesan}`,
      angka: { tanggal: hc.tanggal },
    });
  }

  for (const sc of newSoftConflicts) {
    alasan.push({
      kode:
        sc.subtipe === "potong_istirahat"
          ? "BENTROK_LUNAK_TIDUR"
          : "BENTROK_LUNAK_JEDA",
      teks: `Bentrok lunak di ${formatHariSaja(sc.tanggal)}: ${sc.pesan}`,
      angka: { tanggal: sc.tanggal, jedaMenit: sc.jedaMenit ?? 0 },
    });
  }

  for (const od of newlyOverloadedDays) {
    alasan.push({
      kode: "HARI_OVERLOAD_BARU",
      teks: `${formatHariSaja(od.tanggal)} naik dari ${od.skorSebelum} (${labelPita(
        od.pitaSebelum
      )}) ke ${od.skorSesudah} (Overload).`,
      angka: {
        hari: formatHariSaja(od.tanggal),
        dari: od.skorSebelum,
        ke: od.skorSesudah,
      },
    });
  }

  if (becameRawan) {
    alasan.push({
      kode: "MINGGU_RAWAN",
      teks: `Minggu berubah menjadi rawan (${afterEval.weekly.jumlahOverload} hari melewati batas kapasitas, ${afterEval.weekly.hariBerturutPadat} hari berturut padat).`,
      angka: {
        overload: afterEval.weekly.jumlahOverload,
        berturut: afterEval.weekly.hariBerturutPadat,
      },
    });
  }

  if (weeklyDelta > 0) {
    alasan.push({
      kode: "SKOR_MINGGUAN_NAIK",
      teks: `Skor mingguan naik ${weeklyDelta} poin (dari ${beforeEval.weekly.skor} ke ${afterEval.weekly.skor}).`,
      angka: {
        dari: beforeEval.weekly.skor,
        ke: afterEval.weekly.skor,
        delta: weeklyDelta,
      },
    });
  }

  if (alasan.length === 0) {
    alasan.push({
      kode: "AMAN_MUAT",
      teks: `Tidak ada bentrok waktu dan skor mingguan tetap di ${afterEval.weekly.skor} (${labelPita(
        afterEval.weekly.pita
      )}).`,
      angka: { skor: afterEval.weekly.skor },
    });
  }

  // Deterministic fallback explanation (used when AI is offline or fails)
  let penjelasanCadangan = "";
  const langkahCadangan: string[] = [];

  if (keputusan === "aman") {
    penjelasanCadangan = `Kegiatan ini muat di jadwalmu tanpa bentrok. Skor mingguan berada di ${afterEval.weekly.skor} (${labelPita(
      afterEval.weekly.pita
    )}).`;
    langkahCadangan.push("Kamu bisa langsung menjadwalkannya ke kalender.");
  } else if (keputusan === "bisa_dengan_syarat") {
    const fokus = alasan[0]?.teks ?? `Skor mingguan naik menjadi ${afterEval.weekly.skor}.`;
    penjelasanCadangan = `Kegiatan ini masih bisa diambil dengan satu penyesuaian. ${fokus}`;
    if (slotAlternatif.length > 0) {
      langkahCadangan.push(
        `${slotAlternatif[0].label} agar skor hari itu tetap ${slotAlternatif[0].skorHariBaru} (${labelPita(
          slotAlternatif[0].pitaHariBaru
        )}).`
      );
    } else {
      langkahCadangan.push(
        "Pertimbangkan memperpendek durasi atau memindahkan salah satu agenda fleksibel."
      );
    }
  } else {
    penjelasanCadangan = `Jadwalmu sudah sangat penuh di hari tersebut (${alasan[0]?.teks ?? `skor ${afterEval.weekly.skor}`}). Sebaiknya tinjau ulang sebelum menyanggupi.`;
    if (slotAlternatif.length > 0) {
      langkahCadangan.push(
        `Coba ${slotAlternatif[0].label} supaya skor mingguan turun ke ${slotAlternatif[0].skorMingguBaru}.`
      );
    } else {
      langkahCadangan.push(
        "Negosiasikan hari lain atau kurangi beban di hari yang sama sebelum mengonfirmasi."
      );
    }
  }

  return {
    sebelum: beforeEval.weekly,
    sesudah: afterEval.weekly,
    konflikBaru,
    semuaKonflikSesudah: afterEval.conflicts,
    keputusan,
    alasan,
    slotAlternatif,
    penjelasanCadangan,
    langkahCadangan,
    hariTerdampak,
  };
}
