"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Activity, Calendar, ListChecks, User } from "lucide-react";
import {
  DEMO_PERSONAS,
  DEMO_WEEK_DATES,
  ORG_TEMPLATES,
  TODAY_DATE,
} from "@/lib/demo/personas";
import { calculateWeeklyScore, simulateDraft } from "@/lib/engine/rules";
import { weekOf } from "@/lib/engine/scheduler";
import {
  hariKewalahanBerturut,
  hitungPoin,
  type PoinHarian,
} from "@/lib/engine/overwhelmed";
import type {
  AlternativeSlot,
  CapacityProfile,
  CheckIn,
  CheckInLevel,
  EventItem,
  OrgTemplate,
  SimulationHistoryItem,
  SubTaskItem,
  TaskItem,
} from "@/lib/engine/types";
import { DesktopSidebar } from "@/components/layout/DesktopSidebar";
import { FloatingDock } from "@/components/layout/FloatingDock";
import { MobileHeader } from "@/components/layout/MobileHeader";
import { ToastBanner } from "@/components/layout/ToastBanner";
import type { ActiveTab, NavItemDef } from "@/components/layout/types";
import { AddActivitySheet } from "@/components/modals/AddActivitySheet";
import { DecisionSheet } from "@/components/modals/DecisionSheet";
import { EventDetailSheet } from "@/components/modals/EventDetailSheet";
import { ImportScheduleSheet } from "@/components/modals/ImportScheduleSheet";
import {
  ReadPosterSheet,
  type PosterConfirmPayload,
} from "@/components/modals/ReadPosterSheet";
import { CheckInCard } from "@/components/calendar/CheckInCard";
import { PrivacyNotice } from "@/components/calendar/PrivacyNotice";
import { CalendarPage } from "@/views/CalendarPage";
import { ProfilePage } from "@/views/ProfilePage";
import { TasksPage } from "@/views/TasksPage";
import { WorkloadPage } from "@/views/WorkloadPage";

export function PlannerApp() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("kalender");

  const [personaId, setPersonaId] = useState<string>(DEMO_PERSONAS[0].id);
  const INITIAL_USER =
    DEMO_PERSONAS.find((p) => p.id === personaId) ?? DEMO_PERSONAS[0];

  const [events, setEvents] = useState<EventItem[]>(() =>
    structuredClone(DEMO_PERSONAS[0].acara)
  );
  const [tasks, setTasks] = useState<TaskItem[]>(() =>
    structuredClone(DEMO_PERSONAS[0].tugas)
  );
  const [profile, setProfile] = useState<CapacityProfile>(() =>
    structuredClone(DEMO_PERSONAS[0].profil)
  );
  const [checkIns, setCheckIns] = useState<CheckIn[]>([]);
  const [privacyDismissed, setPrivacyDismissed] = useState(false);
  const [posterOpen, setPosterOpen] = useState(false);
  const [orgTemplates, setOrgTemplates] = useState<OrgTemplate[]>(() =>
    structuredClone(ORG_TEMPLATES)
  );
  const [simulationHistory, setSimulationHistory] = useState<
    SimulationHistoryItem[]
  >([]);

  const [selectedDate, setSelectedDate] = useState<string>(TODAY_DATE);
  const [isOffline, setIsOffline] = useState<boolean>(false);

  const [googleConnected, setGoogleConnected] = useState<boolean>(false);
  const [googleAutoExport, setGoogleAutoExport] = useState<boolean>(true);

  // Sheets & Modals
  const [addSheetOpen, setAddSheetOpen] = useState(false);
  const [prefillSentence, setPrefillSentence] = useState<string | undefined>(
    undefined
  );
  const [addInitialTab, setAddInitialTab] = useState<
    "ai" | "whatsapp" | "manual"
  >("ai");
  const [importSheetOpen, setImportSheetOpen] = useState(false);
  const [detailEvent, setDetailEvent] = useState<EventItem | null>(null);

  // Draft & Decision Card state
  const [draftEvents, setDraftEvents] = useState<EventItem[]>([]);
  const [pendingTaskSlotId, setPendingTaskSlotId] = useState<string | null>(
    null
  );
  const [selectedAltId, setSelectedAltId] = useState<string | null>(null);
  const [decisionOpen, setDecisionOpen] = useState(false);

  // PWA Install Banner & Toast
  const [completedFlows, setCompletedFlows] = useState(0);
  const [installDismissed, setInstallDismissed] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => setToast(msg);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3400);
    return () => clearTimeout(t);
  }, [toast]);

  // Listen to real browser network status
  useEffect(() => {
    const syncNetwork = () => setIsOffline(!navigator.onLine);
    syncNetwork();
    window.addEventListener("offline", syncNetwork);
    window.addEventListener("online", syncNetwork);
    return () => {
      window.removeEventListener("offline", syncNetwork);
      window.removeEventListener("online", syncNetwork);
    };
  }, []);

  const { weekly: weeklyScore, conflicts } = useMemo(
    () => calculateWeeklyScore(DEMO_WEEK_DATES, events, tasks, profile),
    [events, tasks, profile]
  );

  const pendingTaskCount = useMemo(
    () => tasks.filter((t) => !t.selesai).length,
    [tasks]
  );

  const conflictCount = useMemo(
    () =>
      conflicts.filter((c) => c.level === "keras" || c.level === "lunak")
        .length,
    [conflicts]
  );

  // Simulasi memakai pekan yang memuat draf; draf di luar pekan demo tetap dihitung di pekannya.
  const simDates = useMemo(() => {
    const luar = draftEvents.find((d) => !DEMO_WEEK_DATES.includes(d.tanggal));
    return luar ? weekOf(luar.tanggal) : DEMO_WEEK_DATES;
  }, [draftEvents]);

  const baseSimulation = useMemo(() => {
    if (draftEvents.length === 0) return null;
    return simulateDraft(events, draftEvents, tasks, profile, simDates);
  }, [events, draftEvents, tasks, profile, simDates]);

  const displaySimulation = useMemo(() => {
    if (!baseSimulation) return null;
    if (!selectedAltId) return baseSimulation;
    const chosenAlt = baseSimulation.slotAlternatif.find(
      (a) => a.id === selectedAltId
    );
    if (!chosenAlt) return baseSimulation;
    const altSim = simulateDraft(
      events,
      chosenAlt.draftEventsAdjusted,
      tasks,
      profile,
      simDates
    );
    return {
      ...altSim,
      slotAlternatif: baseSimulation.slotAlternatif,
    };
  }, [baseSimulation, selectedAltId, events, tasks, profile, simDates]);

  // F17: poin overwhelmed = skor beban + check-in (skor beban tidak berubah)
  const poinPekan: PoinHarian[] = useMemo(
    () =>
      weeklyScore.harian.map((h) =>
        hitungPoin(
          h.tanggal,
          h.skor,
          checkIns.find((c) => c.tanggal === h.tanggal)?.tingkat ?? null
        )
      ),
    [weeklyScore, checkIns]
  );
  const poinHariIni =
    poinPekan.find((p) => p.tanggal === TODAY_DATE) ?? poinPekan[0];
  const hariKewalahan = hariKewalahanBerturut(checkIns, TODAY_DATE);

  const handleCheckIn = (tingkat: CheckInLevel) => {
    setCheckIns((prev) => [
      ...prev.filter((c) => c.tanggal !== TODAY_DATE),
      { tanggal: TODAY_DATE, tingkat },
    ]);
  };

  const handleSwitchPersona = (id: string) => {
    const p = DEMO_PERSONAS.find((x) => x.id === id);
    if (!p) return;
    setPersonaId(id);
    setEvents(structuredClone(p.acara));
    setTasks(structuredClone(p.tugas));
    setProfile(structuredClone(p.profil));
    setCheckIns([]);
    setSimulationHistory([]);
    setDraftEvents([]);
    setDecisionOpen(false);
    setSelectedDate(TODAY_DATE);
    setActiveTab("kalender");
    showToast(`Mode demo: ${p.nama}, ${p.peran}`);
  };

  const handlePosterConfirm = (payload: PosterConfirmPayload) => {
    if (payload.tugas.length > 0) {
      setTasks((prev) => [...payload.tugas, ...prev]);
    }
    if (payload.acara.length > 0) {
      handleStartEvaluation(payload.acara);
    } else {
      setActiveTab("tugas");
    }
    showToast(
      `${payload.tugas.length + payload.acara.length} tanggal dari ${payload.namaAcara} dimasukkan`
    );
  };

  const handleOpenAdd = (
    sentence?: string,
    tab: "ai" | "whatsapp" | "manual" = "ai"
  ) => {
    setPrefillSentence(sentence);
    setAddInitialTab(tab);
    setAddSheetOpen(true);
  };

  const handleStartEvaluation = (drafts: EventItem[], taskId?: string) => {
    setDraftEvents(drafts);
    setPendingTaskSlotId(taskId ?? null);
    setSelectedAltId(null);
    setAddSheetOpen(false);
    setDecisionOpen(true);
  };

  const recordHistory = (
    tindakan: "disimpan" | "pakai_alternatif" | "dibatalkan",
    evList: EventItem[]
  ) => {
    if (!displaySimulation || evList.length === 0) return;
    const entry: SimulationHistoryItem = {
      id: `hist-${Date.now()}`,
      judulRingkas:
        evList.length > 1
          ? `${evList[0].judul} (+${evList.length - 1} sesi)`
          : evList[0].judul,
      waktuSimulasi: "Baru saja",
      keputusan: displaySimulation.keputusan,
      skorSebelum: displaySimulation.sebelum.skor,
      skorSesudah: displaySimulation.sesudah.skor,
      tindakan,
      draftEvents: evList,
    };
    setSimulationHistory((prev) => [entry, ...prev].slice(0, 8));
  };

  const handleConfirmSave = (
    eventsToSave: EventItem[],
    usedAlternative: boolean
  ) => {
    const sudahAda = new Set(events.map((e) => e.id));
    const activated = eventsToSave.map((e) => ({
      ...e,
      id: sudahAda.has(e.id) ? `${e.id}-${Date.now()}` : e.id,
      status: "aktif" as const,
      terlaksana: true,
    }));
    setEvents((prev) => [...prev, ...activated]);
    if (pendingTaskSlotId) {
      setTasks((prev) =>
        prev.map((t) =>
          t.id === pendingTaskSlotId ? { ...t, punyaSlotKerja: true } : t
        )
      );
      setPendingTaskSlotId(null);
    }
    recordHistory(
      usedAlternative ? "pakai_alternatif" : "disimpan",
      eventsToSave
    );
    setDraftEvents([]);
    setSelectedAltId(null);
    setDecisionOpen(false);
    setCompletedFlows((c) => c + 1);
    if (activated[0]?.tanggal) {
      setSelectedDate(activated[0].tanggal);
    }
    setActiveTab("kalender");
    const exportNote =
      googleConnected && googleAutoExport
        ? " dan diekspor ke Google Calendar"
        : "";
    showToast(
      usedAlternative
        ? `Dijadwalkan di slot alternatif${exportNote}`
        : `Kegiatan ditambahkan ke kalender${exportNote}`
    );
  };

  const handleCancelDecision = () => {
    recordHistory("dibatalkan", draftEvents);
    setDecisionOpen(false);
    setDraftEvents([]);
    setPendingTaskSlotId(null);
    setSelectedAltId(null);
  };

  const handleUpdateEvent = (updated: EventItem) => {
    setEvents((prev) =>
      prev.map((e) => (e.id === updated.id ? updated : e))
    );
    setDetailEvent(updated);
    showToast("Perubahan acara disimpan dan skor dihitung ulang");
  };

  const handleDeleteEvent = (id: string) => {
    setEvents((prev) => prev.filter((e) => e.id !== id));
    setDetailEvent(null);
    showToast("Acara dihapus dan skor beban diperbarui");
  };

  const handleConfirmImport = (imported: EventItem[], sourceLabel: string) => {
    setEvents((prev) => [...prev, ...imported]);
    setActiveTab("kalender");
    if (imported[0]?.tanggal) setSelectedDate(imported[0].tanggal);
    showToast(`${imported.length} acara dari ${sourceLabel} masuk ke kalender`);
  };

  const handleConnectGoogle = () => {
    const gcalEvents: EventItem[] = [
      {
        id: `gcal-${Date.now()}-1`,
        judul: "Mentoring Beasiswa Kampus",
        kategori: "pribadi",
        tanggal: DEMO_WEEK_DATES[2],
        mulaiMenit: 840,
        selesaiMenit: 930,
        lokasi: "Google Meet",
        status: "aktif",
        sumber: "google_calendar",
        terlaksana: true,
      },
      {
        id: `gcal-${Date.now()}-2`,
        judul: "Rapat Evaluasi Semester",
        kategori: "organisasi",
        tanggal: DEMO_WEEK_DATES[4],
        mulaiMenit: 1020,
        selesaiMenit: 1110,
        lokasi: "Google Meet",
        status: "aktif",
        sumber: "google_calendar",
        terlaksana: true,
      },
    ];
    setEvents((prev) => [...prev, ...gcalEvents]);
    setGoogleConnected(true);
    showToast("Google Calendar terhubung dan 2 acara diimpor");
  };

  const handleDisconnectGoogle = () => {
    setEvents((prev) => prev.filter((e) => e.sumber !== "google_calendar"));
    setGoogleConnected(false);
    showToast("Koneksi Google Calendar diputus");
  };

  const handleCheckOrg = (drafts: EventItem[], org: OrgTemplate) => {
    handleStartEvaluation(drafts);
    showToast(`Memeriksa dampak komitmen ${org.nama}`);
  };

  const handleAddEstimatedOrg = (org: OrgTemplate) => {
    setOrgTemplates((prev) => [org, ...prev]);
    showToast(`Perkiraan komitmen ${org.nama} ditambahkan`);
  };

  const handleScheduleTaskSlot = (task: TaskItem) => {
    const slotDraft: EventItem = {
      id: `task-slot-${task.id}-${Date.now()}`,
      judul: `Kerjakan: ${task.judul}`,
      kategori: "tugas",
      tanggal: "2026-12-02",
      mulaiMenit: 960,
      selesaiMenit: 960 + task.estimasiJamMin * 60,
      lokasi: "Perpustakaan",
      status: "draf",
      sumber: "tugas",
      fleksibel: true,
    };
    handleStartEvaluation([slotDraft], task.id);
  };

  const handleCheckSubtaskSlots = (
    task: TaskItem,
    placedDrafts: EventItem[],
    muatSemua: boolean
  ) => {
    handleStartEvaluation(placedDrafts, muatSemua ? task.id : undefined);
    showToast(
      muatSemua
        ? `${placedDrafts.length} slot kerja disusun mundur dari tenggat`
        : `${placedDrafts.length} slot muat, sebagian langkah belum mendapat tempat`
    );
  };

  const handleTaskReminderAction = (
    taskId: string,
    action: "ditunda" | "diabaikan"
  ) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId ? { ...t, pengingatStatus: action } : t
      )
    );
    showToast(
      action === "ditunda"
        ? "Pengingat tugas ditunda"
        : "Pengingat tugas diabaikan"
    );
  };

  const handleCalibration = (feedback: "terlalu_ketat" | "terlalu_longgar") => {
    if (feedback === "terlalu_ketat") {
      setProfile((p) => ({
        ...p,
        kapasitasJamPerHari: Math.min(14, p.kapasitasJamPerHari + 1),
      }));
      showToast("Kapasitas harian dinaikkan +1 jam");
    } else {
      setProfile((p) => ({
        ...p,
        kapasitasJamPerHari: Math.max(4, p.kapasitasJamPerHari - 1),
      }));
      showToast("Kapasitas harian diturunkan 1 jam");
    }
  };

  const navItems: NavItemDef[] = [
    {
      id: "kalender",
      label: "Kalender",
      Icon: Calendar,
      count: conflictCount > 0 ? conflictCount : undefined,
    },
    { id: "beban", label: "Beban", Icon: Activity },
    {
      id: "tugas",
      label: "Tugas",
      Icon: ListChecks,
      count: pendingTaskCount > 0 ? pendingTaskCount : undefined,
    },
    { id: "profil", label: "Profil", Icon: User },
  ];

  const showInstallBanner = completedFlows >= 1 && !installDismissed;

  return (
    <div className="min-h-dvh lg:flex">
      <DesktopSidebar
        userName={INITIAL_USER.nama}
        kapasitasJamPerHari={profile.kapasitasJamPerHari}
        activeTab={activeTab}
        navItems={navItems}
        onSelectTab={setActiveTab}
        onOpenAdd={(tab) => handleOpenAdd(undefined, tab)}
        onOpenImport={() => setImportSheetOpen(true)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <MobileHeader
          kapasitasJamPerHari={profile.kapasitasJamPerHari}
          isOffline={isOffline}
          showInstallBanner={showInstallBanner}
          onDismissInstall={() => setInstallDismissed(true)}
        />

        <main className="flex-1 w-full max-w-[740px] lg:max-w-[1240px] mx-auto pt-5 lg:pt-7">
          {activeTab === "kalender" && (
            <div className="flex flex-col gap-4 px-4 sm:px-6 lg:px-8 mb-5">
              {!privacyDismissed && (
                <PrivacyNotice onDismiss={() => setPrivacyDismissed(true)} />
              )}
              <CheckInCard
                hariIni={poinHariIni}
                pekan={poinPekan}
                hariKewalahan={hariKewalahan}
                onCheckIn={handleCheckIn}
                onKurangiBeban={() => setActiveTab("tugas")}
              />
            </div>
          )}

          {activeTab === "kalender" && (
            <CalendarPage
              userName={INITIAL_USER.nama}
              weekDates={DEMO_WEEK_DATES}
              todayDate={TODAY_DATE}
              selectedDate={selectedDate}
              onSelectDate={setSelectedDate}
              events={events}
              tasks={tasks}
              profile={profile}
              weeklyScore={weeklyScore}
              conflicts={conflicts}
              onSelectEvent={setDetailEvent}
              onOpenAdd={handleOpenAdd}
              onOpenImport={() => setImportSheetOpen(true)}
              onScheduleTaskSlot={handleScheduleTaskSlot}
              onTaskReminderAction={handleTaskReminderAction}
              onNavigateTab={setActiveTab}
            />
          )}

          {activeTab === "beban" && (
            <WorkloadPage
              weekDates={DEMO_WEEK_DATES}
              events={events}
              weeklyScore={weeklyScore}
              profile={profile}
              orgTemplates={orgTemplates}
              simulationHistory={simulationHistory}
              isOffline={isOffline}
              onJumpToDay={(dateStr) => {
                setSelectedDate(dateStr);
                setActiveTab("kalender");
              }}
              onCheckOrgTemplate={handleCheckOrg}
              onAddEstimatedOrg={handleAddEstimatedOrg}
              onReopenCheck={(drafts) => handleStartEvaluation(drafts)}
              onToggleEventRealized={(eventId) =>
                setEvents((prev) =>
                  prev.map((e) =>
                    e.id === eventId
                      ? {
                          ...e,
                          terlaksana: e.terlaksana === false ? true : false,
                        }
                      : e
                  )
                )
              }
              onApplyReviewCalibration={(nextK) => {
                setProfile((p) => ({ ...p, kapasitasJamPerHari: nextK }));
                showToast(`Kapasitas harian diubah menjadi ${nextK} jam/hari`);
              }}
            />
          )}

          {activeTab === "tugas" && (
            <TasksPage
              tasks={tasks}
              events={events}
              profile={profile}
              weekDates={DEMO_WEEK_DATES}
              todayDate={TODAY_DATE}
              isOffline={isOffline}
              onAddTask={(newTask) => {
                setTasks((prev) => [newTask, ...prev]);
                showToast(`Tugas ${newTask.judul} ditambahkan`);
              }}
              onToggleTaskDone={(id) =>
                setTasks((prev) =>
                  prev.map((t) =>
                    t.id === id ? { ...t, selesai: !t.selesai } : t
                  )
                )
              }
              onUpdateTaskSubtasks={(
                taskId: string,
                subtugas: SubTaskItem[]
              ) =>
                setTasks((prev) =>
                  prev.map((t) => (t.id === taskId ? { ...t, subtugas } : t))
                )
              }
              onTaskReminderAction={handleTaskReminderAction}
              onScheduleTaskSlot={handleScheduleTaskSlot}
              onSimulateSubtaskSlots={handleCheckSubtaskSlots}
              onOpenPoster={() => setPosterOpen(true)}
            />
          )}

          {activeTab === "profil" && (
            <ProfilePage
              profile={profile}
              onUpdateProfile={setProfile}
              isOffline={isOffline}
              googleConnected={googleConnected}
              googleAutoExport={googleAutoExport}
              onConnectGoogle={handleConnectGoogle}
              onDisconnectGoogle={handleDisconnectGoogle}
              onToggleGoogleExport={() => setGoogleAutoExport((v) => !v)}
              onOpenImportSheet={() => setImportSheetOpen(true)}
              personas={DEMO_PERSONAS}
              activePersonaId={personaId}
              onSwitchPersona={handleSwitchPersona}
              onClearAllData={() => {
                setEvents([]);
                setTasks([]);
                setCheckIns([]);
                setSimulationHistory([]);
                showToast("Semua data jadwal telah dihapus");
              }}
            />
          )}
        </main>
      </div>

      <ToastBanner message={toast} onDismiss={() => setToast(null)} />

      <FloatingDock
        activeTab={activeTab}
        navItems={navItems}
        onSelectTab={setActiveTab}
        onQuickAdd={() => handleOpenAdd(undefined, "ai")}
      />

      <AddActivitySheet
        open={addSheetOpen}
        onClose={() => setAddSheetOpen(false)}
        weekDates={DEMO_WEEK_DATES}
        initialSentence={prefillSentence}
        initialTab={addInitialTab}
        isOffline={isOffline}
        onSimulateDrafts={(drafts) => handleStartEvaluation(drafts)}
        onOpenPoster={() => {
          setAddSheetOpen(false);
          setPosterOpen(true);
        }}
      />

      <ImportScheduleSheet
        open={importSheetOpen}
        onClose={() => setImportSheetOpen(false)}
        weekDates={DEMO_WEEK_DATES}
        isOffline={isOffline}
        onConfirmImport={handleConfirmImport}
      />

      <ReadPosterSheet
        open={posterOpen}
        onClose={() => setPosterOpen(false)}
        isOffline={isOffline}
        onConfirm={handlePosterConfirm}
      />

      <DecisionSheet
        open={decisionOpen}
        onClose={handleCancelDecision}
        draftEvents={draftEvents}
        simulation={displaySimulation}
        selectedAltId={selectedAltId}
        onSelectAlternative={(alt: AlternativeSlot | null) =>
          setSelectedAltId(alt?.id ?? null)
        }
        isOffline={isOffline}
        onConfirmSave={handleConfirmSave}
        onCalibration={handleCalibration}
      />

      <EventDetailSheet
        event={detailEvent}
        weekDates={DEMO_WEEK_DATES}
        conflicts={conflicts}
        onClose={() => setDetailEvent(null)}
        onUpdate={handleUpdateEvent}
        onDelete={handleDeleteEvent}
      />
    </div>
  );
}
