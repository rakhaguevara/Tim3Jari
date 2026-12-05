"use client";

import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import type {
  AIExplainOutput,
  AlternativeSlot,
  EventItem,
  SimulationResult,
} from "@/lib/engine/types";
import { formatHariSaja, formatJam, labelPita } from "@/lib/engine/rules";
import { AITag, AppButton, DecisionIcon, LoadBadge, SheetModal } from "@/ui";

interface DecisionSheetProps {
  open: boolean;
  onClose: () => void;
  draftEvents: EventItem[];
  simulation: SimulationResult | null;
  selectedAltId: string | null;
  onSelectAlternative: (alt: AlternativeSlot | null) => void;
  isOffline: boolean;
  onConfirmSave: (eventsToSave: EventItem[], usedAlternative: boolean) => void;
  onCalibration: (feedback: "terlalu_ketat" | "terlalu_longgar") => void;
}

export function DecisionSheet({
  open,
  onClose,
  draftEvents,
  simulation,
  selectedAltId,
  onSelectAlternative,
  isOffline,
  onConfirmSave,
  onCalibration,
}: DecisionSheetProps) {
  const [aiExplain, setAiExplain] = useState<AIExplainOutput | null>(null);
  const [loadingExplain, setLoadingExplain] = useState(false);
  const [calibrationGiven, setCalibrationGiven] = useState<string | null>(null);
  const [confirmHardOverride, setConfirmHardOverride] = useState(false);

  useEffect(() => {
    if (!open || !simulation) return;
    setCalibrationGiven(null);
    setConfirmHardOverride(false);

    if (isOffline) {
      setAiExplain({
        ringkasan: simulation.penjelasanCadangan,
        langkahSaran: simulation.langkahCadangan,
        sumber: "templat_cadangan",
      });
      setLoadingExplain(false);
      return;
    }

    let cancelled = false;
    setLoadingExplain(true);

    fetch("/api/explain-result", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ simulation }),
    })
      .then((r) => {
        if (!r.ok) throw new Error("fallback");
        return r.json();
      })
      .then((data: AIExplainOutput) => {
        if (!cancelled) setAiExplain(data);
      })
      .catch(() => {
        if (!cancelled) {
          setAiExplain({
            ringkasan: simulation.penjelasanCadangan,
            langkahSaran: simulation.langkahCadangan,
            sumber: "templat_cadangan",
          });
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingExplain(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, simulation, isOffline]);

  if (!simulation) return null;

  const decisionConfig =
    simulation.keputusan === "aman"
      ? {
          bg: "bg-[#E3F3EA]",
          fg: "text-[#124D31]",
          border: "border-[#1E7A4F]/22",
          title: "Aman",
          subtitle: "Kegiatan ini muat di jadwalmu",
        }
      : simulation.keputusan === "bisa_dengan_syarat"
      ? {
          bg: "bg-[#FFF0D1]",
          fg: "text-[#5C3700]",
          border: "border-[#B4690E]/22",
          title: "Bisa dengan syarat",
          subtitle:
            simulation.alasan[0]?.teks ??
            "Bisa diambil dengan satu penyesuaian jadwal",
        }
      : {
          bg: "bg-[#FBE4E1]",
          fg: "text-[#7A1812]",
          border: "border-[#C9342B]/22",
          title: "Pertimbangkan ulang",
          subtitle: "Jadwalmu sudah penuh di hari ini. Lihat opsi alternatif",
        };

  const weeklyDelta = simulation.sesudah.skor - simulation.sebelum.skor;
  const hasHardConflict = simulation.konflikBaru.some(
    (c) => c.level === "keras"
  );
  const selectedAlt = simulation.slotAlternatif.find(
    (a) => a.id === selectedAltId
  );

  const handlePrimarySave = () => {
    if (selectedAlt) {
      onConfirmSave(selectedAlt.draftEventsAdjusted, true);
      return;
    }
    if (hasHardConflict && !confirmHardOverride) {
      setConfirmHardOverride(true);
      return;
    }
    onConfirmSave(draftEvents, false);
  };

  return (
    <SheetModal
      open={open}
      onClose={onClose}
      titleId="decision-sheet-title"
      closeLabel="Tutup kartu keputusan"
      maxWidthClass="sm:max-w-[580px]"
      fullHeightMobile
      header={
        <span className="text-xs text-[#5B677D] block pt-1.5">
          Simulasi draf · kalender asli belum berubah
        </span>
      }
      footer={
        <>
          <AppButton
            tone="primary"
            size="lg"
            fullWidth
            onClick={handlePrimarySave}
          >
            {selectedAlt
              ? `Jadwalkan di ${formatHariSaja(
                  selectedAlt.keTanggal
                )} ${formatJam(selectedAlt.mulaiMenit)}`
              : confirmHardOverride
              ? "Tetap simpan meski bentrok"
              : "Jadwalkan ke kalender"}
          </AppButton>

          <div className="grid grid-cols-2 gap-2">
            {selectedAlt && (
              <AppButton
                tone="glass"
                fullWidth
                onClick={() => onConfirmSave(draftEvents, false)}
              >
                Simpan jadwal awal
              </AppButton>
            )}
            <AppButton
              tone="glass"
              fullWidth
              onClick={onClose}
              className={selectedAlt ? "" : "col-span-2"}
            >
              Batal
            </AppButton>
          </div>
        </>
      }
    >
      {/* 1. Decision Header */}
      <div
        className={`rounded-[16px] border p-4 ${decisionConfig.bg} ${decisionConfig.fg} ${decisionConfig.border}`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <DecisionIcon keputusan={simulation.keputusan} />
            <h2
              id="decision-sheet-title"
              className="text-[20px] font-semibold leading-[1.25] tracking-[-0.01em]"
            >
              {decisionConfig.title}
            </h2>
          </div>
          <span className="rounded-full bg-white/85 px-2.5 py-0.5 text-xs font-medium text-[#131B2A]">
            Perkiraan
          </span>
        </div>
        <p className="mt-2 text-sm leading-[1.5]">{decisionConfig.subtitle}</p>
      </div>

      {/* 2. Before vs After Numeric Comparison */}
      <div className="rounded-[16px] glass-subtle p-4">
        <h3 className="text-xs font-medium text-[#5B677D] mb-3">
          Perbandingan sebelum dan sesudah (mesin aturan)
        </h3>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-[12px] bg-white/85 border border-[rgba(19,27,42,0.07)] p-3">
            <span className="text-xs text-[#5B677D]">Sebelum</span>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-[28px] font-semibold leading-none tracking-[-0.02em] text-[#131B2A] tnum">
                {simulation.sebelum.skor}
              </span>
              <span className="text-xs text-[#5B677D] tnum">/ 100</span>
            </div>
            <div className="mt-2">
              <LoadBadge
                skor={simulation.sebelum.skor}
                pita={simulation.sebelum.pita}
              />
            </div>
          </div>

          <div
            className={`rounded-[12px] p-3 border ${
              simulation.sesudah.pita === "overload"
                ? "overload-hatch border-[#C9342B]/30"
                : "bg-white/85 border-[rgba(19,27,42,0.07)]"
            }`}
          >
            <span className="text-xs text-[#5B677D]">Sesudah draf</span>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-[28px] font-semibold leading-none tracking-[-0.02em] text-[#131B2A] tnum">
                {simulation.sesudah.skor}
              </span>
              <span className="text-xs text-[#445066] tnum">
                {weeklyDelta > 0
                  ? `+${weeklyDelta}`
                  : weeklyDelta === 0
                  ? "+0"
                  : weeklyDelta}{" "}
                poin vs sebelumnya
              </span>
            </div>
            <div className="mt-2">
              <LoadBadge
                skor={simulation.sesudah.skor}
                pita={simulation.sesudah.pita}
              />
            </div>
          </div>
        </div>

        {simulation.hariTerdampak.length > 0 && (
          <div className="mt-3 pt-3 border-t border-[rgba(19,27,42,0.08)] flex flex-col gap-1.5">
            {simulation.hariTerdampak.map((h) => (
              <div
                key={h.tanggal}
                className={`flex items-center justify-between rounded-[10px] px-3 py-2 text-xs ${
                  h.pitaSesudah === "overload"
                    ? "overload-hatch"
                    : "bg-white/80"
                }`}
              >
                <span className="font-medium text-[#131B2A]">
                  {formatHariSaja(h.tanggal)}
                </span>
                <span className="inline-flex items-center gap-2 tnum">
                  <span className="text-[#445066]">
                    {h.skorSebelum} ({labelPita(h.pitaSebelum)})
                  </span>
                  <ArrowRight
                    className="w-3.5 h-3.5 text-[#5B677D]"
                    strokeWidth={1.5}
                  />
                  <span className="font-semibold text-[#131B2A]">
                    {h.skorSesudah} ({labelPita(h.pitaSesudah)})
                  </span>
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 3. Numeric Reasons from Rule Engine */}
      <div className="rounded-[16px] glass-subtle p-4">
        <h3 className="text-xs font-medium text-[#5B677D] mb-2.5">
          Alasan berbasis angka
        </h3>
        <ul className="flex flex-col gap-2">
          {simulation.alasan.map((r, i) => (
            <li
              key={`${r.kode}-${i}`}
              className="flex items-start gap-2 text-sm text-[#131B2A] leading-[1.45]"
            >
              {r.kode === "BENTROK_KERAS" ||
              r.kode === "MINGGU_RAWAN" ||
              r.kode === "HARI_OVERLOAD_BARU" ? (
                <AlertCircle
                  className="w-4 h-4 text-[#C9342B] shrink-0 mt-0.5"
                  strokeWidth={1.6}
                />
              ) : r.kode === "AMAN_MUAT" ? (
                <CheckCircle2
                  className="w-4 h-4 text-[#1E7A4F] shrink-0 mt-0.5"
                  strokeWidth={1.6}
                />
              ) : (
                <AlertTriangle
                  className="w-4 h-4 text-[#B4690E] shrink-0 mt-0.5"
                  strokeWidth={1.6}
                />
              )}
              <span>{r.teks}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* 4. Quiet Separated AI Explanation Block */}
      <div className="rounded-[16px] bg-[#EFE9FD]/85 border border-[#6740D0]/20 p-3.5">
        <div className="flex items-center justify-between gap-2 mb-2">
          <AITag text="Penjelasan AI" />
          {aiExplain?.sumber === "templat_cadangan" && (
            <span className="text-xs text-[#35208A]/80">
              Teks cadangan lokal
            </span>
          )}
        </div>

        {loadingExplain ? (
          <p className="text-xs text-[#35208A]">
            Menyusun penjelasan dari angka mesin aturan...
          </p>
        ) : (
          <div className="text-sm text-[#2A186E] leading-[1.5] space-y-1.5">
            {aiExplain?.sumber === "templat_cadangan" && (
              <p className="text-xs font-medium text-[#35208A]">
                Penjelasan otomatis belum tersedia. Berikut ringkasan
                hitungannya:
              </p>
            )}
            <p>{aiExplain?.ringkasan ?? simulation.penjelasanCadangan}</p>
            {(aiExplain?.langkahSaran ?? simulation.langkahCadangan).map(
              (step, idx) => (
                <p key={idx} className="text-xs font-medium text-[#35208A]">
                  Saran: {step}
                </p>
              )
            )}
          </div>
        )}
      </div>

      {/* 5. Alternative Slots */}
      {simulation.slotAlternatif.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-semibold text-[#131B2A]">
              Slot alternatif lebih lega
            </h3>
            {selectedAltId && (
              <button
                type="button"
                onClick={() => onSelectAlternative(null)}
                className="text-xs font-medium text-[#2457D6] hover:underline"
              >
                Kembalikan jadwal awal
              </button>
            )}
          </div>

          <div className="flex flex-col gap-2">
            {simulation.slotAlternatif.map((alt) => {
              const chosen = selectedAltId === alt.id;
              return (
                <button
                  key={alt.id}
                  type="button"
                  onClick={() => onSelectAlternative(chosen ? null : alt)}
                  className={`min-h-[48px] w-full rounded-[14px] border px-3.5 py-2.5 text-left flex items-center justify-between gap-2 transition-colors ${
                    chosen
                      ? "bg-[#DCE7FC]/90 border-[#2457D6] text-[#13317D] shadow-subtle"
                      : "glass-subtle interactive-row text-[#131B2A]"
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium flex items-center gap-2">
                      {chosen ? (
                        <Check
                          className="w-4 h-4 text-[#2457D6] shrink-0"
                          strokeWidth={1.75}
                        />
                      ) : (
                        <Clock
                          className="w-4 h-4 text-[#5B677D] shrink-0"
                          strokeWidth={1.5}
                        />
                      )}
                      <span className="truncate">{alt.label}</span>
                    </p>
                    <p className="text-xs text-[#445066] mt-0.5 tnum">
                      {formatHariSaja(alt.keTanggal)} menjadi {alt.skorHariBaru}{" "}
                      ({labelPita(alt.pitaHariBaru)}) · minggu{" "}
                      {alt.skorMingguBaru}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 6. Calibration */}
      <div className="rounded-[14px] glass-subtle px-3.5 py-2.5 flex items-center justify-between gap-2">
        <span className="text-xs text-[#445066]">
          {calibrationGiven
            ? "Masukanmu sudah dicatat"
            : "Apakah estimasi ini terasa pas?"}
        </span>
        {!calibrationGiven && (
          <div className="flex items-center gap-1.5 shrink-0">
            <AppButton
              tone="glass"
              size="sm"
              onClick={() => {
                setCalibrationGiven("terlalu_ketat");
                onCalibration("terlalu_ketat");
              }}
            >
              <ThumbsDown
                className="w-3.5 h-3.5 text-[#5B677D]"
                strokeWidth={1.5}
              />
              Terlalu ketat
            </AppButton>
            <AppButton
              tone="glass"
              size="sm"
              onClick={() => {
                setCalibrationGiven("terlalu_longgar");
                onCalibration("terlalu_longgar");
              }}
            >
              <ThumbsUp
                className="w-3.5 h-3.5 text-[#5B677D]"
                strokeWidth={1.5}
              />
              Terlalu longgar
            </AppButton>
          </div>
        )}
      </div>

      {confirmHardOverride && (
        <div className="rounded-[12px] bg-[#FBE4E1] text-[#7A1812] p-3 text-xs font-medium">
          Terdapat bentrok jam langsung. Tekan tombol simpan sekali lagi bila
          tetap ingin menjadwalkannya apa adanya.
        </div>
      )}
    </SheetModal>
  );
}
