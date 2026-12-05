"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  CheckSquare,
  FileUp,
  Image as ImageIcon,
  Lock,
  Square,
} from "lucide-react";
import type { EventItem, KrsExtractedRow } from "@/lib/engine/types";
import { parseIcsText } from "@/lib/engine/ics-and-scheduler";
import { formatJam, formatTanggalPendek } from "@/lib/engine/rules";
import { AITag, AppButton, SegmentedTabs, SheetModal } from "@/ui";

interface ImportScheduleSheetProps {
  open: boolean;
  onClose: () => void;
  weekDates: string[];
  isOffline: boolean;
  onConfirmImport: (events: EventItem[], sourceLabel: string) => void;
}

const IMPORT_TABS = [
  { id: "krs", label: "Tangkapan layar KRS" },
  { id: "ics", label: "Berkas .ics" },
] as const;

export function ImportScheduleSheet({
  open,
  onClose,
  weekDates,
  isOffline,
  onConfirmImport,
}: ImportScheduleSheetProps) {
  const [mode, setMode] = useState<"krs" | "ics">("krs");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rows, setRows] = useState<KrsExtractedRow[]>([]);
  const [fileName, setFileName] = useState<string>("");
  const [consentChecked, setConsentChecked] = useState(true);

  const resetResults = () => {
    setRows([]);
    setError(null);
    setFileName("");
  };

  const handleReadKrs = async (chosenName: string) => {
    if (!consentChecked) {
      setError("Centang persetujuan impor terlebih dahulu");
      return;
    }
    if (isOffline) {
      setError(
        "Pembacaan tangkapan layar KRS memerlukan koneksi internet. Gunakan impor berkas .ics saat luring"
      );
      return;
    }

    setLoading(true);
    setError(null);
    setFileName(chosenName);
    try {
      const res = await fetch("/api/read-krs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ namaBerkas: chosenName, weekDates }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal membaca KRS");
      setRows(data.baris as KrsExtractedRow[]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal membaca tangkapan layar KRS"
      );
    } finally {
      setLoading(false);
    }
  };

  const handleKrsFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    handleReadKrs(file.name);
  };

  const handleIcsFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setError(null);
      setFileName(file.name);
      const parsed = parseIcsText(String(reader.result || ""), weekDates);
      if (parsed.length === 0) {
        setError("Tidak ditemukan acara pada berkas .ics tersebut");
        return;
      }
      setRows(parsed);
    };
    reader.readAsText(file);
  };

  const toggleRow = (id: string) => {
    setRows((prev) =>
      prev.map((r) => (r.id === id ? { ...r, dipilih: !r.dipilih } : r))
    );
  };

  const selectedRows = rows.filter((r) => r.dipilih);

  const handleConfirm = () => {
    if (selectedRows.length === 0) return;
    const imported: EventItem[] = selectedRows.map((r) => ({
      id: r.id,
      judul: r.judul,
      kategori: "kuliah",
      tanggal: r.tanggal,
      mulaiMenit: r.mulaiMenit,
      selesaiMenit: r.selesaiMenit,
      lokasi: r.lokasi,
      status: "aktif",
      sumber: mode === "krs" ? "krs" : "ics",
      sumberAI: mode === "krs",
    }));
    onConfirmImport(
      imported,
      mode === "krs" ? "Tangkapan layar KRS" : "Berkas .ics"
    );
    resetResults();
    onClose();
  };

  return (
    <SheetModal
      open={open}
      onClose={onClose}
      titleId="import-sheet-title"
      closeLabel="Tutup impor jadwal"
      header={
        <div className="flex flex-col gap-3 pr-2">
          <div className="flex items-center gap-2">
            <h2
              id="import-sheet-title"
              className="text-[18px] font-semibold text-[#131B2A]"
            >
              Impor jadwal
            </h2>
            {mode === "krs" && <AITag text="Pembacaan AI" />}
          </div>
          <SegmentedTabs
            ariaLabel="Sumber impor jadwal"
            items={IMPORT_TABS}
            value={mode}
            size="sm"
            onChange={(next) => {
              setMode(next);
              resetResults();
            }}
          />
        </div>
      }
      footer={
        <>
          <AppButton
            tone="primary"
            size="lg"
            fullWidth
            isDisabled={selectedRows.length === 0}
            onClick={handleConfirm}
          >
            Simpan {selectedRows.length} acara dan hitung ulang
          </AppButton>
          <AppButton tone="glass" fullWidth onClick={onClose}>
            Tutup
          </AppButton>
        </>
      }
    >
      {mode === "krs" ? (
        <>
          <div className="rounded-[16px] border border-dashed border-[#B8C5D6] glass-subtle p-5 text-center flex flex-col items-center gap-2.5">
            <ImageIcon className="w-6 h-6 text-[#5B677D]" strokeWidth={1.5} />
            <p className="text-sm font-medium text-[#131B2A]">
              Unggah tangkapan layar KRS kuliah
            </p>
            <p className="text-xs text-[#5B677D] max-w-[340px]">
              AI mengekstrak mata kuliah, hari, jam, dan ruang. Periksa seluruh
              baris sebelum disimpan.
            </p>
            <label className="mt-1 h-9 px-4 rounded-full bg-[#2457D6] text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#1C48B8] transition-colors">
              <FileUp className="w-3.5 h-3.5" strokeWidth={1.5} />
              Pilih gambar KRS
              <input
                type="file"
                accept="image/*"
                onChange={handleKrsFileChange}
                className="hidden"
              />
            </label>
          </div>

          <label className="flex items-start gap-2.5 rounded-[12px] glass-subtle p-3 text-xs text-[#445066] cursor-pointer">
            <input
              type="checkbox"
              checked={consentChecked}
              onChange={(e) => setConsentChecked(e.target.checked)}
              className="mt-0.5 accent-[#2457D6]"
            />
            <span>
              <Lock
                className="w-3.5 h-3.5 inline mr-1 text-[#5B677D]"
                strokeWidth={1.5}
              />
              Saya menyetujui gambar KRS dikirim ke layanan AI hanya untuk
              ekstraksi jadwal dan tidak disimpan di log server.
            </span>
          </label>
        </>
      ) : (
        <div className="rounded-[16px] border border-dashed border-[#B8C5D6] glass-subtle p-5 text-center flex flex-col items-center gap-2.5">
          <CalendarDays className="w-6 h-6 text-[#5B677D]" strokeWidth={1.5} />
          <p className="text-sm font-medium text-[#131B2A]">
            Impor berkas kalender (.ics)
          </p>
          <p className="text-xs text-[#5B677D] max-w-[340px]">
            Diurai langsung di browser tanpa AI sehingga tetap berfungsi saat
            luring.
          </p>
          <label className="mt-1 h-9 px-4 rounded-full bg-[#2457D6] text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#1C48B8] transition-colors">
            <FileUp className="w-3.5 h-3.5" strokeWidth={1.5} />
            Pilih berkas .ics
            <input
              type="file"
              accept=".ics,text/calendar"
              onChange={handleIcsFileChange}
              className="hidden"
            />
          </label>
        </div>
      )}

      {error && (
        <div className="rounded-[12px] bg-[#FBE4E1] text-[#7A1812] p-3 text-xs font-medium flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
          <span>{error}</span>
        </div>
      )}

      {loading && (
        <div className="rounded-[12px] bg-[#EFE9FD] border border-[#6740D0]/20 text-[#35208A] p-4 text-xs font-medium">
          Membaca jadwal mata kuliah dari {fileName}...
        </div>
      )}

      {rows.length > 0 && !loading && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#131B2A]">
              {fileName} ({selectedRows.length}/{rows.length} dipilih)
            </span>
            <span className="text-[#5B677D]">
              Hapus centang jika ada yang keliru
            </span>
          </div>

          {rows.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => toggleRow(r.id)}
              className={`rounded-[12px] border p-3 text-left flex items-start gap-3 transition-colors ${
                r.dipilih
                  ? "bg-[#DCE7FC]/75 border-[#2457D6]/40"
                  : "bg-white/75 border-[rgba(19,27,42,0.08)] opacity-60"
              }`}
            >
              {r.dipilih ? (
                <CheckSquare
                  className="w-4 h-4 text-[#2457D6] shrink-0 mt-0.5"
                  strokeWidth={1.75}
                />
              ) : (
                <Square
                  className="w-4 h-4 text-[#5B677D] shrink-0 mt-0.5"
                  strokeWidth={1.5}
                />
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium text-[#131B2A] truncate">
                    {r.judul}
                  </p>
                  {mode === "krs" && (
                    <span className="text-xs tnum text-[#35208A] font-medium shrink-0">
                      {Math.round(r.keyakinan * 100)}%
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#445066] mt-0.5 tnum">
                  {formatTanggalPendek(r.tanggal)} · {formatJam(r.mulaiMenit)}–
                  {formatJam(r.selesaiMenit)}
                  {r.lokasi ? ` · ${r.lokasi}` : ""}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}
    </SheetModal>
  );
}
