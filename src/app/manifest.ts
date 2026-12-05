import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Penjadwal Cerdas Mahasiswa",
    short_name: "Penjadwal",
    description:
      "Simulasi jadwal, deteksi bentrok 3 level, dan estimasi beban harian mahasiswa sebelum mengonfirmasi kegiatan baru.",
    start_url: "/app",
    display: "standalone",
    background_color: "#F6F7F9",
    theme_color: "#F6F7F9",
    lang: "id",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "maskable",
      },
    ],
  };
}
