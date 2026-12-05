import { DEMO_WEEK_DATES } from "@/lib/demo/personas";
import type {
  AIExplainOutput,
  AIExtractDraft,
  EventCategory,
  EventItem,
  SimulationResult,
} from "@/lib/engine/types";
import { formatHariSaja, formatJam, labelPita } from "@/lib/engine/rules";

const DAY_KEYWORDS: Array<{ regex: RegExp; offset: number }> = [
  { regex: /\bsenin\b/i, offset: 0 },
  { regex: /\bselasa\b/i, offset: 1 },
  { regex: /\brabu\b/i, offset: 2 },
  { regex: /\bkamis\b/i, offset: 3 },
  { regex: /\bjumat\b|\bjum'at\b/i, offset: 4 },
  { regex: /\bsabtu\b/i, offset: 5 },
  { regex: /\bminggu\b|\bahad\b/i, offset: 6 },
];

function inferCategory(text: string): EventCategory {
  const lower = text.toLowerCase();
  if (/kuliah|kelas|praktikum|dosen|asistensi|lab\b/.test(lower)) return "kuliah";
  if (/kerja|klien|freelance|shift|proyek|order|barista/.test(lower)) return "kerja";
  if (/tugas|laporan|skripsi|makalah|belajar|ujian/.test(lower)) return "tugas";
  if (/olahraga|gym|keluarga|nongkrong|dokter|istirahat/.test(lower)) return "pribadi";
  return "organisasi";
}

function cleanTitle(text: string): string {
  let t = text
    .replace(/\b(setiap|tiap|hari|pada|di|jam|pukul|durasi|selama|dan|sampai|hingga|s\/d)\b/gi, " ")
    .replace(/\b(senin|selasa|rabu|kamis|jumat|jum'at|sabtu|minggu|besok|lusa)\b/gi, " ")
    .replace(/\b(pagi|siang|sore|malam)\b/gi, " ")
    .replace(/\b\d{1,2}([.:]\d{2})?\s*(jam|menit|mnt|wib)?\b/gi, " ")
    .replace(/[,.\-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (t.length < 3) {
    t = "Kegiatan baru";
  }
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/**
 * Deterministic local natural-language extractor (used as fast demo responder
 * and offline fallback matching the exact extract-event JSON contract).
 */
export function extractEventsFromIndonesianText(
  rawText: string,
  weekDates: string[] = DEMO_WEEK_DATES
): AIExtractDraft {
  const text = rawText.trim();
  const perluKonfirmasi: string[] = [];

  // 1. Detect days mentioned
  const matchedOffsets: number[] = [];
  for (const d of DAY_KEYWORDS) {
    if (d.regex.test(text)) {
      matchedOffsets.push(d.offset);
    }
  }
  if (matchedOffsets.length === 0) {
    if (/\bbesok\b/i.test(text)) {
      matchedOffsets.push(2); // Rabu (demo today = Selasa)
    } else {
      matchedOffsets.push(3); // Default Kamis
      perluKonfirmasi.push("tanggal");
    }
  }

  // 2. Detect start time & optional end time
  let mulaiMenit: number | null = null;
  let selesaiMenit: number | null = null;

  // Pattern: "jam 7 malam sampai 9" or "19.00-21.00"
  const rangeMatch = text.match(
    /(?:jam|pukul)?\s*(\d{1,2})(?:[.:](\d{2}))?\s*(pagi|siang|sore|malam)?\s*(?:sampai|hingga|-|–|s\/d)\s*(\d{1,2})(?:[.:](\d{2}))?\s*(pagi|siang|sore|malam)?/i
  );

  const adjustHour = (h: number, period?: string): number => {
    const p = period?.toLowerCase();
    if (p === "malam" && h < 12) return h === 12 ? 0 : h + 12;
    if (p === "sore" && h < 12) return h + 12;
    if (p === "siang" && h >= 1 && h <= 5) return h + 12;
    return h;
  };

  if (rangeMatch) {
    const periodHint = rangeMatch[3] || rangeMatch[6];
    const h1 = adjustHour(Number(rangeMatch[1]), periodHint);
    const m1 = Number(rangeMatch[2] || 0);
    const h2 = adjustHour(Number(rangeMatch[4]), rangeMatch[6] || periodHint);
    const m2 = Number(rangeMatch[5] || 0);
    mulaiMenit = h1 * 60 + m1;
    selesaiMenit = h2 * 60 + m2;
    if (selesaiMenit <= mulaiMenit) selesaiMenit = mulaiMenit + 120;
  } else {
    const singleTime = text.match(
      /(?:jam|pukul)\s*(\d{1,2})(?:[.:](\d{2}))?\s*(pagi|siang|sore|malam)?/i
    );
    if (singleTime) {
      const h = adjustHour(Number(singleTime[1]), singleTime[3]);
      const m = Number(singleTime[2] || 0);
      mulaiMenit = h * 60 + m;
    } else if (/\bmalam\b/i.test(text)) {
      mulaiMenit = 19 * 60;
      perluKonfirmasi.push("mulai");
    } else if (/\bsore\b/i.test(text)) {
      mulaiMenit = 16 * 60;
      perluKonfirmasi.push("mulai");
    } else if (/\bsiang\b/i.test(text)) {
      mulaiMenit = 13 * 60;
      perluKonfirmasi.push("mulai");
    } else if (/\bpagi\b/i.test(text)) {
      mulaiMenit = 9 * 60;
      perluKonfirmasi.push("mulai");
    } else {
      mulaiMenit = 19 * 60;
      perluKonfirmasi.push("mulai");
    }

    // Duration pattern: "2 jam" or "90 menit"
    const durJam = text.match(/(\d+(?:[.,]\d+)?)\s*jam\b/i);
    const durMnt = text.match(/(\d+)\s*(?:menit|mnt)\b/i);
    if (durJam) {
      const hours = Number(durJam[1].replace(",", "."));
      selesaiMenit = mulaiMenit + Math.round(hours * 60);
    } else if (durMnt) {
      selesaiMenit = mulaiMenit + Number(durMnt[1]);
    } else {
      selesaiMenit = mulaiMenit + 120;
      perluKonfirmasi.push("selesai");
    }
  }

  // 3. Detect location ("di ...")
  const locMatch = text.match(/\bdi\s+([A-Za-z0-9\s.&/-]{2,32})(?:$|,|\.)/i);
  const lokasi = locMatch ? locMatch[1].trim() : "";
  if (!lokasi) {
    perluKonfirmasi.push("lokasi");
  }

  // 4. Title & Category
  const kategori = inferCategory(text);
  const judul = cleanTitle(locMatch ? text.replace(locMatch[0], "") : text);

  const nowTs = Date.now();
  const acara: EventItem[] = matchedOffsets.map((offset, idx) => ({
    id: `draft-${nowTs}-${idx}`,
    judul,
    kategori,
    tanggal: weekDates[offset] ?? weekDates[3],
    mulaiMenit: mulaiMenit ?? 1140,
    selesaiMenit: Math.min(23 * 60 + 30, selesaiMenit ?? 1260),
    lokasi,
    status: "draf",
    sumberAI: true,
    fleksibel: true,
  }));

  return {
    acara,
    perluKonfirmasi: Array.from(new Set(perluKonfirmasi)),
    keyakinan: perluKonfirmasi.length <= 1 ? 0.92 : 0.78,
    sumber: "ai",
  };
}

/**
 * Natural Indonesian explanation builder strictly grounded in rule-engine output
 * (never invents numbers outside SimulationResult).
 */
export function buildGroundedAIExplanation(
  sim: SimulationResult,
  isOffline: boolean
): AIExplainOutput {
  if (isOffline) {
    return {
      ringkasan: sim.penjelasanCadangan,
      langkahSaran: sim.langkahCadangan,
      sumber: "templat_cadangan",
    };
  }

  const delta = sim.sesudah.skor - sim.sebelum.skor;
  const langkahSaran: string[] = [];

  if (sim.slotAlternatif.length > 0) {
    const top = sim.slotAlternatif[0];
    langkahSaran.push(
      `${top.label} agar skor hari tersebut tetap ${top.skorHariBaru} (${labelPita(
        top.pitaHariBaru
      )}) dan skor mingguan di ${top.skorMingguBaru}.`
    );
  }

  if (sim.keputusan === "aman") {
    return {
      ringkasan: `Kabar baik, kegiatan ini muat di jadwalmu tanpa menimbulkan bentrok waktu. Skor beban mingguanmu berada di ${sim.sesudah.skor} (${labelPita(
        sim.sesudah.pita
      )})${delta > 0 ? `, naik ${delta} poin dari sebelumnya` : ""}.`,
      langkahSaran: [
        "Langsung simpan ke kalender bila kamu sudah yakin dengan komitmennya.",
      ],
      sumber: "ai",
    };
  }

  if (sim.keputusan === "bisa_dengan_syarat") {
    const hariBerat = sim.hariTerdampak.find((h) => h.pitaSesudah === "overload");
    const soft = sim.konflikBaru.find((c) => c.level === "lunak");

    let kalimat = "Kegiatan ini masih bisa kamu ambil, tetapi ada satu hal yang perlu disesuaikan. ";
    if (hariBerat && soft) {
      kalimat += `${formatHariSaja(hariBerat.tanggal)} naik dari ${hariBerat.skorSebelum} ke ${hariBerat.skorSesudah} (Berlebih) dan ${soft.jedaMenit !== undefined ? `jedanya hanya ${soft.jedaMenit} menit` : "waktu istirahatnya terpotong"}.`;
    } else if (hariBerat) {
      kalimat += `${formatHariSaja(hariBerat.tanggal)} melewati ambang padat ke skor ${hariBerat.skorSesudah} (Berlebih).`;
    } else if (soft) {
      kalimat += `${formatHariSaja(soft.tanggal)} memiliki jeda rapat yang terlalu mepet${soft.jedaMenit !== undefined ? ` (${soft.jedaMenit} menit)` : ""}.`;
    } else {
      kalimat += `Skor mingguan naik ${delta} poin dari ${sim.sebelum.skor} menjadi ${sim.sesudah.skor}.`;
    }

    if (langkahSaran.length === 0) {
      langkahSaran.push(
        "Coba geser jam mulai atau kurangi durasi agar tetap ada jeda antar-kegiatan."
      );
    }

    return {
      ringkasan: kalimat,
      langkahSaran,
      sumber: "ai",
    };
  }

  // pertimbangkan_ulang
  const hard = sim.konflikBaru.find((c) => c.level === "keras");
  let kalimat = "Jadwalmu minggu ini sudah cukup penuh bila kegiatan ini ditambahkan. ";
  if (hard) {
    kalimat += `Ada bentrok jam langsung di ${formatHariSaja(hard.tanggal)} dan belum ditemukan slot kosong yang pas.`;
  } else if (sim.sesudah.isRawan) {
    kalimat += `Tambahan ini membuat minggu berstatus rawan dengan skor mingguan ${sim.sesudah.skor} (${sim.sesudah.jumlahOverload} hari melewati batas kapasitas).`;
  } else {
    kalimat += `Skor mingguan melonjak ke ${sim.sesudah.skor} dengan beberapa hari melewati batas kapasitas.`;
  }

  if (langkahSaran.length === 0) {
    langkahSaran.push(
      `Tinjau ulang agenda di ${sim.hariTerdampak.map((h) => formatHariSaja(h.tanggal)).join(" & ")} sebelum mengonfirmasi.`
    );
  }

  return {
    ringkasan: kalimat,
    langkahSaran,
    sumber: "ai",
  };
}
