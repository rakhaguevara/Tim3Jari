"use client";

import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Building2,
  CalendarRange,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  ClipboardCheck,
  History,
  Square,
} from "lucide-react";
import type {
  CapacityProfile,
  EventItem,
  OrgTemplate,
  SimulationHistoryItem,
  WeeklyScore,
} from "@/lib/engine/types";
import {
  HARI_SINGKAT,
  formatAngka,
  formatJam,
  formatTanggalPendek,
  labelPita,
} from "@/lib/engine/rules";
import {
  buildSemesterMap,
  evaluateWeeklyReview,
} from "@/lib/engine/ics-and-scheduler";
import {
  AITag,
  AppButton,
  GlassCard,
  HatchedProgressBar,
  LoadBadge,
  SegmentedTabs,
} from "@/ui";

type LoadSubTab = "minggu" | "semester" | "review";

interface WorkloadPageProps {
  weekDates: string[];
  events: EventItem[];
  weeklyScore: WeeklyScore;
  profile: CapacityProfile;
  orgTemplates: OrgTemplate[];
  simulationHistory: SimulationHistoryItem[];
  isOffline: boolean;
  onJumpToDay: (dateStr: string) => void;
  onCheckOrgTemplate: (drafts: EventItem[], org: OrgTemplate) => void;
  onAddEstimatedOrg: (org: OrgTemplate) => void;
  onReopenCheck: (drafts: EventItem[]) => void;
  onToggleEventRealized: (eventId: string) => void;
  onApplyReviewCalibration: (nextK: number) => void;
}

const SUB_TAB_ITEMS = [
  { id: "minggu" as const, label: "Minggu ini" },
  { id: "semester" as const, label: "Semester" },
  { id: "review" as const, label: "Review" },
];

export function WorkloadPage({
  weekDates,
  events,
  weeklyScore,
  profile,
  orgTemplates,
  simulationHistory,
  isOffline,
  onJumpToDay,
  onCheckOrgTemplate,
  onAddEstimatedOrg,
  onReopenCheck,
  onToggleEventRealized,
  onApplyReviewCalibration,
}: WorkloadPageProps) {
  const [subTab, setSubTab] = useState<LoadSubTab>("minggu");
  const [selectedDay, setSelectedDay] = useState<string>(() => {
    const heaviest = [...weeklyScore.harian].sort((a, b) => b.skor - a.skor)[0];
    return heaviest?.tanggal ?? weekDates[0];
  });
  const [showWeeklyFormula, setShowWeeklyFormula] = useState(false);
  const [showDailyFormula, setShowDailyFormula] = useState(false);

  const [showOrgAI, setShowOrgAI] = useState(false);
  const [orgText, setOrgText] = useState("");
  const [estimatingOrg, setEstimatingOrg] = useState(false);
  const [orgError, setOrgError] = useState<string | null>(null);

  const semesterWeeks = useMemo(
    () => buildSemesterMap(weeklyScore, false),
    [weeklyScore]
  );
  const [selectedSemesterWeek, setSelectedSemesterWeek] = useState(11);

  const [reviewDismissed, setReviewDismissed] = useState(false);
  const reviewData = useMemo(
    () => evaluateWeeklyReview(events, profile),
    [events, profile]
  );

  const activeDay =
    weeklyScore.harian.find((h) => h.tanggal === selectedDay) ??
    weeklyScore.harian[0];

  const attentionDays = weeklyScore.harian.filter(
    (h) => h.pita === "padat" || h.pita === "overload"
  );

  const handleTryOrg = (org: OrgTemplate) => {
    const nowTs = Date.now();
    const drafts: EventItem[] = org.rapatRutin.map((r, i) => ({
      id: `org-draft-${org.id}-${nowTs}-${i}`,
      judul: r.judul,
      kategori: "organisasi",
      tanggal: weekDates[r.offsetHari] ?? weekDates[3],
      mulaiMenit: r.mulaiMenit,
      selesaiMenit: r.selesaiMenit,
      lokasi: r.lokasi,
      status: "draf",
      sumber: "organisasi",
      fleksibel: true,
    }));
    onCheckOrgTemplate(drafts, org);
  };

  const handleEstimateOrgAI = async () => {
    if (isOffline) {
      setOrgError("Estimasi dari teks memerlukan koneksi internet");
      return;
    }
    if (orgText.trim().length < 8) {
      setOrgError("Tempel deskripsi organisasi atau poster terlebih dahulu");
      return;
    }
    setEstimatingOrg(true);
    setOrgError(null);
    try {
      const res = await fetch("/api/estimate-org", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teks: orgText }),
      });
      const data = await res.json();
      if (!res.ok)
        throw new Error(data.error || "Gagal memperkirakan beban organisasi");
      onAddEstimatedOrg(data.organisasi as OrgTemplate);
      setOrgText("");
      setShowOrgAI(false);
    } catch (err) {
      setOrgError(
        err instanceof Error ? err.message : "Gagal memperkirakan komitmen"
      );
    } finally {
      setEstimatingOrg(false);
    }
  };

  const activeSemWeek =
    semesterWeeks.find((w) => w.mingguKe === selectedSemesterWeek) ??
    semesterWeeks[10];

  const weeklyTone =
    weeklyScore.pita === "overload"
      ? "alert"
      : weeklyScore.pita === "padat"
      ? "caution"
      : "accent";

  return (
    <div className="flex flex-col gap-5 px-4 sm:px-6 lg:px-8 pb-pwa-dock lg:pb-12">
      <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-[24px] lg:text-[28px] font-semibold leading-[1.2] tracking-[-0.025em] text-[#131B2A]">
            Analisis beban
          </h1>
          <p className="mt-1 text-sm text-[#445066] leading-[1.5]">
            Estimasi kapasitas harian (
            <span className="tnum font-semibold text-[#131B2A]">
              {profile.kapasitasJamPerHari} jam/hari
            </span>
            ), peta semester, dan review realisasi
          </p>
        </div>

        <SegmentedTabs
          ariaLabel="Bagian analisis beban"
          items={SUB_TAB_ITEMS}
          value={subTab}
          onChange={setSubTab}
          size="sm"
          className="sm:w-[300px] shrink-0"
        />
      </header>

      {/* ==================== SUB-TAB 1: MINGGU INI ==================== */}
      {subTab === "minggu" && (
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] gap-6 items-start">
          <div className="flex flex-col gap-4 min-w-0">
            <GlassCard variant="hero" padding="lg" className="flex flex-col gap-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-[#5B677D]">
                    Beban pekan ini
                  </p>
                  <div className="mt-1.5 flex items-baseline gap-2">
                    <span className="text-[44px] sm:text-[52px] font-semibold leading-none tracking-[-0.03em] text-[#131B2A] tnum">
                      {weeklyScore.skor}
                    </span>
                    <span className="text-sm text-[#5B677D] tnum font-medium">
                      / 100
                    </span>
                  </div>
                </div>
                <LoadBadge skor={weeklyScore.skor} pita={weeklyScore.pita} />
              </div>

              <HatchedProgressBar
                percent={weeklyScore.skor}
                tone={weeklyTone}
                height="lg"
                thresholds={[50, 75]}
                label={`Skor beban minggu ${weeklyScore.skor} dari 100`}
              />

              <div className="pt-2 border-t border-[rgba(19,27,42,0.08)] flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2 text-xs text-[#445066]">
                  <span className="flex items-center gap-2">
                    {weeklyScore.isRawan ? (
                      <AlertCircle
                        className="w-4 h-4 text-[#C9342B] shrink-0"
                        strokeWidth={1.6}
                        aria-hidden="true"
                      />
                    ) : (
                      <CheckCircle2
                        className="w-4 h-4 text-[#1E7A4F] shrink-0"
                        strokeWidth={1.6}
                        aria-hidden="true"
                      />
                    )}
                    <span>
                      {weeklyScore.isRawan
                        ? `Pekan ini rawan padat (${weeklyScore.jumlahOverload} hari melebihi kapasitas)`
                        : weeklyScore.jumlahPadat + weeklyScore.jumlahOverload >
                          0
                        ? `Pekan ini masih terkendali, ada ${
                            weeklyScore.jumlahPadat + weeklyScore.jumlahOverload
                          } hari yang cukup padat`
                        : "Pekan ini terasa longgar dan punya banyak ruang jeda"}
                    </span>
                  </span>

                  <button
                    type="button"
                    onClick={() => setShowWeeklyFormula((v) => !v)}
                    aria-expanded={showWeeklyFormula}
                    className="inline-flex items-center gap-1 rounded-full glass-pill px-2.5 py-1 text-xs font-medium text-[#445066] hover:text-[#131B2A] shrink-0 transition-colors"
                  >
                    <span>Cara hitung</span>
                    {showWeeklyFormula ? (
                      <ChevronUp className="w-3.5 h-3.5" strokeWidth={1.6} />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" strokeWidth={1.6} />
                    )}
                  </button>
                </div>

                {showWeeklyFormula && (
                  <div className="rounded-[14px] glass-subtle px-3.5 py-2.5 text-xs text-[#445066] flex flex-col gap-1 leading-[1.45]">
                    <p>
                      Skor mingguan menggabungkan rata-rata 7 hari dan hari
                      terpadat agar hari yang berat tidak tertutup hari kosong.
                    </p>
                    <p className="font-formula text-[#131B2A]">
                      W = 0,5 × rata-rata ({formatAngka(weeklyScore.rataRata)})
                      + 0,5 × puncak ({weeklyScore.maksimum}) ={" "}
                      {weeklyScore.skor}
                    </p>
                  </div>
                )}
              </div>
            </GlassCard>

            {/* 7-Day Heatmap */}
            <GlassCard>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-[15px] font-semibold text-[#131B2A]">
                  Peta beban 7 hari
                </h2>
                <span className="text-xs text-[#5B677D]">
                  Pilih hari untuk melihat rincian
                </span>
              </div>

              <div className="grid grid-cols-7 gap-2">
                {weeklyScore.harian.map((h, idx) => {
                  const isSelected = h.tanggal === activeDay?.tanggal;
                  const cellClass =
                    h.pita === "ringan"
                      ? "bg-[#E1F5EB] text-[#124D31]"
                      : h.pita === "padat"
                      ? "bg-[#FFF0D1] text-[#5C3700]"
                      : "overload-hatch text-[#7A1812]";

                  return (
                    <button
                      key={h.tanggal}
                      type="button"
                      onClick={() => setSelectedDay(h.tanggal)}
                      className={`min-h-[84px] rounded-[14px] py-2.5 px-1 flex flex-col items-center justify-between transition-[transform,box-shadow,border-color] duration-150 hover:-translate-y-[1px] hover:shadow-subtle active:translate-y-0 ${cellClass} ${
                        isSelected
                          ? "ring-2 ring-[#2457D6] ring-offset-2"
                          : "border border-[rgba(19,27,42,0.08)] hover:border-[#2457D6]/35"
                      }`}
                    >
                      <span className="text-xs font-medium">
                        {HARI_SINGKAT[idx]}
                      </span>
                      <span className="text-lg font-semibold tnum">
                        {h.skor}
                      </span>
                      <span className="text-xs font-medium leading-none truncate max-w-full">
                        {labelPita(h.pita)}
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="mt-3 text-xs text-[#5B677D] leading-[1.45]">
                Ambang: di bawah 50 Ringan · 50–74 Padat · 75 ke atas Overload
                (pola arsir)
              </p>
            </GlassCard>

            {/* Selected Day Summary — Plain language first, formula inside Progressive Disclosure */}
            {activeDay &&
              (() => {
                const totalJam = Number(
                  (
                    activeDay.jamTerikat +
                    activeDay.jamTugas +
                    activeDay.jamTransit
                  ).toFixed(1)
                );
                const capPct = Math.min(
                  100,
                  Math.round((totalJam / profile.kapasitasJamPerHari) * 100)
                );
                const overCap = totalJam > profile.kapasitasJamPerHari;

                return (
                  <GlassCard className="flex flex-col gap-4">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h2 className="text-[15px] font-semibold text-[#131B2A]">
                          {formatTanggalPendek(activeDay.tanggal)}
                        </h2>
                        <p className="text-xs text-[#5B677D] mt-0.5 leading-[1.45]">
                          {activeDay.pita === "overload"
                            ? "Beban hari ini melebihi batas nyamanmu"
                            : activeDay.pita === "padat"
                            ? "Hari ini cukup padat, sisakan ruang jeda"
                            : "Masih banyak ruang kosong di hari ini"}
                        </p>
                      </div>
                      <LoadBadge skor={activeDay.skor} pita={activeDay.pita} />
                    </div>

                    {/* Capacity meter */}
                    <div className="rounded-[16px] glass-subtle p-4 flex flex-col gap-2.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-xs text-[#445066]">
                          Jam terpakai hari ini
                        </span>
                        <span
                          className={`text-sm font-semibold tnum ${
                            overCap ? "text-[#7A1812]" : "text-[#131B2A]"
                          }`}
                        >
                          {formatAngka(totalJam)} /{" "}
                          {profile.kapasitasJamPerHari} jam
                        </span>
                      </div>
                      <HatchedProgressBar
                        percent={capPct}
                        tone={
                          overCap
                            ? "alert"
                            : activeDay.pita === "padat"
                            ? "caution"
                            : "accent"
                        }
                        height="md"
                        label={`Jam terpakai ${capPct}%`}
                      />
                      <p className="text-xs text-[#5B677D] tnum">
                        {formatAngka(activeDay.jamTerikat)} jam acara
                        {activeDay.jamTugas > 0
                          ? ` · ${formatAngka(activeDay.jamTugas)} jam tugas`
                          : ""}
                        {activeDay.jamTransit > 0
                          ? ` · ${formatAngka(activeDay.jamTransit)} jam pindah lokasi`
                          : ""}
                        {" · "}sisa {formatAngka(activeDay.jamKosong)} jam
                      </p>
                    </div>

                    {/* 3 Plain-language factor rows */}
                    <div className="flex flex-col divide-y divide-[rgba(19,27,42,0.08)]">
                      <div className="py-2.5 flex items-center justify-between gap-3 text-sm">
                        <span className="text-[#445066]">Jeda antar-acara</span>
                        {activeDay.rincian.jumlahJedaKurang > 0 ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5C3700]">
                            <AlertTriangle
                              className="w-3.5 h-3.5 text-[#B4690E]"
                              strokeWidth={1.75}
                            />
                            {activeDay.rincian.jumlahJedaKurang} jeda terlalu
                            mepet
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs text-[#124D31]">
                            <CheckCircle2
                              className="w-3.5 h-3.5 text-[#1E7A4F]"
                              strokeWidth={1.75}
                            />
                            Cukup (min. {profile.jedaMinMenit} mnt)
                          </span>
                        )}
                      </div>

                      <div className="py-2.5 flex items-center justify-between gap-3 text-sm">
                        <span className="text-[#445066]">Waktu istirahat</span>
                        {activeDay.rincian.M > 0 ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5C3700]">
                            <AlertTriangle
                              className="w-3.5 h-3.5 text-[#B4690E]"
                              strokeWidth={1.75}
                            />
                            Terpotong acara malam
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs text-[#124D31]">
                            <CheckCircle2
                              className="w-3.5 h-3.5 text-[#1E7A4F]"
                              strokeWidth={1.75}
                            />
                            Terjaga ({profile.tidurMinJam} jam+)
                          </span>
                        )}
                      </div>

                      <div className="py-2.5 flex items-center justify-between gap-3 text-sm">
                        <span className="text-[#445066]">
                          Tugas jatuh tempo
                        </span>
                        {activeDay.rincian.jumlahTugasMendesak > 0 ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5C3700]">
                            <AlertTriangle
                              className="w-3.5 h-3.5 text-[#B4690E]"
                              strokeWidth={1.75}
                            />
                            {activeDay.rincian.jumlahTugasMendesak} tugas &le;2
                            hari belum dijadwalkan
                          </span>
                        ) : (
                          <span className="text-xs text-[#5B677D]">
                            Tidak ada yang mendesak
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Layer 2 (Progressive Disclosure): Formula transparency */}
                    <div className="pt-1 border-t border-[rgba(19,27,42,0.08)]">
                      <button
                        type="button"
                        onClick={() => setShowDailyFormula((v) => !v)}
                        aria-expanded={showDailyFormula}
                        className="w-full py-1.5 flex items-center justify-between text-xs font-medium text-[#5B677D] hover:text-[#131B2A] transition-colors"
                      >
                        <span>Lihat rincian rumus (R, J, M, Q)</span>
                        {showDailyFormula ? (
                          <ChevronUp className="w-4 h-4" strokeWidth={1.6} />
                        ) : (
                          <ChevronDown className="w-4 h-4" strokeWidth={1.6} />
                        )}
                      </button>

                      {showDailyFormula && (
                        <div className="mt-2 rounded-[14px] glass-subtle p-3.5 flex flex-col gap-2 text-xs font-formula">
                          <div className="flex items-center justify-between text-[#445066]">
                            <span>
                              R · ({formatAngka(activeDay.jamTerikat)} +{" "}
                              {formatAngka(activeDay.jamTugas)} +{" "}
                              {formatAngka(activeDay.jamTransit)}) ÷{" "}
                              {profile.kapasitasJamPerHari} × 70
                            </span>
                            <span className="text-[#131B2A] font-medium">
                              {formatAngka(activeDay.rincian.poinREksak)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-[#445066]">
                            <span>
                              J · {activeDay.rincian.jumlahJedaKurang} jeda ÷ 3
                              × 10
                            </span>
                            <span className="text-[#131B2A] font-medium">
                              {formatAngka(activeDay.rincian.poinJEksak)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-[#445066]">
                            <span>M · potong istirahat × 10</span>
                            <span className="text-[#131B2A] font-medium">
                              {formatAngka(activeDay.rincian.poinMEksak)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-[#445066]">
                            <span>
                              Q · {activeDay.rincian.jumlahTugasMendesak} tugas
                              ÷ 2 × 10
                            </span>
                            <span className="text-[#131B2A] font-medium">
                              {formatAngka(activeDay.rincian.poinQEksak)}
                            </span>
                          </div>
                          <div className="pt-2 border-t border-[rgba(19,27,42,0.08)] flex items-center justify-between text-[#131B2A] font-medium">
                            <span>S = min(100, 70R + 10J + 10M + 10Q)</span>
                            <span>
                              {formatAngka(activeDay.rincian.totalSebelumCap)}{" "}
                              &rarr; {activeDay.skor}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>

                    <AppButton
                      tone="glass"
                      fullWidth
                      className="rounded-[12px]"
                      onClick={() => onJumpToDay(activeDay.tanggal)}
                    >
                      Buka jadwal {formatTanggalPendek(activeDay.tanggal)}
                      <ChevronRight
                        className="w-4 h-4 text-[#5B677D]"
                        strokeWidth={1.6}
                      />
                    </AppButton>
                  </GlassCard>
                );
              })()}
          </div>

          {/* Right Column */}
          <div className="flex flex-col gap-4 min-w-0">
            {attentionDays.length > 0 && (
              <GlassCard>
                <h2 className="text-[15px] font-semibold text-[#131B2A] mb-3">
                  Hari perlu perhatian
                </h2>
                <div className="flex flex-col gap-2">
                  {attentionDays.map((d) => (
                    <button
                      key={d.tanggal}
                      type="button"
                      onClick={() => onJumpToDay(d.tanggal)}
                      className="group w-full h-11 rounded-[12px] glass-subtle interactive-row px-3.5 flex items-center justify-between text-left"
                    >
                      <span className="text-sm font-medium text-[#131B2A] group-hover:text-[#13317D] transition-colors">
                        {formatTanggalPendek(d.tanggal)}
                      </span>
                      <LoadBadge skor={d.skor} pita={d.pita} />
                    </button>
                  ))}
                </div>
              </GlassCard>
            )}

            {/* Organization Commitment Profiles */}
            <GlassCard>
              <div className="flex items-center justify-between gap-2 mb-1">
                <div className="flex items-center gap-2">
                  <Building2
                    className="w-4 h-4 text-[#5B677D]"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                  <h2 className="text-[15px] font-semibold text-[#131B2A]">
                    Profil komitmen organisasi
                  </h2>
                </div>
                <AppButton
                  tone="ai"
                  size="sm"
                  className="h-7 px-3"
                  onClick={() => setShowOrgAI((v) => !v)}
                >
                  {showOrgAI ? "Tutup" : "Dari teks"}
                </AppButton>
              </div>
              <p className="text-xs text-[#5B677D] mb-4 leading-[1.45]">
                Rentang jam bersifat perkiraan untuk menimbang UKM atau
                kepanitiaan baru
              </p>

              {showOrgAI && (
                <div className="mb-4 rounded-[16px] bg-[#EFE9FD]/85 border border-[#6740D0]/20 p-3.5 flex flex-col gap-2.5">
                  <div className="flex items-center justify-between">
                    <AITag text="Estimasi teks organisasi" />
                    <span className="text-xs text-[#35208A]">
                      Hasil berlabel perkiraan
                    </span>
                  </div>
                  <textarea
                    rows={3}
                    value={orgText}
                    onChange={(e) => setOrgText(e.target.value)}
                    disabled={isOffline}
                    placeholder="Tempel teks poster pendaftaran anggota, chat tawaran panitia, atau deskripsi program kerja"
                    className="w-full rounded-[12px] border border-[rgba(19,27,42,0.14)] bg-white p-2.5 text-base sm:text-sm text-[#131B2A] placeholder:text-[#5B677D]"
                  />
                  {orgError && (
                    <p className="text-xs font-medium text-[#7A1812]">
                      {orgError}
                    </p>
                  )}
                  <AppButton
                    tone="primary"
                    size="sm"
                    fullWidth
                    className="h-9"
                    isDisabled={estimatingOrg || isOffline}
                    onClick={handleEstimateOrgAI}
                  >
                    {estimatingOrg
                      ? "Menyusun perkiraan komitmen..."
                      : "Perkirakan pola komitmen"}
                  </AppButton>
                </div>
              )}

              <div className="flex flex-col gap-2.5">
                {orgTemplates.map((org) => (
                  <div
                    key={org.id}
                    className="rounded-[16px] glass-subtle p-3.5 flex flex-col gap-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-sm font-medium text-[#131B2A]">
                            {org.nama}
                          </h3>
                          {org.sumber === "teks_ai" && (
                            <AITag
                              text={`Perkiraan ${Math.round(
                                (org.tingkatKeyakinan ?? 0.8) * 100
                              )}%`}
                            />
                          )}
                        </div>
                        <p className="text-xs text-[#5B677D] mt-0.5">
                          {org.peranContoh} · {org.masaKepengurusan}
                        </p>
                      </div>
                      <span className="text-xs tnum text-[#131B2A] font-semibold shrink-0">
                        {org.jamPerMingguMin}–{org.jamPerMingguMaks} jam/mgg
                      </span>
                    </div>
                    <p className="text-xs text-[#445066] leading-[1.45]">
                      Fase puncak: {org.fasePuncak}
                    </p>
                    <AppButton
                      tone="glass"
                      size="sm"
                      className="self-start"
                      onClick={() => handleTryOrg(org)}
                    >
                      Cek dampaknya di jadwalku
                    </AppButton>
                  </div>
                ))}
              </div>
            </GlassCard>

            {simulationHistory.length > 0 && (
              <GlassCard>
                <div className="flex items-center gap-2 mb-3">
                  <History
                    className="w-4 h-4 text-[#5B677D]"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                  <h2 className="text-[15px] font-semibold text-[#131B2A]">
                    Riwayat pengecekan
                  </h2>
                </div>
                <div className="flex flex-col gap-2">
                  {simulationHistory.slice(0, 4).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onReopenCheck(item.draftEvents)}
                      className="group rounded-[12px] glass-subtle interactive-row px-3.5 py-2.5 text-left flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#131B2A] group-hover:text-[#13317D] truncate transition-colors">
                          {item.judulRingkas}
                        </p>
                        <p className="text-xs text-[#5B677D] tnum">
                          Skor {item.skorSebelum} &rarr; {item.skorSesudah} ·{" "}
                          {item.tindakan === "pakai_alternatif"
                            ? "Pakai alternatif"
                            : item.tindakan === "disimpan"
                            ? "Disimpan"
                            : "Dibatalkan"}
                        </p>
                      </div>
                      <span className="text-xs font-medium text-[#2457D6] shrink-0">
                        Buka lagi
                      </span>
                    </button>
                  ))}
                </div>
              </GlassCard>
            )}
          </div>
        </div>
      )}

      {/* ==================== SUB-TAB 2: PETA SEMESTER ==================== */}
      {subTab === "semester" && (
        <div className="flex flex-col gap-4">
          <GlassCard className="flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <CalendarRange
                className="w-4 h-4 text-[#5B677D]"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <h2 className="text-[15px] font-semibold text-[#131B2A]">
                Peta beban 16 minggu
              </h2>
            </div>
            <p className="text-xs text-[#5B677D] leading-[1.45]">
              Menggabungkan kalender akademik (UTS dan UAS) dengan fase puncak
              organisasi
            </p>

            <div className="grid grid-cols-4 lg:grid-cols-8 gap-2">
              {semesterWeeks.map((w) => {
                const isSelected = w.mingguKe === activeSemWeek.mingguKe;
                const cls =
                  w.pita === "ringan"
                    ? "bg-[#E1F5EB] text-[#124D31]"
                    : w.pita === "padat"
                    ? "bg-[#FFF0D1] text-[#5C3700]"
                    : "overload-hatch text-[#7A1812]";

                return (
                  <button
                    key={w.mingguKe}
                    type="button"
                    onClick={() => setSelectedSemesterWeek(w.mingguKe)}
                    className={`rounded-[12px] p-2.5 text-left flex flex-col gap-0.5 transition-[transform,box-shadow,border-color] duration-150 hover:-translate-y-[1px] hover:shadow-subtle active:translate-y-0 ${cls} ${
                      isSelected
                        ? "ring-2 ring-[#2457D6] ring-offset-1"
                        : "border border-[rgba(19,27,42,0.08)] hover:border-[#2457D6]/35"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs tnum font-medium">
                        M{w.mingguKe}
                      </span>
                      {w.mingguKe === 11 && (
                        <span
                          className="w-1.5 h-1.5 rounded-full bg-[#2457D6]"
                          aria-label="Minggu berjalan"
                        />
                      )}
                    </div>
                    <span className="text-base font-semibold tnum leading-tight">
                      {w.skor}
                    </span>
                    <span className="text-xs truncate">
                      {w.agendaAkademik
                        ? w.mingguKe === 8
                          ? "UTS"
                          : w.mingguKe === 16
                          ? "UAS"
                          : w.mingguKe === 11
                          ? "Kini"
                          : labelPita(w.pita)
                        : labelPita(w.pita)}
                    </span>
                  </button>
                );
              })}
            </div>
          </GlassCard>

          <GlassCard className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-semibold text-[#131B2A]">
                Minggu ke-{activeSemWeek.mingguKe} (
                {activeSemWeek.rentangTanggal})
              </h3>
              <LoadBadge skor={activeSemWeek.skor} pita={activeSemWeek.pita} />
            </div>

            {activeSemWeek.agendaAkademik && (
              <p className="text-xs font-medium text-[#2457D6]">
                Akademik: {activeSemWeek.agendaAkademik}
              </p>
            )}
            {activeSemWeek.faseOrganisasi && (
              <p className="text-xs font-medium text-[#B4690E]">
                Organisasi: {activeSemWeek.faseOrganisasi}
              </p>
            )}
            <p className="text-sm text-[#445066] leading-[1.5]">
              {activeSemWeek.catatan}
            </p>
          </GlassCard>
        </div>
      )}

      {/* ==================== SUB-TAB 3: REVIEW MINGGUAN ==================== */}
      {subTab === "review" && (
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] gap-6 items-start">
          <div className="flex flex-col gap-4">
            <GlassCard variant="hero" padding="lg" className="flex flex-col gap-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-[#5B677D]">
                    Realisasi pekan ini
                  </p>
                  <div className="mt-1.5 flex items-baseline gap-2">
                    <span className="text-[44px] font-semibold tracking-[-0.03em] text-[#131B2A] tnum leading-none">
                      {reviewData.persentaseRealisasi}%
                    </span>
                    <span className="text-xs text-[#5B677D] tnum">
                      {reviewData.totalTerlaksana} / {reviewData.totalRencana}{" "}
                      acara
                    </span>
                  </div>
                </div>
                <ClipboardCheck
                  className="w-6 h-6 text-[#5B677D] shrink-0"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
              </div>

              <HatchedProgressBar
                percent={reviewData.persentaseRealisasi}
                tone={
                  reviewData.persentaseRealisasi >= 75 ? "accent" : "caution"
                }
                height="md"
                label={`Realisasi ${reviewData.persentaseRealisasi}%`}
              />

              <p className="text-xs text-[#445066] tnum">
                Terlaksana {formatAngka(reviewData.jamTerlaksana)} jam dari{" "}
                {formatAngka(reviewData.jamRencana)} jam rencana
              </p>
            </GlassCard>

            <section className="rounded-[20px] bg-[#EFE9FD]/85 backdrop-blur-md border border-[#6740D0]/20 text-[#35208A] p-5 flex flex-col gap-3 shadow-subtle">
              <div className="flex items-center justify-between">
                <AITag text="Ringkasan AI" />
                {isOffline && (
                  <span className="text-xs text-[#35208A]/80">
                    Teks cadangan lokal
                  </span>
                )}
              </div>
              <p className="text-sm leading-[1.5] text-[#28156E]">
                {reviewData.ringkasanAI}
              </p>

              {reviewData.usulanKapasitas !== null && !reviewDismissed && (
                <div className="rounded-[14px] bg-white/95 border border-[rgba(19,27,42,0.08)] p-3.5 text-[#131B2A] flex flex-col gap-2">
                  <p className="text-xs font-medium">
                    Usulan penyesuaian kapasitas: ubah batas harian menjadi{" "}
                    <span className="tnum font-semibold">
                      {reviewData.usulanKapasitas} jam/hari
                    </span>
                  </p>
                  <p className="text-xs text-[#445066] leading-[1.45]">
                    {reviewData.alasanKalibrasi}
                  </p>
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <AppButton
                      tone="primary"
                      size="sm"
                      className="h-9"
                      onClick={() => {
                        onApplyReviewCalibration(reviewData.usulanKapasitas!);
                        setReviewDismissed(true);
                      }}
                    >
                      Terima penyesuaian
                    </AppButton>
                    <AppButton
                      tone="glass"
                      size="sm"
                      className="h-9"
                      onClick={() => setReviewDismissed(true)}
                    >
                      Tolak
                    </AppButton>
                  </div>
                </div>
              )}
            </section>
          </div>

          <GlassCard className="flex flex-col gap-3">
            <div>
              <h2 className="text-[15px] font-semibold text-[#131B2A]">
                Daftar kegiatan pekan ini
              </h2>
              <p className="mt-1 text-xs text-[#5B677D] leading-[1.45]">
                Hapus centang pada kegiatan yang batal untuk melihat usulan
                penyesuaian kapasitas
              </p>
            </div>

            <div className="flex flex-col gap-1.5">
              {events
                .filter((e) => e.status === "aktif")
                .map((ev) => {
                  const done = ev.terlaksana !== false;
                  return (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => {
                        setReviewDismissed(false);
                        onToggleEventRealized(ev.id);
                      }}
                      className={`rounded-[12px] border px-3.5 py-2.5 text-left flex items-center gap-3 transition-colors ${
                        done
                          ? "glass-subtle interactive-row"
                          : "bg-[#FBE4E1]/70 border-[#C9342B]/30 hover:bg-[#FBE4E1]/90"
                      }`}
                    >
                      {done ? (
                        <CheckSquare
                          className="w-4 h-4 text-[#1E7A4F] shrink-0"
                          strokeWidth={1.75}
                        />
                      ) : (
                        <Square
                          className="w-4 h-4 text-[#C9342B] shrink-0"
                          strokeWidth={1.75}
                        />
                      )}
                      <div className="flex-1 min-w-0">
                        <p
                          className={`text-sm font-medium truncate ${
                            done
                              ? "text-[#131B2A]"
                              : "line-through text-[#7A1812]"
                          }`}
                        >
                          {ev.judul}
                        </p>
                        <p className="text-xs text-[#5B677D] tnum">
                          {formatTanggalPendek(ev.tanggal)} ·{" "}
                          {formatJam(ev.mulaiMenit)}–
                          {formatJam(ev.selesaiMenit)}
                        </p>
                      </div>
                      <span className="text-xs text-[#5B677D] shrink-0">
                        {done ? "Jadi" : "Batal"}
                      </span>
                    </button>
                  );
                })}
            </div>
          </GlassCard>
        </div>
      )}
    </div>
  );
}
