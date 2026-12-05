import { NextResponse } from "next/server";
import { ATURAN_DATA, llmTersedia, panggilLlmJson } from "@/lib/ai/llm";
import type { SubTaskItem } from "@/lib/engine/types";

const SISTEM = `Kamu memecah satu tugas atau kegiatan mahasiswa menjadi 2 sampai 6 langkah kerja berurutan dengan estimasi durasi dalam jam (rentang perkiraan). ${ATURAN_DATA}
Skema: {"subtugas":[{"judul": string, "estimasiJamMin": angka, "estimasiJamMaks": angka}]}
Estimasi tiap langkah antara 0,5 dan 8 jam dan estimasiJamMin <= estimasiJamMaks. Total sebaiknya mendekati estimasi total yang diberikan.`;

function dariLlm(raw: unknown): SubTaskItem[] | null {
  if (!raw || typeof raw !== "object") return null;
  const list = (raw as { subtugas?: unknown }).subtugas;
  if (!Array.isArray(list) || list.length < 1 || list.length > 8) return null;
  const ts = Date.now();
  const out: SubTaskItem[] = [];
  for (const [i, x] of list.entries()) {
    if (!x || typeof x !== "object") return null;
    const o = x as Record<string, unknown>;
    const mn = Number(o.estimasiJamMin);
    const mk = Number(o.estimasiJamMaks);
    if (typeof o.judul !== "string" || o.judul.trim().length < 2) return null;
    if (!(mn >= 0.25 && mk >= mn && mk <= 12)) return null;
    out.push({
      id: `st-${ts}-${i + 1}`,
      judul: o.judul.trim().slice(0, 120),
      estimasiJamMin: mn,
      estimasiJamMaks: mk,
    });
  }
  return out;
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      judul?: string;
      mataKuliah?: string;
      estimasiJamMaks?: number;
    };

    const judul = (body.judul || "Tugas kuliah").trim();
    const total = Math.max(2, Number(body.estimasiJamMaks || 4));

    if (llmTersedia()) {
      try {
        const mentah = await panggilLlmJson({
          system: SISTEM,
          user: `Kegiatan: """${judul.slice(0, 200)}"""\nKonteks/mata kuliah: """${String(body.mataKuliah || "").slice(0, 100)}"""\nEstimasi total sekitar ${total} jam.`,
          maxTokens: 700,
          timeoutMs: 8000,
        });
        const hasil = dariLlm(mentah);
        if (hasil) {
          return NextResponse.json({
            subtugas: hasil,
            sumber: "ai",
            catatan:
              "Estimasi berupa rentang perkiraan dan dapat kamu ubah sebelum ditempatkan ke slot kosong.",
          });
        }
      } catch {
        // pakai templat di bawah
      }
    } else {
      await new Promise((r) => setTimeout(r, 300));
    }

    const ts = Date.now();
    const subtugas: SubTaskItem[] =
      total <= 3
        ? [
            {
              id: `st-${ts}-1`,
              judul: `Riset bahan & kerangka ${judul}`,
              estimasiJamMin: 1,
              estimasiJamMaks: 1.5,
            },
            {
              id: `st-${ts}-2`,
              judul: `Penyusunan & finalisasi ${judul}`,
              estimasiJamMin: 1,
              estimasiJamMaks: 2,
            },
          ]
        : [
            {
              id: `st-${ts}-1`,
              judul: `Analisis kebutuhan & referensi`,
              estimasiJamMin: 1,
              estimasiJamMaks: 1.5,
            },
            {
              id: `st-${ts}-2`,
              judul: `Pengerjaan inti ${judul}`,
              estimasiJamMin: 1.5,
              estimasiJamMaks: 2.5,
            },
            {
              id: `st-${ts}-3`,
              judul: `Revisi, cek format & pengumpulan`,
              estimasiJamMin: 0.5,
              estimasiJamMaks: 1,
            },
          ];

    return NextResponse.json({
      subtugas,
      sumber: "templat_cadangan",
      catatan: "Estimasi berupa rentang perkiraan dan dapat kamu ubah sebelum ditempatkan ke slot kosong.",
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal memecah tugas. Kamu tetap bisa menjadwalkan manual." },
      { status: 500 }
    );
  }
}
