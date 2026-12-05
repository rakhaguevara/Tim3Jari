"use client";

import React from "react";
import { ShieldCheck } from "lucide-react";
import { AppButton, GlassCard } from "@/ui";

/** Penjelasan singkat data sebelum pengguna memasukkan jadwal pertama (PRD: kebutuhan privasi). */
export function PrivacyNotice({ onDismiss }: { onDismiss: () => void }) {
  return (
    <GlassCard className="flex flex-col gap-2.5">
      <div className="flex items-center gap-2">
        <ShieldCheck className="w-4 h-4 text-[#5B677D]" strokeWidth={1.5} aria-hidden="true" />
        <h2 className="text-[15px] font-semibold text-[#131B2A]">
          Tentang datamu
        </h2>
      </div>
      <ul className="text-xs text-[#445066] leading-[1.55] list-disc pl-4 flex flex-col gap-0.5">
        <li>Jadwal dan skor dihitung di perangkatmu, tanpa AI.</li>
        <li>
          Ke layanan AI hanya dikirim teks atau berkas yang kamu pilih sendiri,
          dan hanya setelah kamu setuju.
        </li>
        <li>Hasil AI selalu kamu periksa dulu sebelum masuk kalender.</li>
        <li>Kamu bisa menghapus seluruh datamu kapan saja dari tab Profil.</li>
      </ul>
      <div>
        <AppButton tone="glass" size="sm" onClick={onDismiss}>
          Mengerti
        </AppButton>
      </div>
    </GlassCard>
  );
}
