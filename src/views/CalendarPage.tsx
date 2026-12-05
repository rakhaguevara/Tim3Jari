"use client";

import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  FileUp,
  MapPin,
  MessageSquare,
  Plus,
} from "lucide-react";
import type {
  CapacityProfile,
  ConflictItem,
  EventItem,
  TaskItem,
  WeeklyScore,
} from "@/lib/engine/types";
import {
  HARI_SINGKAT,
  diffDays,
  formatAngka,
  formatJam,
  formatTanggalPendek,
} from "@/lib/engine/rules";
import {
  AppButton,
  CATEGORY_STYLES,
  CategoryPill,
  EmptyCalendarIllustration,
  GlassCard,
  HatchedProgressBar,
  LoadBadge,
  SegmentedTabs,
} from "@/ui";
import {
  formatDurasiMenit,
  getEventOutlineMeta,
} from "@/components/calendar/event-outline";
import { ProactiveDeadlineBanner } from "@/components/calendar/ProactiveDeadlineBanner";
import { WeeklyLoadHero } from "@/components/calendar/WeeklyLoadHero";
import type { ActiveTab } from "@/components/layout/types";

type ViewMode = "hari" | "minggu" | "bulan";
type FilterTab = "semua" | "bentrok" | "padat" | "draf";

interface CalendarPageProps {
  userName: string;
  weekDates: string[];
  todayDate: string;
  selectedDate: string;
  onSelectDate: (date: string) => void;
  events: EventItem[];
  tasks: TaskItem[];
  profile: CapacityProfile;
  weeklyScore: WeeklyScore;
  conflicts: ConflictItem[];
  onSelectEvent: (ev: EventItem) => void;
  onOpenAdd: (
    prefillSentence?: string,
    initialTab?: "ai" | "whatsapp" | "manual"
  ) => void;
  onOpenImport: () => void;
  onScheduleTaskSlot: (task: TaskItem) => void;
  onTaskReminderAction: (
    taskId: string,
    action: "ditunda" | "diabaikan"
  ) => void;
  onNavigateTab: (tab: ActiveTab) => void;
}

const VIEW_MODE_ITEMS = [
  { id: "hari" as const, label: "Hari" },
  { id: "minggu" as const, label: "Minggu" },
  { id: "bulan" as const, label: "Bulan" },
];

export function CalendarPage({
  userName,
  weekDates,
  todayDate,
  selectedDate,
  onSelectDate,
  events,
  tasks,
  profile,
  weeklyScore,
  conflicts,
  onSelectEvent,
  onOpenAdd,
  onOpenImport,
  onScheduleTaskSlot,
  onTaskReminderAction,
  onNavigateTab,
}: CalendarPageProps) {
  const [viewMode, setViewMode] = useState<ViewMode>("hari");
  const [filterTab, setFilterTab] = useState<FilterTab>("semua");
  const [quickSentence, setQuickSentence] = useState("");

  const totalKapasitasMinggu = profile.kapasitasJamPerHari * 7;

  const totalJamKosong = useMemo(() => {
    const sum = weeklyScore.harian.reduce((acc, h) => acc + h.jamKosong, 0);
    return Math.round(sum);
  }, [weeklyScore]);

  const timeConflicts = useMemo(
    () => conflicts.filter((c) => c.level === "keras" || c.level === "lunak"),
    [conflicts]
  );

  const proactiveTask = useMemo(
    () =>
      tasks.find(
        (t) =>
          !t.selesai &&
          !t.punyaSlotKerja &&
          t.pengingatStatus !== "ditunda" &&
          t.pengingatStatus !== "diabaikan" &&
          diffDays(todayDate, t.deadlineTanggal) <= 2 &&
          diffDays(todayDate, t.deadlineTanggal) >= 0
      ),
    [tasks, todayDate]
  );

  const hariPadatCount = weeklyScore.jumlahPadat + weeklyScore.jumlahOverload;

  const draftEvents = useMemo(
    () => events.filter((e) => e.status === "draf"),
    [events]
  );

  const conflictedEventIds = useMemo(() => {
    const set = new Set<string>();
    for (const c of timeConflicts) {
      for (const id of c.eventIds) set.add(id);
    }
    return set;
  }, [timeConflicts]);

  const heavyDates = useMemo(() => {
    return new Set(
      weeklyScore.harian
        .filter((h) => h.pita === "padat" || h.pita === "overload")
        .map((h) => h.tanggal)
    );
  }, [weeklyScore]);

  const filteredEvents = useMemo(() => {
    return events.filter((ev) => {
      if (filterTab === "bentrok") return conflictedEventIds.has(ev.id);
      if (filterTab === "padat") return heavyDates.has(ev.tanggal);
      if (filterTab === "draf") return ev.status === "draf";
      return true;
    });
  }, [events, filterTab, conflictedEventIds, heavyDates]);

  const dayEvents = useMemo(() => {
    return filteredEvents
      .filter((e) => e.tanggal === selectedDate)
      .sort((a, b) => a.mulaiMenit - b.mulaiMenit);
  }, [filteredEvents, selectedDate]);

  const selectedDayScore = useMemo(
    () =>
      weeklyScore.harian.find((h) => h.tanggal === selectedDate) ??
      weeklyScore.harian[0],
    [weeklyScore, selectedDate]
  );

  const shiftSelectedDay = (delta: number) => {
    const idx = weekDates.indexOf(selectedDate);
    if (idx === -1) return;
    const nextIdx = Math.max(0, Math.min(weekDates.length - 1, idx + delta));
    onSelectDate(weekDates[nextIdx]);
  };

  const getEventConflict = (evId: string): ConflictItem | undefined => {
    const keras = timeConflicts.find(
      (c) => c.level === "keras" && c.eventIds.includes(evId)
    );
    if (keras) return keras;
    return timeConflicts.find(
      (c) => c.level === "lunak" && c.eventIds.includes(evId)
    );
  };

  const nowMinutes = 930; // 15.30 WIB

  return (
    <div className="flex flex-col gap-5 pb-pwa-dock lg:pb-12">
      {/* Contextual Header */}
      <header className="px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
        <div>
          <h1 className="text-[24px] lg:text-[28px] font-semibold leading-[1.2] tracking-[-0.025em] text-[#131B2A]">
            30 Nov – 6 Des 2026
          </h1>
          <p className="mt-1 text-sm text-[#445066] leading-[1.5]">
            Jadwal {userName} ·{" "}
            <span className="tnum font-semibold text-[#131B2A]">
              {events.length}
            </span>{" "}
            kegiatan pekan ini
          </p>
        </div>

        <div className="hidden sm:inline-flex items-center gap-2 rounded-full glass-pill px-3.5 py-1.5 text-xs text-[#445066] tnum">
          <span>Kapasitas {profile.kapasitasJamPerHari} jam/hari</span>
          <span className="text-[#B8C5D6]">·</span>
          <span>Jeda min {profile.jedaMinMenit} mnt</span>
          <span className="text-[#B8C5D6]">·</span>
          <span>WIB</span>
        </div>
      </header>

      {/* Proactive Deadline Alert */}
      {proactiveTask && (
        <section className="px-4 sm:px-6 lg:px-8">
          <ProactiveDeadlineBanner
            task={proactiveTask}
            variant="calendar"
            onSchedule={onScheduleTaskSlot}
            onAction={onTaskReminderAction}
          />
        </section>
      )}

      {/* Hero Beban Angka Besar + Hatched Progress Bar + 3-Up Interactive Mini Tiles */}
      <section
        aria-label="Ringkasan beban pekan ini"
        className="px-4 sm:px-6 lg:px-8"
      >
        <WeeklyLoadHero
          weeklyScore={weeklyScore}
          totalJamKosong={totalJamKosong}
          totalKapasitasMinggu={totalKapasitasMinggu}
          hariPadatCount={hariPadatCount}
          conflictCount={timeConflicts.length}
          onOpenWorkload={() => onNavigateTab("beban")}
          onFilterPadat={() => {
            setFilterTab("padat");
            setViewMode("minggu");
          }}
          onFilterBentrok={() => {
            setFilterTab("bentrok");
            setViewMode("minggu");
          }}
        />
      </section>

      {/* Mobile/Tablet Quick Channels — Unified HeroUI AppButton */}
      <section className="px-4 sm:px-6 flex gap-2 overflow-x-auto no-scrollbar lg:hidden">
        <AppButton
          tone="primary"
          size="md"
          className="shrink-0 text-xs"
          onClick={() => onOpenAdd(undefined, "ai")}
        >
          <Plus className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          Tambah kegiatan
        </AppButton>
        <AppButton
          tone="glass"
          size="md"
          className="shrink-0 text-xs"
          onClick={() => onOpenAdd(undefined, "whatsapp")}
        >
          <MessageSquare
            className="w-4 h-4 text-[#5B677D]"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          Tempel WhatsApp
        </AppButton>
        <AppButton
          tone="glass"
          size="md"
          className="shrink-0 text-xs"
          onClick={onOpenImport}
        >
          <FileUp
            className="w-4 h-4 text-[#5B677D]"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          Impor KRS / .ics
        </AppButton>
      </section>

      {/* Main Content Split */}
      <div className="px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_336px] gap-6 items-start">
        {/* LEFT COLUMN */}
        <div className="flex flex-col gap-4 min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            {/* HeroUI v3 Segmented Control */}
            <SegmentedTabs
              ariaLabel="Pilihan tampilan kalender"
              items={VIEW_MODE_ITEMS}
              value={viewMode}
              onChange={setViewMode}
              className="sm:w-[256px] shrink-0"
            />

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {(
                [
                  { id: "semua", label: "Semua", count: events.length },
                  { id: "bentrok", label: "Bentrok", count: timeConflicts.length },
                  { id: "padat", label: "Padat", count: hariPadatCount },
                  { id: "draf", label: "Draf", count: draftEvents.length },
                ] as Array<{ id: FilterTab; label: string; count: number }>
              ).map((tab) => {
                const active = filterTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilterTab(tab.id)}
                    className={`h-8 px-3 rounded-full text-xs whitespace-nowrap inline-flex items-center gap-1.5 transition-colors ${
                      active
                        ? "bg-[#DCE7FC]/95 text-[#13317D] font-semibold border border-[#2457D6]/25 shadow-subtle"
                        : "glass-pill text-[#445066] hover:text-[#131B2A] hover:bg-white/90"
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span className="tnum opacity-75">{tab.count}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 7-Day Selector Strip */}
          {viewMode !== "bulan" && (
            <GlassCard padding="sm" className="p-3.5 sm:p-4">
              <div className="flex items-center justify-between mb-3 px-1">
                <h2 className="text-[15px] font-semibold text-[#131B2A]">
                  {viewMode === "hari"
                    ? formatTanggalPendek(selectedDate)
                    : "Agenda pekan 30 Nov – 6 Des"}
                </h2>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => shiftSelectedDay(-1)}
                    aria-label="Hari sebelumnya"
                    className="w-8 h-8 rounded-full glass-pill flex items-center justify-center text-[#445066] hover:bg-white transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" strokeWidth={1.6} />
                  </button>
                  <button
                    type="button"
                    onClick={() => shiftSelectedDay(1)}
                    aria-label="Hari berikutnya"
                    className="w-8 h-8 rounded-full glass-pill flex items-center justify-center text-[#445066] hover:bg-white transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" strokeWidth={1.6} />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-1">
                {weekDates.map((dateStr, idx) => {
                  const dayNum = Number(dateStr.split("-")[2]);
                  const isSelected = dateStr === selectedDate;
                  const isToday = dateStr === todayDate;
                  const dayLoad = weeklyScore.harian.find(
                    (h) => h.tanggal === dateStr
                  );

                  return (
                    <button
                      key={dateStr}
                      type="button"
                      onClick={() => {
                        onSelectDate(dateStr);
                        if (viewMode === "minggu") setViewMode("hari");
                      }}
                      className={`rounded-[14px] py-2 px-1 flex flex-col items-center gap-1.5 transition-[background-color,border-color,box-shadow,transform] duration-150 border ${
                        isSelected
                          ? "bg-[#DCE7FC]/85 border-[#2457D6]/30 shadow-subtle"
                          : "border-transparent hover:bg-white/85 hover:border-[#2457D6]/22 hover:-translate-y-[1px] hover:shadow-subtle"
                      }`}
                    >
                      <span
                        className={`text-xs font-medium ${
                          isSelected ? "text-[#13317D]" : "text-[#5B677D]"
                        }`}
                      >
                        {HARI_SINGKAT[idx]}
                      </span>
                      <span
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold tnum ${
                          isSelected
                            ? "bg-[#2457D6] text-white shadow-subtle"
                            : isToday
                            ? "border border-[#2457D6] text-[#2457D6] bg-white/75"
                            : "text-[#131B2A]"
                        }`}
                      >
                        {dayNum}
                      </span>
                      {dayLoad && (
                        <span
                          className={`text-xs tnum px-1.5 py-0.5 rounded-full leading-none ${
                            dayLoad.pita === "overload"
                              ? "overload-hatch text-[#7A1812] font-semibold"
                              : dayLoad.pita === "padat"
                              ? "bg-[#FFF0D1] text-[#5C3700] font-medium"
                              : isSelected
                              ? "text-[#13317D] font-semibold"
                              : "text-[#5B677D]"
                          }`}
                        >
                          {dayLoad.skor}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </GlassCard>
          )}

          {/* VIEW: HARI — Schedule Rail + Gap Ruler */}
          {viewMode === "hari" && (
            <GlassCard className="flex flex-col gap-4">
              {selectedDayScore && (
                <div className="flex flex-col gap-2 pb-3.5 border-b border-[rgba(19,27,42,0.08)]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-sm text-[#445066] tnum">
                      Terisi{" "}
                      <span className="text-[#131B2A] font-semibold">
                        {formatAngka(
                          selectedDayScore.jamTerikat + selectedDayScore.jamTugas
                        )}{" "}
                        jam
                      </span>{" "}
                      · sisa {formatAngka(selectedDayScore.jamKosong)} jam dari{" "}
                      {profile.kapasitasJamPerHari} jam
                    </div>
                    <LoadBadge
                      skor={selectedDayScore.skor}
                      pita={selectedDayScore.pita}
                    />
                  </div>
                  {(selectedDayScore.pita === "padat" ||
                    selectedDayScore.pita === "overload") && (
                    <p className="text-xs text-[#5B677D] flex items-center gap-1.5 leading-[1.45]">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          selectedDayScore.pita === "overload"
                            ? "bg-[#C9342B]"
                            : "bg-[#B4690E]"
                        }`}
                        aria-hidden="true"
                      />
                      <span>
                        {selectedDayScore.pita === "overload"
                          ? "Tepi merah menandai bentrok atau kegiatan pemicu beban berlebih hari ini"
                          : "Tepi kuning menandai kegiatan terpanjang atau fleksibel yang membuat hari ini padat"}
                      </span>
                    </p>
                  )}
                </div>
              )}

              {dayEvents.length === 0 ? (
                <div className="py-10 text-center flex flex-col items-center">
                  <EmptyCalendarIllustration />
                  <p className="mt-4 text-sm text-[#445066] max-w-[320px] leading-[1.5]">
                    {filterTab === "semua"
                      ? "Belum ada kegiatan terjadwal hari ini"
                      : `Tidak ada kegiatan dengan filter ${filterTab} pada hari ini`}
                  </p>
                  <AppButton
                    tone="primary"
                    className="mt-4 px-5"
                    onClick={() => onOpenAdd(undefined, "ai")}
                  >
                    Tambah kegiatan
                  </AppButton>
                </div>
              ) : (
                <div className="flex flex-col">
                  {(() => {
                    const maxDurInDay = Math.max(
                      0,
                      ...dayEvents.map((e) => e.selesaiMenit - e.mulaiMenit)
                    );
                    return dayEvents.map((ev, index) => {
                      const conflict = getEventConflict(ev.id);
                      const outlineMeta = getEventOutlineMeta(
                        ev,
                        selectedDayScore,
                        conflict,
                        maxDurInDay
                      );
                      const prevEv = index > 0 ? dayEvents[index - 1] : null;
                      const prevEnd = prevEv ? prevEv.selesaiMenit : 0;
                      const showNowBefore =
                        selectedDate === todayDate &&
                        nowMinutes >= prevEnd &&
                        nowMinutes < ev.mulaiMenit;

                      let gapEl: React.ReactNode = null;
                      if (prevEv) {
                        const gapMenit = ev.mulaiMenit - prevEv.selesaiMenit;
                        const bedaLokasi =
                          prevEv.lokasi.trim() !== "" &&
                          ev.lokasi.trim() !== "" &&
                          prevEv.lokasi.trim().toLowerCase() !==
                            ev.lokasi.trim().toLowerCase();
                        const batasJeda =
                          profile.jedaMinMenit +
                          (bedaLokasi ? profile.transitMenit : 0);

                        const isOverlap = gapMenit < 0;
                        const isTight = !isOverlap && gapMenit < batasJeda;

                        gapEl = (
                          <div className="grid grid-cols-[56px_1fr] gap-3 py-2 items-center">
                            <div className="flex justify-end pr-2">
                              <div
                                className={`w-[1.5px] h-5 ${
                                  isOverlap
                                    ? "bg-[#C9342B]"
                                    : isTight
                                    ? "bg-[#B4690E]"
                                    : "border-l border-dashed border-[#B8C5D6]"
                                }`}
                              />
                            </div>
                            <div className="flex items-center gap-2">
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-[6px] px-2 py-0.5 text-xs tnum ${
                                  isOverlap
                                    ? "bg-[#FBE4E1] text-[#7A1812] font-medium"
                                    : isTight
                                    ? "bg-[#FFF0D1] text-[#5C3700] font-medium"
                                    : "text-[#5B677D]"
                                }`}
                              >
                                {isOverlap ? (
                                  <>
                                    <AlertCircle
                                      className="w-3.5 h-3.5"
                                      strokeWidth={1.75}
                                      aria-hidden="true"
                                    />
                                    <span>
                                      Irisan waktu {Math.abs(gapMenit)} mnt
                                    </span>
                                  </>
                                ) : isTight ? (
                                  <>
                                    <AlertTriangle
                                      className="w-3.5 h-3.5"
                                      strokeWidth={1.75}
                                      aria-hidden="true"
                                    />
                                    <span>
                                      Jeda {formatDurasiMenit(gapMenit)} · batas{" "}
                                      {batasJeda} mnt
                                      {bedaLokasi ? " (termasuk transit)" : ""}
                                    </span>
                                  </>
                                ) : (
                                  <span>
                                    Jeda {formatDurasiMenit(gapMenit)} · cukup
                                  </span>
                                )}
                              </span>
                            </div>
                          </div>
                        );
                      }

                      return (
                        <React.Fragment key={ev.id}>
                          {gapEl}

                          {showNowBefore && (
                            <div className="grid grid-cols-[56px_1fr] gap-3 py-2 items-center">
                              <span className="text-right text-xs font-semibold tnum text-[#B45309]">
                                {formatJam(nowMinutes)}
                              </span>
                              <div className="h-[1.5px] bg-[#B45309]" />
                            </div>
                          )}

                          <div className="grid grid-cols-[56px_1fr] gap-3 items-stretch">
                            <div className="pt-2.5 text-right flex flex-col justify-between">
                              <span className="text-xs font-semibold tnum text-[#131B2A]">
                                {formatJam(ev.mulaiMenit)}
                              </span>
                              <span className="text-xs tnum text-[#5B677D] pb-2">
                                {formatJam(ev.selesaiMenit)}
                              </span>
                            </div>

                            <button
                              type="button"
                              onClick={() => onSelectEvent(ev)}
                              className={`group w-full rounded-[14px] p-3.5 text-left ${outlineMeta.cardClass}`}
                            >
                              <div className="flex items-start justify-between gap-2.5">
                                <h3 className="text-sm font-semibold text-[#131B2A] group-hover:text-[#13317D] leading-[1.35] transition-colors">
                                  {ev.judul}
                                </h3>
                                <div className="flex items-center gap-2 shrink-0">
                                  {ev.sumber === "google_calendar" && (
                                    <span className="text-xs text-[#5B677D]">
                                      Google
                                    </span>
                                  )}
                                  {ev.status === "draf" && (
                                    <span className="rounded-full bg-[#EFE9FD] text-[#35208A] px-2 py-0.5 text-xs font-medium">
                                      Draf
                                    </span>
                                  )}
                                  <CategoryPill kategori={ev.kategori} />
                                  <ChevronRight
                                    className="w-3.5 h-3.5 text-[#5B677D] opacity-40 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:text-[#2457D6] transition-[opacity,transform,color] hidden sm:block"
                                    strokeWidth={1.75}
                                    aria-hidden="true"
                                  />
                                </div>
                              </div>

                              {ev.lokasi && (
                                <p className="mt-1.5 text-xs text-[#5B677D] inline-flex items-center gap-1.5">
                                  <MapPin
                                    className="w-3.5 h-3.5 shrink-0"
                                    strokeWidth={1.5}
                                    aria-hidden="true"
                                  />
                                  <span>{ev.lokasi}</span>
                                </p>
                              )}

                              {!conflict && outlineMeta.loadDriverLabel && (
                                <div
                                  className={`mt-2.5 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
                                    outlineMeta.driverTone === "alert"
                                      ? "bg-[#FBE4E1] text-[#7A1812]"
                                      : "bg-[#FFF0D1] text-[#5C3700]"
                                  }`}
                                >
                                  <AlertTriangle
                                    className={`w-3.5 h-3.5 shrink-0 ${
                                      outlineMeta.driverTone === "alert"
                                        ? "text-[#C9342B]"
                                        : "text-[#B4690E]"
                                    }`}
                                    strokeWidth={1.75}
                                    aria-hidden="true"
                                  />
                                  <span>{outlineMeta.loadDriverLabel}</span>
                                </div>
                              )}

                              {conflict && (
                                <div
                                  className={`mt-2.5 flex items-center justify-between gap-2 rounded-[10px] px-2.5 py-1.5 text-xs font-medium ${
                                    conflict.level === "keras"
                                      ? "bg-[#FBE4E1] text-[#7A1812]"
                                      : "bg-[#FFF0D1] text-[#5C3700]"
                                  }`}
                                >
                                  <span className="flex items-center gap-1.5 min-w-0">
                                    {conflict.level === "keras" ? (
                                      <AlertCircle
                                        className="w-3.5 h-3.5 shrink-0"
                                        strokeWidth={1.75}
                                        aria-hidden="true"
                                      />
                                    ) : (
                                      <AlertTriangle
                                        className="w-3.5 h-3.5 shrink-0"
                                        strokeWidth={1.75}
                                        aria-hidden="true"
                                      />
                                    )}
                                    <span className="truncate">
                                      {conflict.level === "keras"
                                        ? "Bentrok keras"
                                        : conflict.subtipe ===
                                          "potong_istirahat"
                                        ? "Memotong waktu istirahat"
                                        : `Jeda ${conflict.jedaMenit} mnt`}
                                    </span>
                                  </span>
                                  <span className="underline shrink-0">
                                    Rincian
                                  </span>
                                </div>
                              )}
                            </button>
                          </div>
                        </React.Fragment>
                      );
                    });
                  })()}

                  {selectedDate === todayDate &&
                    dayEvents.length > 0 &&
                    nowMinutes >=
                      dayEvents[dayEvents.length - 1].selesaiMenit && (
                      <div className="grid grid-cols-[56px_1fr] gap-3 pt-3 items-center">
                        <span className="text-right text-xs font-semibold tnum text-[#B45309]">
                          {formatJam(nowMinutes)}
                        </span>
                        <div className="h-[1.5px] bg-[#B45309]" />
                      </div>
                    )}
                </div>
              )}
            </GlassCard>
          )}

          {/* VIEW: MINGGU */}
          {viewMode === "minggu" && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-3">
              {weekDates.map((dateStr) => {
                const items = filteredEvents
                  .filter((e) => e.tanggal === dateStr)
                  .sort((a, b) => a.mulaiMenit - b.mulaiMenit);
                const dayLoad = weeklyScore.harian.find(
                  (h) => h.tanggal === dateStr
                );

                if (filterTab !== "semua" && items.length === 0) return null;

                return (
                  <GlassCard key={dateStr} padding="sm" className="p-4">
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectDate(dateStr);
                          setViewMode("hari");
                        }}
                        className="text-sm font-semibold text-[#131B2A] hover:text-[#2457D6] transition-colors text-left"
                      >
                        {formatTanggalPendek(dateStr)}
                        {dateStr === todayDate && (
                          <span className="ml-2 text-xs font-medium text-[#2457D6]">
                            Hari ini
                          </span>
                        )}
                      </button>
                      {dayLoad && (
                        <LoadBadge skor={dayLoad.skor} pita={dayLoad.pita} />
                      )}
                    </div>

                    {items.length === 0 ? (
                      <p className="text-xs text-[#5B677D]">
                        Tidak ada kegiatan terjadwal
                      </p>
                    ) : (
                      <div className="flex flex-col gap-2">
                        {(() => {
                          const maxDurInDay = Math.max(
                            0,
                            ...items.map((e) => e.selesaiMenit - e.mulaiMenit)
                          );
                          return items.map((ev) => {
                            const conflict = getEventConflict(ev.id);
                            const outlineMeta = getEventOutlineMeta(
                              ev,
                              dayLoad,
                              conflict,
                              maxDurInDay
                            );
                            return (
                              <button
                                key={ev.id}
                                type="button"
                                onClick={() => onSelectEvent(ev)}
                                className={`group w-full flex items-center gap-3 rounded-[14px] px-3 py-2.5 text-left ${outlineMeta.cardClass}`}
                              >
                                <span className="rounded-[8px] bg-[#131B2A]/[0.05] px-2 py-1 text-xs font-semibold tnum text-[#131B2A] shrink-0">
                                  {formatJam(ev.mulaiMenit)}
                                </span>
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm font-semibold text-[#131B2A] group-hover:text-[#13317D] truncate transition-colors">
                                    {ev.judul}
                                  </p>
                                  <p className="mt-0.5 text-xs text-[#5B677D] truncate">
                                    {outlineMeta.loadDriverLabel ? (
                                      <span
                                        className={
                                          outlineMeta.driverTone === "alert"
                                            ? "font-medium text-[#7A1812]"
                                            : "font-medium text-[#5C3700]"
                                        }
                                      >
                                        {outlineMeta.loadDriverLabel}
                                      </span>
                                    ) : (
                                      ev.lokasi || "Tanpa lokasi"
                                    )}
                                  </p>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <CategoryPill kategori={ev.kategori} />
                                  {conflict ? (
                                    <span
                                      aria-label="Ada bentrok"
                                      className="shrink-0"
                                    >
                                      {conflict.level === "keras" ? (
                                        <AlertCircle
                                          className="w-4 h-4 text-[#C9342B]"
                                          strokeWidth={1.75}
                                        />
                                      ) : (
                                        <AlertTriangle
                                          className="w-4 h-4 text-[#B4690E]"
                                          strokeWidth={1.75}
                                        />
                                      )}
                                    </span>
                                  ) : (
                                    <ChevronRight
                                      className="w-3.5 h-3.5 text-[#5B677D] opacity-40 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:text-[#2457D6] transition-[opacity,transform,color] shrink-0"
                                      strokeWidth={1.75}
                                      aria-hidden="true"
                                    />
                                  )}
                                </div>
                              </button>
                            );
                          });
                        })()}
                      </div>
                    )}
                  </GlassCard>
                );
              })}
            </div>
          )}

          {/* VIEW: BULAN */}
          {viewMode === "bulan" && (
            <GlassCard>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-[15px] font-semibold text-[#131B2A]">
                  Desember 2026
                </h2>
                <span className="text-xs text-[#5B677D]">
                  Pekan dimulai Senin
                </span>
              </div>

              <div className="grid grid-cols-7 gap-1 text-center mb-2">
                {HARI_SINGKAT.map((h) => (
                  <span key={h} className="text-xs text-[#5B677D]">
                    {h}
                  </span>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1.5">
                {[
                  "2026-11-30",
                  ...Array.from({ length: 31 }, (_, i) => {
                    const day = String(i + 1).padStart(2, "0");
                    return `2026-12-${day}`;
                  }),
                  "2027-01-01",
                  "2027-01-02",
                  "2027-01-03",
                ].map((dateStr) => {
                  const dayNum = Number(dateStr.split("-")[2]);
                  const inDec = dateStr.startsWith("2026-12");
                  const isSelected = dateStr === selectedDate;
                  const isToday = dateStr === todayDate;
                  const inDemoWeek = weekDates.includes(dateStr);
                  const dayEvs = events.filter((e) => e.tanggal === dateStr);

                  return (
                    <button
                      key={dateStr}
                      type="button"
                      disabled={!inDemoWeek}
                      onClick={() => {
                        if (!inDemoWeek) return;
                        onSelectDate(dateStr);
                        setViewMode("hari");
                      }}
                      className={`min-h-[52px] lg:min-h-[64px] rounded-[12px] flex flex-col items-center justify-center gap-1.5 transition-colors ${
                        isSelected
                          ? "bg-[#2457D6] text-white shadow-subtle"
                          : isToday
                          ? "bg-[#DCE7FC]/90 text-[#13317D] border border-[#2457D6]/30"
                          : inDemoWeek
                          ? "glass-subtle hover:bg-white text-[#131B2A]"
                          : "text-[#8B97AD]"
                      }`}
                    >
                      <span
                        className={`text-xs font-semibold tnum ${
                          !inDec && !isSelected ? "opacity-60" : ""
                        }`}
                      >
                        {dayNum}
                      </span>
                      <div className="flex items-center gap-1 h-1.5">
                        {dayEvs.slice(0, 3).map((ev) => (
                          <span
                            key={ev.id}
                            className="w-1.5 h-1.5 rounded-full"
                            style={{
                              backgroundColor: isSelected
                                ? "#FFFFFF"
                                : CATEGORY_STYLES[ev.kategori].accent,
                            }}
                          />
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
            </GlassCard>
          )}
        </div>

        {/* RIGHT STICKY COLUMN (Desktop >= 1024px) */}
        <aside className="hidden lg:flex flex-col gap-4 sticky top-6">
          <GlassCard className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#131B2A]">
                Peta beban 7 hari
              </h2>
              <button
                type="button"
                onClick={() => onNavigateTab("beban")}
                className="text-xs font-medium text-[#2457D6] hover:underline"
              >
                Analisis lengkap
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1">
              {weeklyScore.harian.map((h, idx) => {
                const selected = h.tanggal === selectedDate;
                const cls =
                  h.pita === "ringan"
                    ? "bg-[#E1F5EB] text-[#124D31]"
                    : h.pita === "padat"
                    ? "bg-[#FFF0D1] text-[#5C3700]"
                    : "overload-hatch text-[#7A1812]";

                return (
                  <button
                    key={h.tanggal}
                    type="button"
                    onClick={() => {
                      onSelectDate(h.tanggal);
                      setViewMode("hari");
                    }}
                    className={`rounded-[10px] py-2 px-0.5 flex flex-col items-center gap-1 transition-[transform,box-shadow,border-color] duration-150 hover:-translate-y-[1px] hover:shadow-subtle active:translate-y-0 ${cls} ${
                      selected
                        ? "ring-2 ring-[#2457D6] ring-offset-1"
                        : "border border-[rgba(19,27,42,0.08)] hover:border-[#2457D6]/35"
                    }`}
                  >
                    <span className="text-xs leading-none">
                      {HARI_SINGKAT[idx]}
                    </span>
                    <span className="text-xs font-semibold tnum">
                      {h.skor}
                    </span>
                  </button>
                );
              })}
            </div>

            {selectedDayScore &&
              (() => {
                const totalJam = Number(
                  (
                    selectedDayScore.jamTerikat +
                    selectedDayScore.jamTugas +
                    selectedDayScore.jamTransit
                  ).toFixed(1)
                );
                const pct = Math.min(
                  100,
                  Math.round((totalJam / profile.kapasitasJamPerHari) * 100)
                );
                const over = totalJam > profile.kapasitasJamPerHari;
                const notes: string[] = [];
                if (selectedDayScore.jamTransit > 0) {
                  notes.push(
                    `termasuk ${formatAngka(selectedDayScore.jamTransit)} jam transit`
                  );
                }
                if (selectedDayScore.rincian.jumlahJedaKurang > 0) {
                  notes.push(
                    `${selectedDayScore.rincian.jumlahJedaKurang} jeda mepet`
                  );
                }
                if (selectedDayScore.rincian.M > 0) {
                  notes.push("waktu tidur terpotong");
                }
                if (selectedDayScore.rincian.jumlahTugasMendesak > 0) {
                  notes.push(
                    `${selectedDayScore.rincian.jumlahTugasMendesak} tugas deadline dekat`
                  );
                }

                return (
                  <div className="pt-3 border-t border-[rgba(19,27,42,0.08)] flex flex-col gap-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#445066]">
                        {formatTanggalPendek(selectedDayScore.tanggal)}
                      </span>
                      <span
                        className={`tnum font-semibold ${
                          over ? "text-[#7A1812]" : "text-[#131B2A]"
                        }`}
                      >
                        {formatAngka(totalJam)} / {profile.kapasitasJamPerHari}{" "}
                        jam
                      </span>
                    </div>
                    <HatchedProgressBar
                      percent={pct}
                      tone={
                        over
                          ? "alert"
                          : selectedDayScore.pita === "padat"
                          ? "caution"
                          : "accent"
                      }
                      height="sm"
                      label={`Kapasitas harian ${pct}%`}
                    />
                    <p className="text-xs text-[#5B677D] leading-[1.45]">
                      {notes.length > 0
                        ? notes.join(" · ")
                        : "Semua jeda dan waktu istirahat terjaga"}
                    </p>
                  </div>
                );
              })()}
          </GlassCard>

          {/* Clean Quick Activity Input */}
          <GlassCard className="flex flex-col gap-3">
            <div>
              <h2 className="text-sm font-semibold text-[#131B2A]">
                Tambah kegiatan cepat
              </h2>
              <p className="mt-1 text-xs text-[#5B677D] leading-[1.45]">
                Ketik satu kalimat untuk mengecek bentrok sebelum disimpan
              </p>
            </div>
            <textarea
              rows={2}
              value={quickSentence}
              onChange={(e) => setQuickSentence(e.target.value)}
              placeholder="Misal: Rapat UKM Kamis jam 7 malam, 2 jam"
              className="w-full rounded-[12px] border border-[rgba(19,27,42,0.12)] bg-white/80 px-3 py-2.5 text-sm text-[#131B2A] placeholder:text-[#5B677D]"
            />
            <AppButton
              tone="primary"
              fullWidth
              className="rounded-[12px]"
              onClick={() => {
                onOpenAdd(quickSentence.trim() || undefined, "ai");
                setQuickSentence("");
              }}
            >
              Cek di jadwal
            </AppButton>
          </GlassCard>
        </aside>
      </div>
    </div>
  );
}
