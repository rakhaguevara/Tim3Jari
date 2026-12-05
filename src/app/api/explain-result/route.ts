import { NextResponse } from "next/server";
import { ATURAN_DATA, llmTersedia, panggilLlmJson } from "@/lib/ai/llm";
import { buildGroundedAIExplanation } from "@/lib/ai/nlp";
import type { AIExplainOutput, SimulationResult } from "@/lib/engine/types";

const SISTEM = `Kamu menulis penjelasan singkat dan ramah berbahasa Indonesia atas keputusan jadwal yang SUDAH dihitung mesin aturan. ${ATURAN_DATA}
Skema: {"ringkasan": string (maks 2 kalimat), "langkahSaran": [string] (maks 2)}
Aturan: jangan mengubah keputusan, dan JANGAN menyebut angka yang tidak ada di data yang diberikan.`;

function angkaDalam(teks: string): string[] {
  return teks.match(/\d+(?:[.,]\d+)?/g) ?? [];
}

/** Himpunan angka yang boleh muncul: semua angka pada data terstruktur. */
function angkaBoleh(sim: SimulationResult): Set<string> {
  const sumber = JSON.stringify({
    sebelum: [sim.sebelum.skor, sim.sebelum.jumlahOverload],
    sesudah: [sim.sesudah.skor, sim.sesudah.jumlahOverload],
    hari: sim.hariTerdampak,
    alasan: sim.alasan.map((a) => [a.teks, a.angka]),
    alt: sim.slotAlternatif.map((a) => [a.label, a.skorHariBaru, a.skorMingguBaru]),
    konflik: sim.konflikBaru.map((c) => c.pesan),
  });
  return new Set(angkaDalam(sumber).map((x) => x.replace(",", ".")));
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { simulation?: SimulationResult };
    if (!body.simulation) {
      return NextResponse.json({ error: "Hasil simulasi diperlukan." }, { status: 400 });
    }
    const sim = body.simulation;

    if (llmTersedia()) {
      try {
        const mentah = (await panggilLlmJson({
          system: SISTEM,
          user: JSON.stringify({
            keputusan: sim.keputusan,
            skorMingguSebelum: sim.sebelum.skor,
            skorMingguSesudah: sim.sesudah.skor,
            alasan: sim.alasan.map((a) => a.teks),
            alternatif: sim.slotAlternatif.slice(0, 1).map((a) => a.label),
          }),
          maxTokens: 400,
          timeoutMs: 6000,
        })) as Partial<AIExplainOutput>;
        if (
          typeof mentah.ringkasan === "string" &&
          Array.isArray(mentah.langkahSaran)
        ) {
          const teks = [mentah.ringkasan, ...mentah.langkahSaran].join(" ");
          const boleh = angkaBoleh(sim);
          const aman = angkaDalam(teks).every((n) =>
            boleh.has(n.replace(",", "."))
          );
          if (aman) {
            return NextResponse.json({
              ringkasan: mentah.ringkasan.slice(0, 500),
              langkahSaran: mentah.langkahSaran
                .filter((x): x is string => typeof x === "string")
                .slice(0, 3),
              sumber: "ai",
            } satisfies AIExplainOutput);
          }
        }
      } catch {
        // pakai templat
      }
    } else {
      await new Promise((r) => setTimeout(r, 250));
    }

    return NextResponse.json({
      ...buildGroundedAIExplanation(sim, false),
      sumber: "templat_cadangan",
    } satisfies AIExplainOutput);
  } catch {
    return NextResponse.json(
      { error: "Penjelasan otomatis belum tersedia." },
      { status: 500 }
    );
  }
}
