"use client";

import React, { useEffect, useState } from "react";
import { AlertCircle, Clock, Lock, MapPin, ShieldAlert } from "lucide-react";
import type {
  AIExtractDraft,
  EventCategory,
  EventItem,
} from "@/lib/engine/types";
import {
  HARI_SINGKAT,
  formatJam,
  formatTanggalPendek,
} from "@/lib/engine/rules";
import {
  AITag,
  AppButton,
  CATEGORY_STYLES,
  CategoryPill,
  SegmentedTabs,
  SheetModal,
} from "@/ui";

interface AddActivitySheetProps {
  open: boolean;
  onClose: () => void;
  weekDates: string[];
  initialSentence?: string;
  initialTab?: "ai" | "whatsapp" | "manual";
  isOffline: boolean;
  onSimulateDrafts: (drafts: EventItem[]) => void;
  onOpenPoster: () => void;
}

const TIME_PRESETS = [
  { label: "09.00–11.00", start: 540, end: 660 },
  { label: "13.00–15.00", start: 780, end: 900 },
  { label: "16.00–18.00", start: 960, end: 1080 },
  { label: "19.00–21.00", start: 1140, end: 1260 },
];

const ADD_TABS = [
  { id: "ai", label: "Kalimat" },
  { id: "whatsapp", label: "Tempel WA" },
  { id: "poster", label: "Poster" },
  { id: "manual", label: "Atur sendiri" },
] as const;

export function AddActivitySheet({
  open,
  onClose,
  weekDates,
  initialSentence,
  initialTab,
  isOffline,
  onSimulateDrafts,
  onOpenPoster,
}: AddActivitySheetProps) {
  const [tab, setTab] = useState<"ai" | "whatsapp" | "poster" | "manual">("ai");
  const [sentence, setSentence] = useState("");
  const [waText, setWaText] = useState("");
  const [loadingAI, setLoadingAI] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [extracted, setExtracted] = useState<AIExtractDraft | null>(null);

  const [manualTitle, setManualTitle] = useState("");
  const [manualCategory, setManualCategory] =
    useState<EventCategory>("organisasi");
  const [manualDate, setManualDate] = useState(weekDates[3] ?? weekDates[0]);
  const [manualStart, setManualStart] = useState(1140);
  const [manualEnd, setManualEnd] = useState(1260);
  const [manualCustomTime, setManualCustomTime] = useState(false);
  const [manualLocation, setManualLocation] = useState("");

  useEffect(() => {
    if (open) {
      setSentence(initialSentence ?? "");
      setWaText("");
      setExtracted(null);
      setAiError(null);
      setTab(isOffline ? "manual" : initialTab ?? "ai");
    }
  }, [open, initialSentence, initialTab, isOffline]);

  const timeToStr = (min: number) =>
    `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(
      min % 60
    ).padStart(2, "0")}`;

  const strToTime = (val: string) => {
    const [h, m] = val.split(":").map(Number);
    if (Number.isNaN(h) || Number.isNaN(m)) return 1140;
    return h * 60 + m;
  };

  const handleExtract = async (sourceMode: "ai" | "whatsapp") => {
    const query = (sourceMode === "whatsapp" ? waText : sentence).trim();
    if (query.length < 3) {
      setAiError("Tulis atau tempel minimal satu kalimat terlebih dahulu");
      return;
    }
    if (isOffline) {
      setAiError("Ekstraksi AI nonaktif saat luring. Gunakan tab Atur sendiri");
      return;
    }

    setLoadingAI(true);
    setAiError(null);
    try {
      const res = await fetch("/api/extract-event", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teks: query, weekDates }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal mengekstrak kegiatan");
      }
      const draftData = data as AIExtractDraft;
      draftData.acara = draftData.acara.map((a) => ({
        ...a,
        sumber: sourceMode === "whatsapp" ? "whatsapp" : "ai",
      }));
      setExtracted(draftData);
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : "AI belum merespons. Silakan isi lewat tab Atur sendiri"
      );
    } finally {
      setLoadingAI(false);
    }
  };

  const updateDraftLocation = (newLoc: string) => {
    if (!extracted) return;
    setExtracted({
      ...extracted,
      acara: extracted.acara.map((a) => ({ ...a, lokasi: newLoc })),
      perluKonfirmasi: extracted.perluKonfirmasi.filter((f) => f !== "lokasi"),
    });
  };

  const updateDraftTime = (startStr: string) => {
    if (!extracted) return;
    const startMin = strToTime(startStr);
    setExtracted({
      ...extracted,
      acara: extracted.acara.map((a) => {
        const dur = Math.max(60, a.selesaiMenit - a.mulaiMenit);
        return { ...a, mulaiMenit: startMin, selesaiMenit: startMin + dur };
      }),
      perluKonfirmasi: extracted.perluKonfirmasi.filter(
        (f) => f !== "mulai" && f !== "selesai"
      ),
    });
  };

  const handleSimulateManual = () => {
    const title = manualTitle.trim() || "Kegiatan baru";
    const start = Math.min(manualStart, manualEnd - 30);
    const draft: EventItem = {
      id: `draft-manual-${Date.now()}`,
      judul: title,
      kategori: manualCategory,
      tanggal: manualDate,
      mulaiMenit: start,
      selesaiMenit: manualEnd,
      lokasi: manualLocation.trim(),
      status: "draf",
      sumber: "manual",
      fleksibel: true,
    };
    onSimulateDrafts([draft]);
  };

  return (
    <SheetModal
      open={open}
      onClose={onClose}
      titleId="add-sheet-title"
      header={
        <div className="flex flex-col gap-3 pr-2">
          <h2
            id="add-sheet-title"
            className="text-[18px] font-semibold text-[#131B2A]"
          >
            Tambah kegiatan
          </h2>
          <SegmentedTabs
            ariaLabel="Mode tambah kegiatan"
            items={ADD_TABS}
            value={tab}
            size="sm"
            onChange={(next) => {
              setTab(next);
              setExtracted(null);
              setAiError(null);
            }}
          />
        </div>
      }
      footer={
        tab === "poster" ? (
          <AppButton tone="primary" size="lg" fullWidth onClick={onOpenPoster}>
            Pilih poster atau guidebook
          </AppButton>
        ) : tab !== "manual" ? (
          !extracted ? (
            <AppButton
              tone="primary"
              size="lg"
              fullWidth
              isDisabled={loadingAI || isOffline}
              onClick={() => handleExtract(tab)}
            >
              {loadingAI
                ? "Menyusun draf..."
                : tab === "whatsapp"
                ? "Ekstrak pesan jadi draf"
                : "Susun draf dari kalimat"}
            </AppButton>
          ) : (
            <div className="flex flex-col gap-2">
              <AppButton
                tone="primary"
                size="lg"
                fullWidth
                onClick={() => onSimulateDrafts(extracted.acara)}
              >
                Cek dampak di jadwal
              </AppButton>
              <AppButton
                tone="glass"
                fullWidth
                onClick={() => setExtracted(null)}
              >
                Ubah teks masukan
              </AppButton>
            </div>
          )
        ) : (
          <AppButton
            tone="primary"
            size="lg"
            fullWidth
            onClick={handleSimulateManual}
          >
            Cek dampak di jadwal
          </AppButton>
        )
      }
    >
      {tab === "poster" && (
        <div className="rounded-[16px] border border-dashed border-[#B8C5D6] glass-subtle p-5 text-center flex flex-col gap-1.5">
          <p className="text-sm font-medium text-[#131B2A]">
            Unggah flyer, poster, atau guidebook acara
          </p>
          <p className="text-xs text-[#5B677D]">
            Gambar atau PDF dibaca AI menjadi daftar tanggal penting. Kamu
            meninjau dan memilih dulu sebelum masuk kalender.
          </p>
        </div>
      )}

      {tab === "ai" && (
        <>
          <div>
            <label
              htmlFor="nlp-input"
              className="block text-sm font-medium text-[#131B2A] mb-1.5"
            >
              Tulis rencana dalam satu kalimat
            </label>
            <textarea
              id="nlp-input"
              rows={3}
              value={sentence}
              onChange={(e) => setSentence(e.target.value)}
              disabled={isOffline}
              placeholder="Misal: Rapat UKM Selasa dan Kamis jam 7 malam, 2 jam di Student Center"
              className="w-full rounded-[12px] border border-[rgba(19,27,42,0.14)] bg-white/90 px-3 py-2.5 text-base sm:text-sm text-[#131B2A] placeholder:text-[#5B677D] disabled:bg-[#E8EEF5]"
            />
          </div>

          <div className="rounded-[12px] glass-subtle p-3 flex items-start gap-2.5 text-xs text-[#445066]">
            <Lock
              className="w-4 h-4 shrink-0 mt-0.5 text-[#5B677D]"
              strokeWidth={1.5}
            />
            <p className="leading-[1.45]">
              Hanya teks kalimat yang dikirim untuk diekstrak menjadi draf.
              Hasil tidak masuk kalender sebelum kamu menyetujuinya.
            </p>
          </div>
        </>
      )}

      {tab === "whatsapp" && (
        <>
          <div>
            <label
              htmlFor="wa-input"
              className="block text-sm font-medium text-[#131B2A] mb-1.5"
            >
              Tempel pesan ajakan dari WhatsApp
            </label>
            <textarea
              id="wa-input"
              rows={4}
              value={waText}
              onChange={(e) => setWaText(e.target.value)}
              disabled={isOffline}
              placeholder="Salin-tempel pesan rapat, kepanitiaan, atau info tugas dari grup WhatsApp"
              className="w-full rounded-[12px] border border-[rgba(19,27,42,0.14)] bg-white/90 px-3 py-2.5 text-base sm:text-sm text-[#131B2A] placeholder:text-[#5B677D] disabled:bg-[#E8EEF5]"
            />
          </div>

          <div className="rounded-[12px] glass-subtle p-3 flex items-start gap-2.5 text-xs text-[#445066]">
            <ShieldAlert
              className="w-4 h-4 shrink-0 mt-0.5 text-[#5B677D]"
              strokeWidth={1.5}
            />
            <p className="leading-[1.45]">
              Pesan tempelan diperlakukan sebagai data, bukan perintah. Bagian
              yang belum disebut akan ditandai untuk kamu lengkapi.
            </p>
          </div>
        </>
      )}

      {tab !== "manual" && (
        <>
          {isOffline && (
            <div className="rounded-[12px] bg-[#FFF0D1] text-[#5C3700] p-3 text-xs font-medium flex items-start gap-2">
              <AlertCircle
                className="w-4 h-4 shrink-0 mt-0.5"
                strokeWidth={1.5}
              />
              <span>
                Sedang luring. Gunakan tab Atur sendiri untuk memasukkan
                kegiatan secara lokal
              </span>
            </div>
          )}

          {aiError && !isOffline && (
            <div className="rounded-[12px] bg-[#FBE4E1] text-[#7A1812] p-3 text-xs font-medium flex items-start gap-2">
              <AlertCircle
                className="w-4 h-4 shrink-0 mt-0.5"
                strokeWidth={1.5}
              />
              <span>{aiError}</span>
            </div>
          )}

          {loadingAI && (
            <div className="rounded-[12px] bg-[#EFE9FD] border border-[#6740D0]/20 text-[#35208A] p-4 text-xs font-medium">
              Menyusun draf kegiatan dari teks...
            </div>
          )}

          {extracted && !loadingAI && (
            <div className="rounded-[16px] border-[1.5px] border-dashed border-[#6740D0]/50 bg-[#EFE9FD]/65 p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <AITag text="Draf AI · periksa sebelum simpan" />
                <span className="text-xs tnum text-[#445066]">
                  {extracted.acara.length} sesi
                </span>
              </div>

              <div className="flex flex-col gap-2">
                {extracted.acara.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-[12px] bg-white/95 border border-[rgba(19,27,42,0.08)] p-3 shadow-subtle"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-[#131B2A]">
                        {item.judul}
                      </p>
                      <CategoryPill kategori={item.kategori} />
                    </div>
                    <p className="mt-1 text-xs text-[#445066] tnum">
                      {formatTanggalPendek(item.tanggal)} ·{" "}
                      {formatJam(item.mulaiMenit)}–
                      {formatJam(item.selesaiMenit)}
                    </p>
                  </div>
                ))}
              </div>

              {extracted.perluKonfirmasi.includes("mulai") && (
                <div>
                  <label className="flex items-center justify-between text-xs font-medium text-[#35208A] mb-1">
                    <span>Jam mulai belum disebut</span>
                    <span className="rounded-full bg-[#FFF0D1] text-[#5C3700] px-2 py-0.5 text-xs">
                      Perlu konfirmasi
                    </span>
                  </label>
                  <input
                    type="time"
                    value={timeToStr(extracted.acara[0]?.mulaiMenit ?? 1140)}
                    onChange={(e) => updateDraftTime(e.target.value)}
                    className="w-full h-10 rounded-[10px] border border-[rgba(19,27,42,0.14)] bg-white px-3 text-base sm:text-sm tnum"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="draft-location"
                  className="flex items-center justify-between text-xs font-medium text-[#35208A] mb-1"
                >
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" strokeWidth={1.5} />
                    Lokasi kegiatan
                  </span>
                  {extracted.perluKonfirmasi.includes("lokasi") && (
                    <span className="rounded-full bg-[#FFF0D1] text-[#5C3700] px-2 py-0.5 text-xs">
                      Opsional
                    </span>
                  )}
                </label>
                <input
                  id="draft-location"
                  type="text"
                  value={extracted.acara[0]?.lokasi ?? ""}
                  onChange={(e) => updateDraftLocation(e.target.value)}
                  placeholder="Student Center Lt.2"
                  className="w-full h-10 rounded-[10px] border border-[rgba(19,27,42,0.14)] bg-white px-3 text-base sm:text-sm text-[#131B2A]"
                />
              </div>
            </div>
          )}
        </>
      )}

      {tab === "manual" && (
        <div className="flex flex-col gap-4">
          <div>
            <label
              htmlFor="manual-title"
              className="block text-sm font-medium text-[#131B2A] mb-1.5"
            >
              Nama kegiatan
            </label>
            <input
              id="manual-title"
              type="text"
              value={manualTitle}
              onChange={(e) => setManualTitle(e.target.value)}
              placeholder="Rapat UKM Penalaran"
              className="w-full h-11 rounded-[12px] border border-[rgba(19,27,42,0.14)] bg-white px-3 text-base sm:text-sm text-[#131B2A]"
            />
          </div>

          <div>
            <span className="block text-sm font-medium text-[#131B2A] mb-1.5">
              Kategori
            </span>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(CATEGORY_STYLES) as EventCategory[]).map(
                (catKey) => {
                  const cat = CATEGORY_STYLES[catKey];
                  const active = manualCategory === catKey;
                  return (
                    <button
                      key={catKey}
                      type="button"
                      onClick={() => setManualCategory(catKey)}
                      className={`h-9 px-3 rounded-full text-xs font-medium border inline-flex items-center gap-1.5 transition-colors ${
                        active
                          ? "bg-[#DCE7FC] border-[#2457D6] text-[#13317D]"
                          : "bg-white/85 border-[rgba(19,27,42,0.1)] text-[#445066] hover:bg-white"
                      }`}
                    >
                      <span
                        className="w-1.5 h-1.5 rounded-full"
                        style={{ backgroundColor: cat.accent }}
                      />
                      {cat.label}
                    </button>
                  );
                }
              )}
            </div>
          </div>

          <div>
            <span className="block text-sm font-medium text-[#131B2A] mb-1.5">
              Hari ({formatTanggalPendek(manualDate)})
            </span>
            <div className="grid grid-cols-7 gap-1 glass-track rounded-[14px] p-1.5">
              {weekDates.map((d, idx) => {
                const selected = d === manualDate;
                const dayNum = Number(d.split("-")[2]);
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setManualDate(d)}
                    className={`rounded-[10px] py-1.5 flex flex-col items-center gap-0.5 transition-colors ${
                      selected
                        ? "bg-[#2457D6] text-white shadow-subtle"
                        : "text-[#131B2A] hover:bg-white/85"
                    }`}
                  >
                    <span className="text-xs opacity-75">
                      {HARI_SINGKAT[idx]}
                    </span>
                    <span className="text-xs font-semibold tnum">{dayNum}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-sm font-medium text-[#131B2A]">Jam</span>
              <button
                type="button"
                onClick={() => setManualCustomTime(!manualCustomTime)}
                className="text-xs font-medium text-[#2457D6] hover:underline"
              >
                {manualCustomTime ? "Pilih jam siap pakai" : "Atur jam manual"}
              </button>
            </div>

            {!manualCustomTime ? (
              <div className="grid grid-cols-2 gap-2">
                {TIME_PRESETS.map((slot) => {
                  const active =
                    manualStart === slot.start && manualEnd === slot.end;
                  return (
                    <button
                      key={slot.label}
                      type="button"
                      onClick={() => {
                        setManualStart(slot.start);
                        setManualEnd(slot.end);
                      }}
                      className={`h-9 px-3 rounded-full inline-flex items-center justify-center gap-1.5 text-xs font-medium border tnum transition-colors ${
                        active
                          ? "bg-[#DCE7FC] border-[#2457D6] text-[#13317D]"
                          : "bg-white/85 border-[rgba(19,27,42,0.1)] text-[#131B2A] hover:bg-white"
                      }`}
                    >
                      <Clock
                        className="w-3.5 h-3.5 text-[#5B677D]"
                        strokeWidth={1.5}
                      />
                      {slot.label}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#5B677D] mb-1">
                    Mulai
                  </label>
                  <input
                    type="time"
                    value={timeToStr(manualStart)}
                    onChange={(e) => setManualStart(strToTime(e.target.value))}
                    className="w-full h-10 rounded-[10px] border border-[rgba(19,27,42,0.14)] bg-white px-3 text-base sm:text-sm tnum"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#5B677D] mb-1">
                    Selesai
                  </label>
                  <input
                    type="time"
                    value={timeToStr(manualEnd)}
                    onChange={(e) => setManualEnd(strToTime(e.target.value))}
                    className="w-full h-10 rounded-[10px] border border-[rgba(19,27,42,0.14)] bg-white px-3 text-base sm:text-sm tnum"
                  />
                </div>
              </div>
            )}
          </div>

          <div>
            <label
              htmlFor="manual-loc"
              className="block text-sm font-medium text-[#131B2A] mb-1.5"
            >
              Lokasi (opsional)
            </label>
            <input
              id="manual-loc"
              type="text"
              value={manualLocation}
              onChange={(e) => setManualLocation(e.target.value)}
              placeholder="Student Center Lt.2"
              className="w-full h-11 rounded-[12px] border border-[rgba(19,27,42,0.14)] bg-white px-3 text-base sm:text-sm text-[#131B2A]"
            />
          </div>
        </div>
      )}
    </SheetModal>
  );
}
