import type {
  CapacityProfile,
  EventItem,
  KrsExtractedRow,
  SemesterWeekItem,
  SubTaskItem,
  TaskItem,
  WeeklyReviewResult,
  WeeklyScore,
} from "./types";
import { getLoadBand, calculateWeeklyScore, formatJam, formatHariSaja } from "./rules";

/**
 * Pure deterministic .ics parser (F3 — without AI).
 * Parses basic VEVENT blocks (SUMMARY, DTSTART, DTEND, LOCATION) and maps them into the active week.
 */
export function parseIcsText(
  icsContent: string,
  weekDates: string[]
): KrsExtractedRow[] {
  const blocks = icsContent.split(/BEGIN:VEVENT/i).slice(1);
  const rows: KrsExtractedRow[] = [];

  blocks.forEach((block, idx) => {
    const endIdx = block.search(/END:VEVENT/i);
    const body = endIdx >= 0 ? block.slice(0, endIdx) : block;

    const getField = (name: string): string => {
      const m = body.match(new RegExp(`^${name}[^:]*:(.*)$`, "im"));
      return m ? m[1].trim() : "";
    };

    const summary = getField("SUMMARY") || `Acara Impor ${idx + 1}`;
    const location = getField("LOCATION") || "";
    const dtStart = getField("DTSTART");
    const dtEnd = getField("DTEND");

    const parseTime = (dt: string, fallback: number): number => {
      const m = dt.match(/T(\d{2})(\d{2})/);
      if (!m) return fallback;
      return Number(m[1]) * 60 + Number(m[2]);
    };

    const parseDateOffset = (dt: string, fallbackOffset: number): number => {
      const m = dt.match(/^(\d{4})(\d{2})(\d{2})/);
      if (!m) return fallbackOffset;
      const dateObj = new Date(
        Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
      );
      const jsDay = dateObj.getUTCDay();
      return jsDay === 0 ? 6 : jsDay - 1;
    };

    const offset = parseDateOffset(dtStart, idx % 5);
    const mulaiMenit = parseTime(dtStart, 540);
    const selesaiMenit = Math.max(mulaiMenit + 60, parseTime(dtEnd, mulaiMenit + 120));

    rows.push({
      id: `ics-${Date.now()}-${idx}`,
      judul: summary,
      tanggal: weekDates[offset] ?? weekDates[0],
      mulaiMenit,
      selesaiMenit,
      lokasi: location,
      keyakinan: 1,
      dipilih: true,
    });
  });

  return rows;
}

/** Sample .ics string so users can test F3 .ics import in 1 click without searching local files */
export const SAMPLE_ICS_CONTENT = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Penjadwal Cerdas Mahasiswa//Demo//ID
BEGIN:VEVENT
SUMMARY:Kuliah Kecerdasan Buatan
DTSTART:20261202T130000
DTEND:20261202T150000
LOCATION:Gd. FTI R.305
END:VEVENT
BEGIN:VEVENT
SUMMARY:Seminar Nasional Teknologi
DTSTART:20261205T090000
DTEND:20261205T113000
LOCATION:Auditorium Kahar Muzakkir
END:VEVENT
END:VCALENDAR`;

/**
 * Deterministic rule-engine time-blocker for F10:
 * Places subtasks into empty slots on days up to the task deadline without exceeding daily capacity K.
 */
export function autoPlaceSubTasks(
  task: TaskItem,
  subtasks: SubTaskItem[],
  existingEvents: EventItem[],
  profile: CapacityProfile,
  weekDates: string[]
): EventItem[] {
  const placed: EventItem[] = [];
  const workingEvents = [...existingEvents];
  const candidateHours = [900, 960, 1020, 600, 780, 1140]; // 15.00, 16.00, 17.00, 10.00, 13.00, 19.00

  // Prefer days before or on deadline
  const eligibleDates = weekDates.filter((d) => d <= task.deadlineTanggal);
  const searchDates = eligibleDates.length > 0 ? eligibleDates : weekDates;

  for (let i = 0; i < subtasks.length; i++) {
    const st = subtasks[i];
    const durMin = Math.max(
      60,
      Math.round(((st.estimasiJamMin + st.estimasiJamMaks) / 2) * 60)
    );

    let chosen: EventItem | null = null;

    // Sort dates by lightest daily score first
    const evalNow = calculateWeeklyScore(weekDates, workingEvents, [], profile);
    const rankedDates = [...searchDates].sort((a, b) => {
      const sa = evalNow.weekly.harian.find((h) => h.tanggal === a)?.skor ?? 0;
      const sb = evalNow.weekly.harian.find((h) => h.tanggal === b)?.skor ?? 0;
      return sa - sb;
    });

    for (const dateStr of rankedDates) {
      for (const startMin of candidateHours) {
        const endMin = startMin + durMin;
        if (endMin > 21 * 60 + 30) continue;

        const dayEvs = workingEvents.filter((e) => e.tanggal === dateStr);
        const overlaps = dayEvs.some(
          (e) =>
            startMin < e.selesaiMenit + profile.jedaMinMenit &&
            e.mulaiMenit < endMin + profile.jedaMinMenit
        );
        if (overlaps) continue;

        const candidateEv: EventItem = {
          id: `subtask-slot-${task.id}-${i}-${Date.now()}`,
          judul: `${task.mataKuliah}: ${st.judul}`,
          kategori: "tugas",
          tanggal: dateStr,
          mulaiMenit: startMin,
          selesaiMenit: endMin,
          lokasi: "Slot belajar mandiri",
          status: "draf",
          sumber: "tugas",
          fleksibel: true,
        };

        // Check daily capacity doesn't jump into overload if avoidable
        const testEval = calculateWeeklyScore(
          weekDates,
          [...workingEvents, candidateEv],
          [],
          profile
        );
        const dayInfo = testEval.weekly.harian.find((h) => h.tanggal === dateStr);
        if (dayInfo && dayInfo.skor < 75) {
          chosen = candidateEv;
          break;
        }
      }
      if (chosen) break;
    }

    // Fallback if all slots tight: put on lightest day 16.00
    if (!chosen) {
      const fallbackDate = rankedDates[0] ?? weekDates[2];
      chosen = {
        id: `subtask-slot-${task.id}-${i}-${Date.now()}`,
        judul: `${task.mataKuliah}: ${st.judul}`,
        kategori: "tugas",
        tanggal: fallbackDate,
        mulaiMenit: 960,
        selesaiMenit: 960 + durMin,
        lokasi: "Slot belajar mandiri",
        status: "draf",
        sumber: "tugas",
        fleksibel: true,
      };
    }

    placed.push(chosen);
    workingEvents.push(chosen);
  }

  return placed;
}

/**
 * Deterministic 16-week semester heatmap generator (F13 Peta Semester)
 * Combines current weekly baseline + academic calendar (UTS/UAS) + org peak phases.
 */
export function buildSemesterMap(
  currentWeekly: WeeklyScore,
  hasExtraOrg: boolean
): SemesterWeekItem[] {
  const base = Math.max(32, Math.min(62, currentWeekly.skor));
  const orgBoost = hasExtraOrg ? 12 : 0;

  const definitions: Array<{
    m: number;
    rentang: string;
    delta: number;
    akademik?: string;
    org?: string;
    catatan: string;
  }> = [
    { m: 1, rentang: "21–27 Sep", delta: -14, akademik: "Awal perkuliahan & KRS", catatan: "Beban masih ringan, cocok menyusun ritme belajar." },
    { m: 2, rentang: "28 Sep–4 Okt", delta: -10, org: "Open recruitment UKM", catatan: "Mulai ada wawancara dan pengenalan organisasi." },
    { m: 3, rentang: "5–11 Okt", delta: -4, catatan: "Perkuliahan dan rapat rutin mulai stabil." },
    { m: 4, rentang: "12–18 Okt", delta: 2, org: "Rapat kerja perdana", catatan: "Tugas mingguan pertama mulai berjalan." },
    { m: 5, rentang: "19–25 Okt", delta: 4, catatan: "Kuis awal dan rapat divisi rutin." },
    { m: 6, rentang: "26 Okt–1 Nov", delta: 10, org: "Persiapan proposal program kerja", catatan: "Mulai padat menjelang tengah semester." },
    { m: 7, rentang: "2–8 Nov", delta: 16, akademik: "Minggu tenang & kuis", org: "Fase puncak pendaftaran event", catatan: "Minggu rawan pertama: batasi komitmen tambahan." },
    { m: 8, rentang: "9–15 Nov", delta: 24, akademik: "Pekan UTS", catatan: "Puncak beban akademik tengah semester." },
    { m: 9, rentang: "16–22 Nov", delta: -2, org: "Evaluasi pasca-UTS", catatan: "Beban sempat turun sebelum proyek besar dimulai." },
    { m: 10, rentang: "23–29 Nov", delta: 4, catatan: "Proyek akhir mata kuliah mulai dikerjakan." },
    { m: 11, rentang: "30 Nov–6 Des", delta: 0, akademik: "Minggu berjalan saat ini", catatan: `Skor minggu berjalan ${currentWeekly.skor} (${currentWeekly.pita}).` },
    { m: 12, rentang: "7–13 Des", delta: 8, org: "Fase puncak Festival Kampus", catatan: "Gladi dan koordinasi teknis organisasi meningkat." },
    { m: 13, rentang: "14–20 Des", delta: 14, org: "Hari-H & LPJ program kerja", catatan: "Hati-hati bentrok antara deadline proyek dan acara." },
    { m: 14, rentang: "21–27 Des", delta: 18, akademik: "Demo proyek & presentasi", catatan: "Deadline laporan praktikum dan tugas besar menumpuk." },
    { m: 15, rentang: "28 Des–3 Jan", delta: 15, akademik: "Minggu persiapan UAS", catatan: "Sisakan slot belajar mandiri tanpa rapat baru." },
    { m: 16, rentang: "4–10 Jan", delta: 25, akademik: "Pekan UAS", catatan: "Puncak beban akhir semester." },
  ];

  return definitions.map((d) => {
    const rawScore =
      d.m === 11
        ? currentWeekly.skor
        : Math.min(100, Math.max(18, Math.round(base + d.delta + (d.org ? orgBoost : Math.round(orgBoost * 0.4)))));
    return {
      mingguKe: d.m,
      rentangTanggal: d.rentang,
      skor: rawScore,
      pita: getLoadBand(rawScore),
      agendaAkademik: d.akademik,
      faseOrganisasi: d.org,
      catatan: d.catatan,
    };
  });
}

/**
 * Deterministic Weekly Review evaluator (F14 Review Mingguan)
 * Compares planned vs realized events and recommends capacity K calibration.
 */
export function evaluateWeeklyReview(
  events: EventItem[],
  profile: CapacityProfile
): WeeklyReviewResult {
  const active = events.filter((e) => e.status === "aktif");
  const totalRencana = active.length;
  const terlaksanaList = active.filter((e) => e.terlaksana !== false);
  const totalTerlaksana = terlaksanaList.length;
  const persentaseRealisasi =
    totalRencana > 0 ? Math.round((totalTerlaksana / totalRencana) * 100) : 100;

  const sumHours = (list: EventItem[]) =>
    Number(
      list
        .reduce((acc, e) => acc + Math.max(0, (e.selesaiMenit - e.mulaiMenit) / 60), 0)
        .toFixed(1)
    );

  const jamRencana = sumHours(active);
  const jamTerlaksana = sumHours(terlaksanaList);

  let usulanKapasitas: number | null = null;
  let alasanKalibrasi = "Kapasitas harianmu saat ini sudah selaras dengan realisasi minggu ini.";
  let ringkasanAI = `Minggu ini kamu menyelesaikan ${totalTerlaksana} dari ${totalRencana} kegiatan (${persentaseRealisasi}%, total ${jamTerlaksana} jam). Ritme kapasitas ${profile.kapasitasJamPerHari} jam/hari masih pas untukmu.`;

  if (persentaseRealisasi < 75 && profile.kapasitasJamPerHari > 5) {
    usulanKapasitas = profile.kapasitasJamPerHari - 1;
    alasanKalibrasi = `Realisasi hanya ${persentaseRealisasi}% (${totalTerlaksana}/${totalRencana} acara). Menurunkan kapasitas K dari ${profile.kapasitasJamPerHari} jam ke ${usulanKapasitas} jam membuat peringatan beban berlebih muncul lebih awal.`;
    ringkasanAI = `Dari ${totalRencana} rencana minggu ini, ${totalRencana - totalTerlaksana} kegiatan tidak sempat terlaksana (${persentaseRealisasi}%). Menurunkan kapasitas ke ${usulanKapasitas} jam/hari akan membantumu tidak terlalu padat pekan depan.`;
  } else if (persentaseRealisasi === 100 && jamTerlaksana >= profile.kapasitasJamPerHari * 3 && profile.kapasitasJamPerHari < 10) {
    usulanKapasitas = profile.kapasitasJamPerHari + 1;
    alasanKalibrasi = `Semua ${totalRencana} kegiatan terlaksana (100%). Jika terasa masih longgar, kapasitas K bisa dinaikkan ke ${usulanKapasitas} jam/hari.`;
    ringkasanAI = `Mantap, seluruh ${totalRencana} kegiatan minggu ini (${jamTerlaksana} jam) terlaksana 100%. Kamu bisa mempertahankan batas ${profile.kapasitasJamPerHari} jam/hari atau menaikkan ke ${usulanKapasitas} jam bila masih terasa nyaman.`;
  }

  return {
    totalRencana,
    totalTerlaksana,
    persentaseRealisasi,
    jamRencana,
    jamTerlaksana,
    usulanKapasitas,
    alasanKalibrasi,
    ringkasanAI,
  };
}

export function formatSlotSummary(ev: EventItem): string {
  return `${formatHariSaja(ev.tanggal)} ${formatJam(ev.mulaiMenit)}–${formatJam(ev.selesaiMenit)}`;
}
