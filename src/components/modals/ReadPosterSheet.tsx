"use client";

import React, { useState } from "react";
import { AlertCircle, FileUp, Lock } from "lucide-react";
import type {
  PosterDate,
  PosterExtraction,
  PosterRole,
  TaskItem,
  EventItem,
} from "@/lib/engine/types";
import {
  LABEL_JENIS,
  buatItemDariPoster,
  isTanggalValid,
  periksaTanggal,
  peranDisarankan,
} from "@/lib/engine/poster";
import { AITag, AppButton, SheetModal } from "@/ui";

export interface PosterConfirmPayload {
  namaAcara: string;
  dokumenId: string;
  tugas: TaskItem[];
  acara: EventItem[];
}

interface ReadPosterSheetProps {
  open: boolean;
  onClose: () => void;
  isOffline: boolean;
  onConfirm: (payload: PosterConfirmPayload) => void;
}

type Tahap = "pilih" | "membaca" | "tinjau";

interface BarisTinjau {
  data: PosterDate;
  dipilih: boolean;
  peran: PosterRole;
}

const MAKS_BYTES = 5 * 1024 * 1024;

const LABEL_PERAN: Record<PosterRole, string> = {
  tenggat: "Tenggat (butuh slot kerja)",
  milestone: "Penanda tanggal",
  acara: "Acara berjam",
};

function labelKeyakinan(k: number): string {
  if (k >= 0.85) return "Keyakinan tinggi";
  if (k >= 0.6) return "Keyakinan sedang";
  return "Keyakinan rendah";
}

function bacaBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const hasil = String(reader.result || "");
      resolve(hasil.slice(hasil.indexOf(",") + 1));
    };
    reader.onerror = () => reject(new Error("Berkas tidak bisa dibaca"));
    reader.readAsDataURL(file);
  });
}

export function ReadPosterSheet({
  open,
  onClose,
  isOffline,
  onConfirm,
}: ReadPosterSheetProps) {
  const [tahap, setTahap] = useState<Tahap>("pilih");
  const [error, setError] = useState<string | null>(null);
  const [setuju, setSetuju] = useState(true);
  const [namaBerkas, setNamaBerkas] = useState("");
  const [sumber, setSumber] = useState<"ai" | "contoh_tersimpan">("ai");
  const [hasil, setHasil] = useState<PosterExtraction | null>(null);
  const [baris, setBaris] = useState<BarisTinjau[]>([]);

  const reset = () => {
    setTahap("pilih");
    setError(null);
    setNamaBerkas("");
    setHasil(null);
    setBaris([]);
  };

  const tutup = () => {
    reset();
    onClose();
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!setuju) {
      setError("Centang persetujuan terlebih dahulu.");
      return;
    }
    if (isOffline) {
      setError("Pembacaan berkas memerlukan koneksi internet.");
      return;
    }
    if (file.size > MAKS_BYTES) {
      setError("Ukuran berkas harus di bawah 5 MB.");
      return;
    }
    setError(null);
    setNamaBerkas(file.name);
    setTahap("membaca");
    try {
      const dataBase64 = await bacaBase64(file);
      const res = await fetch("/api/read-poster", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          namaBerkas: file.name,
          mediaType: file.type,
          dataBase64,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal membaca berkas");
      const ekstraksi = data.hasil as PosterExtraction;
      setHasil(ekstraksi);
      setSumber(data.sumber);
      setBaris(
        ekstraksi.tanggalPenting.map((d) => ({
          data: d,
          dipilih: false,
          peran: peranDisarankan(d),
        }))
      );
      setTahap("tinjau");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal membaca berkas");
      setTahap("pilih");
    }
  };

  const ubahTanggal = (id: string, patch: Partial<PosterDate>) => {
    setBaris((prev) =>
      prev.map((b) => {
        if (b.data.id !== id) return b;
        const baru = periksaTanggal({ ...b.data, ...patch });
        return {
          ...b,
          data: baru,
          dipilih: baru.masalah.length > 0 ? false : b.dipilih,
        };
      })
    );
  };

  const terpilih = baris.filter((b) => b.dipilih);

  const simpan = () => {
    if (!hasil || terpilih.length === 0) return;
    const dokumenId = `dok-${Date.now()}`;
    const { tugas, acara } = buatItemDariPoster(
      hasil.namaAcara,
      dokumenId,
      terpilih.map((b) => ({ tanggal: b.data, peran: b.peran }))
    );
    onConfirm({ namaAcara: hasil.namaAcara, dokumenId, tugas, acara });
    tutup();
  };

  return (
    <SheetModal
      open={open}
      onClose={tutup}
      titleId="poster-sheet-title"
      closeLabel="Tutup baca poster"
      maxWidthClass="sm:max-w-[640px]"
      fullHeightMobile
      header={
        <div className="flex items-center gap-2 pr-2">
          <h2
            id="poster-sheet-title"
            className="text-[18px] font-semibold text-[#131B2A]"
          >
            Baca poster atau guidebook
          </h2>
          <AITag text="Pembacaan AI" />
        </div>
      }
      footer={
        tahap === "tinjau" ? (
          <>
            <AppButton
              tone="primary"
              size="lg"
              fullWidth
              isDisabled={terpilih.length === 0}
              onClick={simpan}
            >
              Masukkan {terpilih.length} tanggal terpilih
            </AppButton>
            <AppButton tone="glass" fullWidth onClick={reset}>
              Baca berkas lain
            </AppButton>
          </>
        ) : (
          <AppButton tone="glass" fullWidth onClick={tutup}>
            Tutup
          </AppButton>
        )
      }
    >
      {error && (
        <div
          role="alert"
          className="rounded-[12px] bg-[#FBE4E1] text-[#7A1812] px-3.5 py-2.5 text-xs font-medium flex items-start gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          {error}
        </div>
      )}

      {tahap !== "tinjau" && (
        <>
          <div className="rounded-[16px] border border-dashed border-[#B8C5D6] glass-subtle p-5 text-center flex flex-col items-center gap-2.5">
            <p className="text-sm font-medium text-[#131B2A]">
              Unggah poster (gambar) atau guidebook (PDF)
            </p>
            <p className="text-xs text-[#5B677D] max-w-[360px]">
              AI mencari tanggal penting beserta sumber dan tingkat keyakinannya.
              Tidak ada yang masuk kalender sebelum kamu memilih.
            </p>
            <label
              className={`mt-1 h-9 px-4 rounded-full text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                tahap === "membaca"
                  ? "bg-[#5B677D] cursor-wait"
                  : "bg-[#2457D6] hover:bg-[#1C48B8] cursor-pointer"
              }`}
            >
              <FileUp className="w-3.5 h-3.5" strokeWidth={1.5} aria-hidden="true" />
              {tahap === "membaca" ? `Membaca ${namaBerkas}...` : "Pilih berkas"}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,application/pdf"
                disabled={tahap === "membaca"}
                onChange={handleFile}
                className="hidden"
              />
            </label>
          </div>

          <label className="flex items-start gap-2.5 rounded-[12px] glass-subtle p-3 text-xs text-[#445066] cursor-pointer">
            <input
              type="checkbox"
              checked={setuju}
              onChange={(e) => setSetuju(e.target.checked)}
              className="mt-0.5 accent-[#2457D6]"
            />
            <span>
              <Lock className="w-3.5 h-3.5 inline mr-1 text-[#5B677D]" strokeWidth={1.5} aria-hidden="true" />
              Saya menyetujui berkas ini dikirim ke layanan AI hanya untuk
              mengekstrak tanggal penting.
            </span>
          </label>
        </>
      )}

      {tahap === "tinjau" && hasil && (
        <>
          <div className="flex flex-col gap-0.5">
            <p className="text-[15px] font-semibold text-[#131B2A]">
              {hasil.namaAcara}
            </p>
            {hasil.penyelenggara && (
              <p className="text-xs text-[#5B677D]">{hasil.penyelenggara}</p>
            )}
            <p className="text-xs text-[#5B677D]">Berkas: {namaBerkas}</p>
          </div>

          {sumber === "contoh_tersimpan" && (
            <div className="rounded-[12px] bg-[#FFF0D1] text-[#5C3700] px-3.5 py-2.5 text-xs">
              Layanan AI belum tersambung, jadi yang tampil adalah hasil contoh
              tersimpan dan bukan isi berkasmu.
            </div>
          )}

          {baris.length === 0 && (
            <p className="text-sm text-[#445066]">
              Tidak ada tanggal penting yang ditemukan di berkas ini.
            </p>
          )}

          <ul className="flex flex-col gap-3">
            {baris.map((b) => {
              const d = b.data;
              const bisaDipilih = d.masalah.length === 0;
              return (
                <li
                  key={d.id}
                  className="rounded-[16px] bg-white/90 hairline p-3.5 flex flex-col gap-2.5"
                >
                  <div className="flex items-start gap-2.5">
                    <input
                      id={`pilih-${d.id}`}
                      type="checkbox"
                      checked={b.dipilih}
                      disabled={!bisaDipilih}
                      onChange={(e) =>
                        setBaris((prev) =>
                          prev.map((x) =>
                            x.data.id === d.id
                              ? { ...x, dipilih: e.target.checked }
                              : x
                          )
                        )
                      }
                      className="mt-1 w-4 h-4 accent-[#2457D6]"
                    />
                    <div className="flex-1 min-w-0">
                      <label
                        htmlFor={`pilih-${d.id}`}
                        className="text-sm font-semibold text-[#131B2A]"
                      >
                        {d.label}
                        <span className="ml-1.5 text-xs font-normal text-[#5B677D]">
                          ({LABEL_JENIS[d.jenis]})
                        </span>
                      </label>
                      <p className="text-xs text-[#445066] tnum">
                        {labelKeyakinan(d.keyakinan)} ·{" "}
                        {Math.round(d.keyakinan * 100)}%
                      </p>
                      <p className="text-xs text-[#5B677D]">
                        Sumber: {d.sumber}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="date"
                      aria-label={`Tanggal ${d.label}`}
                      value={isTanggalValid(d.tanggal) ? d.tanggal : ""}
                      onChange={(e) =>
                        ubahTanggal(d.id, {
                          tanggal: e.target.value || null,
                          tahunTidakDisebut: false,
                        })
                      }
                      className="h-10 rounded-[10px] border border-[rgba(19,27,42,0.14)] bg-white px-2.5 text-sm text-[#131B2A]"
                    />
                    <input
                      type="time"
                      aria-label={`Jam ${d.label}`}
                      value={d.jam ?? ""}
                      onChange={(e) =>
                        ubahTanggal(d.id, { jam: e.target.value || null })
                      }
                      className="h-10 rounded-[10px] border border-[rgba(19,27,42,0.14)] bg-white px-2.5 text-sm text-[#131B2A]"
                    />
                  </div>

                  <select
                    aria-label={`Masuk kalender sebagai (${d.label})`}
                    value={b.peran}
                    onChange={(e) =>
                      setBaris((prev) =>
                        prev.map((x) =>
                          x.data.id === d.id
                            ? { ...x, peran: e.target.value as PosterRole }
                            : x
                        )
                      )
                    }
                    className="h-10 rounded-[10px] border border-[rgba(19,27,42,0.14)] bg-white px-2.5 text-sm text-[#131B2A]"
                  >
                    {(Object.keys(LABEL_PERAN) as PosterRole[]).map((p) => (
                      <option key={p} value={p} disabled={p === "acara" && !d.jam}>
                        {LABEL_PERAN[p]}
                        {p === "acara" && !d.jam ? " (isi jam dulu)" : ""}
                      </option>
                    ))}
                  </select>

                  {d.masalah.map((m) => (
                    <p key={m} className="text-xs font-medium text-[#7A1812]">
                      {m}
                    </p>
                  ))}
                  {d.peringatan.map((m) => (
                    <p key={m} className="text-xs text-[#5C3700]">
                      {m}
                    </p>
                  ))}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </SheetModal>
  );
}
