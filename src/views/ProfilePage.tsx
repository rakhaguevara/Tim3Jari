"use client";

import React, { useState } from "react";
import {
  CalendarSync,
  FileUp,
  Minus,
  Plus,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import type { CapacityProfile, DemoPersona } from "@/lib/engine/types";
import { AppButton, GlassCard, SwitchToggle } from "@/ui";

interface ProfilePageProps {
  profile: CapacityProfile;
  onUpdateProfile: (next: CapacityProfile) => void;
  isOffline: boolean;
  googleConnected: boolean;
  googleAutoExport: boolean;
  onConnectGoogle: () => void;
  onDisconnectGoogle: () => void;
  onToggleGoogleExport: () => void;
  onOpenImportSheet: () => void;
  onClearAllData: () => void;
  personas: DemoPersona[];
  activePersonaId: string;
  onSwitchPersona: (id: string) => void;
}

export function ProfilePage({
  profile,
  onUpdateProfile,
  isOffline,
  googleConnected,
  googleAutoExport,
  onConnectGoogle,
  onDisconnectGoogle,
  onToggleGoogleExport,
  onOpenImportSheet,
  onClearAllData,
  personas,
  activePersonaId,
  onSwitchPersona,
}: ProfilePageProps) {
  const [confirmClear, setConfirmClear] = useState(false);

  const adjust = (
    field: "kapasitasJamPerHari" | "jedaMinMenit" | "tidurMinJam",
    delta: number,
    min: number,
    max: number
  ) => {
    const nextVal = Math.max(min, Math.min(max, profile[field] + delta));
    onUpdateProfile({ ...profile, [field]: nextVal });
  };

  return (
    <div className="flex flex-col gap-5 px-4 sm:px-6 lg:px-8 pb-pwa-dock lg:pb-12">
      <header>
        <h1 className="text-[24px] lg:text-[28px] font-semibold leading-[1.2] tracking-[-0.025em] text-[#131B2A]">
          Profil kapasitas
        </h1>
        <p className="mt-1 text-sm text-[#445066] leading-[1.5]">
          Mengubah batas harian langsung memperbarui skor beban di seluruh layar
        </p>
      </header>

      <GlassCard className="flex flex-col gap-3">
        <div>
          <h2 className="text-[15px] font-semibold text-[#131B2A]">Mode demo</h2>
          <p className="text-xs text-[#5B677D] mt-0.5">
            Tanpa login. Pilih persona untuk memuat data contohnya; perubahan di
            sesi sebelumnya dikembalikan.
          </p>
        </div>
        <div role="radiogroup" aria-label="Persona demo" className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {personas.map((p) => {
            const aktif = p.id === activePersonaId;
            return (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={aktif}
                onClick={() => onSwitchPersona(p.id)}
                className={`text-left rounded-[14px] border px-3.5 py-3 transition-colors ${
                  aktif
                    ? "bg-[#DCE7FC] border-[#2457D6]"
                    : "bg-white/85 border-[rgba(19,27,42,0.12)] hover:bg-white"
                }`}
              >
                <p className="text-sm font-semibold text-[#131B2A]">
                  {p.nama} · {p.peran}
                </p>
                <p className="text-xs text-[#445066] mt-0.5 leading-[1.45]">
                  {p.ringkasan}
                </p>
              </button>
            );
          })}
        </div>
      </GlassCard>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Left Column: Capacity Stepper Controls */}
        <GlassCard className="flex flex-col divide-y divide-[rgba(19,27,42,0.08)]">
          <div className="pb-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-[#131B2A]">
                Jam aktif per hari
              </p>
              <p className="text-xs text-[#5B677D] mt-0.5 leading-[1.45]">
                Nilai baku 8 jam berdasarkan survei mahasiswa
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <AppButton
                tone="glass"
                isIconOnly
                aria-label="Kurangi jam aktif"
                onClick={() => adjust("kapasitasJamPerHari", -1, 4, 14)}
              >
                <Minus className="w-4 h-4" strokeWidth={1.6} />
              </AppButton>
              <span className="w-14 text-center text-sm font-semibold tnum text-[#131B2A]">
                {profile.kapasitasJamPerHari} jam
              </span>
              <AppButton
                tone="glass"
                isIconOnly
                aria-label="Tambah jam aktif"
                onClick={() => adjust("kapasitasJamPerHari", 1, 4, 14)}
              >
                <Plus className="w-4 h-4" strokeWidth={1.6} />
              </AppButton>
            </div>
          </div>

          <div className="py-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-[#131B2A]">
                Jeda minimum antar-kegiatan
              </p>
              <p className="text-xs text-[#5B677D] mt-0.5 leading-[1.45]">
                Nilai baku 30 menit, ditambah 30 menit bila beda lokasi
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <AppButton
                tone="glass"
                isIconOnly
                aria-label="Kurangi jeda minimum"
                onClick={() => adjust("jedaMinMenit", -10, 10, 60)}
              >
                <Minus className="w-4 h-4" strokeWidth={1.6} />
              </AppButton>
              <span className="w-14 text-center text-sm font-semibold tnum text-[#131B2A]">
                {profile.jedaMinMenit} mnt
              </span>
              <AppButton
                tone="glass"
                isIconOnly
                aria-label="Tambah jeda minimum"
                onClick={() => adjust("jedaMinMenit", 10, 10, 60)}
              >
                <Plus className="w-4 h-4" strokeWidth={1.6} />
              </AppButton>
            </div>
          </div>

          <div className="pt-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-[#131B2A]">
                Jam tidur minimum
              </p>
              <p className="text-xs text-[#5B677D] mt-0.5 leading-[1.45]">
                Dipakai mendeteksi acara malam yang memotong istirahat
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <AppButton
                tone="glass"
                isIconOnly
                aria-label="Kurangi tidur minimum"
                onClick={() => adjust("tidurMinJam", -1, 5, 10)}
              >
                <Minus className="w-4 h-4" strokeWidth={1.6} />
              </AppButton>
              <span className="w-14 text-center text-sm font-semibold tnum text-[#131B2A]">
                {profile.tidurMinJam} jam
              </span>
              <AppButton
                tone="glass"
                isIconOnly
                aria-label="Tambah tidur minimum"
                onClick={() => adjust("tidurMinJam", 1, 5, 10)}
              >
                <Plus className="w-4 h-4" strokeWidth={1.6} />
              </AppButton>
            </div>
          </div>

          <div className="pt-4 mt-4 flex items-center justify-between text-xs text-[#5B677D]">
            <span>Zona waktu</span>
            <span className="tnum text-[#131B2A] font-medium">
              WIB ({profile.zonaWaktu})
            </span>
          </div>
        </GlassCard>

        {/* Right Column: Google Calendar, Import & Privacy */}
        <div className="flex flex-col gap-4">
          <GlassCard className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CalendarSync
                  className="w-4 h-4 text-[#5B677D]"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <h2 className="text-[15px] font-semibold text-[#131B2A]">
                  Sinkron dan impor jadwal
                </h2>
              </div>
              {googleConnected && (
                <span className="rounded-full bg-[#E3F3EA] text-[#124D31] px-2.5 py-0.5 text-xs font-medium">
                  Terhubung
                </span>
              )}
            </div>

            {!googleConnected ? (
              <div className="rounded-[16px] glass-subtle p-4 flex flex-col gap-3">
                <p className="text-xs text-[#445066] leading-[1.5]">
                  Hubungkan Google Calendar untuk mengimpor acara secara
                  terstruktur tanpa AI, lalu hitung ulang bentrok dan skor
                  beban.
                </p>
                <AppButton
                  tone="primary"
                  fullWidth
                  isDisabled={isOffline}
                  onClick={onConnectGoogle}
                >
                  Hubungkan Google Calendar
                </AppButton>
              </div>
            ) : (
              <div className="rounded-[16px] bg-[#E3F3EA]/80 border border-[#1E7A4F]/20 p-4 flex flex-col gap-2.5">
                <p className="text-xs font-semibold text-[#124D31]">
                  Akun Google Calendar tersambung
                </p>
                <SwitchToggle
                  label="Ekspor acara terkonfirmasi ke Google Calendar"
                  isSelected={googleAutoExport}
                  onChange={() => onToggleGoogleExport()}
                />
                <button
                  type="button"
                  onClick={onDisconnectGoogle}
                  className="text-xs font-medium text-[#7A1812] self-start hover:underline"
                >
                  Putuskan koneksi
                </button>
              </div>
            )}

            <AppButton tone="glass" fullWidth onClick={onOpenImportSheet}>
              <FileUp
                className="w-4 h-4 text-[#5B677D]"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              Impor tangkapan layar KRS atau berkas .ics
            </AppButton>
          </GlassCard>

          <GlassCard className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <ShieldCheck
                className="w-4 h-4 text-[#5B677D]"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <h2 className="text-[15px] font-semibold text-[#131B2A]">
                Privasi data
              </h2>
            </div>
            <p className="text-xs text-[#445066] leading-[1.5]">
              Jadwalmu bersifat pribadi. Perhitungan bentrok dan skor berjalan
              lokal di browser. Kamu memegang kendali penuh untuk menghapus
              seluruh data kapan saja.
            </p>

            {!confirmClear ? (
              <AppButton
                tone="danger-soft"
                fullWidth
                onClick={() => setConfirmClear(true)}
              >
                <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                Hapus semua data jadwal saya
              </AppButton>
            ) : (
              <div className="rounded-[16px] bg-[#FBE4E1] p-4 flex flex-col gap-2.5">
                <p className="text-xs font-medium text-[#7A1812]">
                  Kosongkan semua acara dan tugas di sesi ini?
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <AppButton
                    tone="danger"
                    size="sm"
                    fullWidth
                    onClick={() => {
                      onClearAllData();
                      setConfirmClear(false);
                    }}
                  >
                    Ya, hapus semua
                  </AppButton>
                  <AppButton
                    tone="glass"
                    size="sm"
                    fullWidth
                    onClick={() => setConfirmClear(false)}
                  >
                    Batal
                  </AppButton>
                </div>
              </div>
            )}
          </GlassCard>
        </div>
      </div>
    </div>
  );
}
