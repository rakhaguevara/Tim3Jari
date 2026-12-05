import { NextResponse } from "next/server";
import { ATURAN_DATA, llmTersedia, panggilLlmJson } from "@/lib/ai/llm";
import { POSTER_CONTOH, validasiPoster } from "@/lib/engine/poster";

const MEDIA_DIIZINKAN = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "application/pdf",
];
// batas ukuran base64 (~5 MB berkas asli)
const MAKS_BASE64 = 7_000_000;

const SISTEM = `Kamu membaca poster atau guidebook acara mahasiswa berbahasa Indonesia dan mengekstrak tanggal penting. ${ATURAN_DATA}
Skema: {"namaAcara": string, "penyelenggara": string, "tanggalPenting": [{"jenis": "pendaftaran"|"pengumpulan"|"pengumuman"|"final"|"lainnya", "label": string, "tanggal": "YYYY-MM-DD"|null, "tanggalSelesai": "YYYY-MM-DD"|null, "jam": "HH:MM"|null, "keyakinan": angka 0 sampai 1, "sumber": "halaman atau bagian poster tempat tanggal ditemukan", "tahunTidakDisebut": boolean}]}
Bila tahun tidak tertulis, tebak tahun terdekat yang masuk akal dan set tahunTidakDisebut true. Jangan mengarang tanggal yang tidak ada; bila tidak yakin beri keyakinan rendah atau tanggal null.`;

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      namaBerkas?: string;
      mediaType?: string;
      dataBase64?: string;
    };
    const namaBerkas = String(body.namaBerkas || "poster").slice(0, 120);
    const mediaType = String(body.mediaType || "");
    const data = String(body.dataBase64 || "");

    if (!MEDIA_DIIZINKAN.includes(mediaType)) {
      return NextResponse.json(
        { error: "Format berkas belum didukung. Gunakan gambar (PNG, JPG, WebP) atau PDF." },
        { status: 400 }
      );
    }
    if (data.length === 0 || data.length > MAKS_BASE64) {
      return NextResponse.json(
        { error: "Ukuran berkas harus di bawah 5 MB." },
        { status: 400 }
      );
    }

    if (llmTersedia()) {
      try {
        const mentah = await panggilLlmJson({
          system: SISTEM,
          user: "Ekstrak nama acara, penyelenggara, dan semua tanggal penting dari berkas ini.",
          file: { mediaType, base64: data },
          maxTokens: 2000,
          timeoutMs: 30_000,
        });
        const valid = validasiPoster(mentah);
        if (valid.ok) {
          return NextResponse.json({ namaBerkas, sumber: "ai", hasil: valid.data });
        }
      } catch {
        // jatuh ke respons tersimpan di bawah
      }
    }

    const contoh = validasiPoster(POSTER_CONTOH);
    if (!contoh.ok) throw new Error("contoh rusak");
    return NextResponse.json({
      namaBerkas,
      sumber: "contoh_tersimpan",
      hasil: contoh.data,
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal membaca berkas. Coba lagi atau isi tanggal secara manual." },
      { status: 500 }
    );
  }
}
