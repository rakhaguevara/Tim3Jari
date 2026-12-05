import { NextResponse } from "next/server";
import type { OrgTemplate } from "@/lib/engine/types";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { teks?: string };
    const teks = (body.teks || "").trim();

    if (teks.length < 8) {
      return NextResponse.json(
        { error: "Tempel deskripsi organisasi atau poster minimal satu kalimat." },
        { status: 400 }
      );
    }

    await new Promise((r) => setTimeout(r, 420));

    const lower = teks.toLowerCase();
    const isPanitia = /panitia|festival|event|lomba|konser|expo/i.test(lower);
    const isHimpunan = /himpunan|bem|dpm|senat/i.test(lower);

    // Extract title heuristics
    const firstLine = teks.split(/\n|\./)[0].trim().slice(0, 42);
    const nama =
      firstLine.length >= 4
        ? firstLine.replace(/^(oprec|open recruitment|pendaftaran)\s*/i, "").trim() ||
          "Organisasi dari teks"
        : isPanitia
        ? "Kepanitiaan dari teks"
        : "UKM dari teks";

    const jamMin = isPanitia ? 5 : isHimpunan ? 4 : 3;
    const jamMaks = isPanitia ? 9 : isHimpunan ? 7 : 5;

    const org: OrgTemplate = {
      id: `org-ai-${Date.now()}`,
      nama,
      jenis: isPanitia ? "Kepanitiaan" : isHimpunan ? "Organisasi Kampus" : "UKM",
      peranContoh: /koordinator|ketua|kadiv/i.test(lower)
        ? "Koordinator / Pengurus Inti"
        : "Staf / Anggota Divisi",
      masaKepengurusan: /semester|periode|tahun/i.test(lower)
        ? "1 periode (perkiraan)"
        : "3–4 bulan (perkiraan)",
      jamPerMingguMin: jamMin,
      jamPerMingguMaks: jamMaks,
      fasePuncak: isPanitia
        ? "2–3 minggu sebelum hari-H acara"
        : "Menjelang program kerja utama & evaluasi semester",
      sumber: "teks_ai",
      tingkatKeyakinan: 0.84,
      rapatRutin: [
        {
          offsetHari: /senin/i.test(lower) ? 0 : /rabu/i.test(lower) ? 2 : 1,
          mulaiMenit: 1140, // 19.00
          selesaiMenit: 1260, // 21.00
          judul: `Rapat Rutin ${nama}`,
          lokasi: "Student Center (perkiraan)",
        },
        ...(isPanitia || /kamis|jumat|sabtu/i.test(lower)
          ? [
              {
                offsetHari: /sabtu/i.test(lower) ? 5 : /jumat/i.test(lower) ? 4 : 3,
                mulaiMenit: 1140,
                selesaiMenit: 1260,
                judul: `Koordinasi Divisi ${nama}`,
                lokasi: "Student Center (perkiraan)",
              },
            ]
          : []),
      ],
    };

    return NextResponse.json({ organisasi: org });
  } catch {
    return NextResponse.json(
      { error: "Gagal memperkirakan beban organisasi. Pilih templat bawaan." },
      { status: 500 }
    );
  }
}
