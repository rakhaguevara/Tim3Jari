import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { RegisterServiceWorker } from "@/components/RegisterServiceWorker";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Penjadwal Cerdas Mahasiswa",
  description:
    "Simulasi beban mingguan, deteksi bentrok tiga tingkat, dan kartu keputusan berbasis aturan untuk mahasiswa.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Penjadwal",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#DCE5F0",
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${plusJakarta.variable} ${plexMono.variable}`}>
      <body className="antialiased selection:bg-[#E4ECFA] selection:text-[#16347A]">
        <RegisterServiceWorker />
        {children}
      </body>
    </html>
  );
}
