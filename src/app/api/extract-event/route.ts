import { NextResponse } from "next/server";
import { ATURAN_DATA, llmTersedia, panggilLlmJson } from "@/lib/ai/llm";
import { extractEventsFromIndonesianText } from "@/lib/ai/nlp";
import { DEMO_WEEK_DATES } from "@/lib/demo/personas";
import type {
  AIExtractDraft,
  EventCategory,
  EventItem,
} from "@/lib/engine/types";

const KATEGORI: EventCategory[] = [
  "kuliah",
  "organisasi",
  "kerja",
  "pribadi",
  "tugas",
];

const SISTEM = `Kamu mengubah satu kalimat atau pesan ajakan berbahasa Indonesia menjadi acara terstruktur. ${ATURAN_DATA}
Skema: {"acara":[{"judul": string, "kategori": "kuliah"|"organisasi"|"kerja"|"pribadi"|"tugas", "hari": [angka 0 (Senin) sampai 6 (Minggu)], "mulai": "HH:MM", "selesai": "HH:MM", "lokasi": string}], "perluKonfirmasi": [nama bidang yang tidak disebut jelas: "tanggal"|"mulai"|"selesai"|"lokasi"]}
Jangan menebak bidang yang tidak disebut; masukkan ke perluKonfirmasi.`;

function menit(s: unknown): number | null {
  if (typeof s !== "string") return null;
  const m = s.match(/^(\d{1,2}):(\d{2})$/);
  if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}

/** Validasi keluaran LLM dengan skema; null bila tidak lolos. */
function dariLlm(raw: unknown, weekDates: string[]): AIExtractDraft | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as { acara?: unknown; perluKonfirmasi?: unknown };
  if (!Array.isArray(r.acara) || r.acara.length === 0) return null;
  const acara: EventItem[] = [];
  const ts = Date.now();
  for (const [i, x] of r.acara.slice(0, 7).entries()) {
    if (!x || typeof x !== "object") return null;
    const a = x as Record<string, unknown>;
    const mulai = menit(a.mulai);
    const selesai = menit(a.selesai);
    const hari = Array.isArray(a.hari) ? a.hari : [];
    if (mulai === null || selesai === null || selesai <= mulai) return null;
    if (typeof a.judul !== "string" || a.judul.trim().length < 2) return null;
    for (const [j, h] of hari.slice(0, 7).entries()) {
      if (typeof h !== "number" || h < 0 || h > 6 || !weekDates[h]) return null;
      acara.push({
        id: `draft-${ts}-${i}-${j}`,
        judul: a.judul.trim().slice(0, 120),
        kategori: KATEGORI.includes(a.kategori as EventCategory)
          ? (a.kategori as EventCategory)
          : "organisasi",
        tanggal: weekDates[h],
        mulaiMenit: mulai,
        selesaiMenit: selesai,
        lokasi: typeof a.lokasi === "string" ? a.lokasi.trim().slice(0, 80) : "",
        status: "draf",
        sumberAI: true,
        fleksibel: true,
      });
    }
  }
  if (acara.length === 0) return null;
  const perlu = Array.isArray(r.perluKonfirmasi)
    ? r.perluKonfirmasi.filter((p): p is string => typeof p === "string").slice(0, 5)
    : [];
  return {
    acara,
    perluKonfirmasi: perlu,
    keyakinan: perlu.length <= 1 ? 0.92 : 0.78,
    sumber: "ai",
  };
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      teks?: string;
      weekDates?: string[];
    };

    if (!body.teks || typeof body.teks !== "string" || body.teks.trim().length < 3) {
      return NextResponse.json(
        { error: "Teks kegiatan terlalu pendek untuk diekstrak." },
        { status: 400 }
      );
    }
    const teks = body.teks.slice(0, 2000);
    const weekDates =
      Array.isArray(body.weekDates) && body.weekDates.length === 7
        ? body.weekDates
        : DEMO_WEEK_DATES;

    if (llmTersedia()) {
      try {
        const mentah = await panggilLlmJson({
          system: SISTEM,
          user: `Teks pengguna:\n"""\n${teks}\n"""`,
          maxTokens: 700,
          timeoutMs: 8000,
        });
        const hasil = dariLlm(mentah, weekDates);
        if (hasil) return NextResponse.json(hasil);
      } catch {
        // pakai cadangan lokal
      }
    } else {
      await new Promise((r) => setTimeout(r, 300));
    }

    const lokal = extractEventsFromIndonesianText(teks, weekDates);
    return NextResponse.json({ ...lokal, sumber: "cadangan_lokal" });
  } catch {
    return NextResponse.json(
      { error: "Gagal memproses ekstraksi kegiatan. Silakan isi manual." },
      { status: 500 }
    );
  }
}
