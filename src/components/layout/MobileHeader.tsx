"use client";

import React from "react";
import { Download, WifiOff, X } from "lucide-react";

interface MobileHeaderProps {
  kapasitasJamPerHari: number;
  isOffline: boolean;
  showInstallBanner: boolean;
  onDismissInstall: () => void;
}

export function MobileHeader({
  kapasitasJamPerHari,
  isOffline,
  showInstallBanner,
  onDismissInstall,
}: MobileHeaderProps) {
  return (
    <>
      {/* Mobile & Tablet Sticky Frosted Header (< 1024px) */}
      <div className="lg:hidden sticky top-0 z-30 glass-bar border-b px-4 sm:px-6 py-3">
        <div className="max-w-[740px] mx-auto flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/icon.svg"
                alt="Penjadwal Cerdas"
                className="w-7 h-7 rounded-[8px] shrink-0 shadow-subtle"
              />
              <span className="text-sm font-semibold text-[#131B2A] tracking-[-0.01em]">
                Penjadwal Cerdas
              </span>
            </div>
            <span className="rounded-full glass-pill px-3 py-1 text-xs text-[#445066] tnum font-medium">
              {kapasitasJamPerHari} jam/hari · WIB
            </span>
          </div>

          {isOffline && (
            <div className="rounded-[12px] bg-[#FFF0D1]/95 border border-[#9A5B00]/20 text-[#5C3700] px-3 py-2 flex items-center gap-2 text-xs font-medium">
              <WifiOff className="w-4 h-4 shrink-0" strokeWidth={1.5} />
              <span>
                Sedang luring · kalender dan hitungan beban tetap aktif
              </span>
            </div>
          )}

          {showInstallBanner && !isOffline && (
            <div className="rounded-[12px] bg-[#DCE7FC]/95 border border-[#2457D6]/20 text-[#13317D] px-3 py-2 flex items-center justify-between gap-2 text-xs">
              <span className="flex items-center gap-2 font-medium">
                <Download className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                Pasang di layar utama untuk akses cepat saat luring
              </span>
              <button
                type="button"
                aria-label="Tutup ajakan pasang aplikasi"
                onClick={onDismissInstall}
                className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 hover:bg-black/5 transition-colors"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Desktop Status Banners */}
      {(isOffline || showInstallBanner) && (
        <div className="hidden lg:block w-full max-w-[1240px] mx-auto px-8 pt-6">
          {isOffline && (
            <div className="rounded-[14px] bg-[#FFF0D1]/95 border border-[#9A5B00]/20 text-[#5C3700] px-4 py-2.5 flex items-center gap-2 text-xs font-medium">
              <WifiOff className="w-4 h-4 shrink-0" strokeWidth={1.5} />
              <span>
                Sedang luring · kalender dan perhitungan beban tetap berjalan
                lokal
              </span>
            </div>
          )}
          {showInstallBanner && !isOffline && (
            <div className="rounded-[14px] bg-[#DCE7FC]/95 border border-[#2457D6]/20 text-[#13317D] px-4 py-2.5 flex items-center justify-between gap-2 text-xs">
              <span className="flex items-center gap-2 font-medium">
                <Download className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                Aplikasi ini mendukung PWA dan dapat dipasang di layar utama
              </span>
              <button
                type="button"
                aria-label="Tutup ajakan pasang aplikasi"
                onClick={onDismissInstall}
                className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 hover:bg-black/5 transition-colors"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>
          )}
        </div>
      )}
    </>
  );
}
