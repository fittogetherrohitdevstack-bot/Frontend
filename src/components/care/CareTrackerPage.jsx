import React, { useState, useEffect, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../../context/AuthContext";
import { getLocalDateString } from "../../utils/date";
import { CareDailyTrackerView } from "./CareDailyTrackerView";
import { CareRoutinesManager } from "./CareRoutinesManager";
import { CareHistoryCalendarView } from "./CareHistoryCalendarView";
import { CareProgressInsightsView } from "./CareProgressInsightsView";
import { CareAiAssistantView } from "./CareAiAssistantView";
import { CareProfileAndAiView } from "./CareProfileAndAiView";
import { CareJsonImportSheet } from "./CareJsonImportSheet";
import {
  CheckCircle2,
  ListChecks,
  Calendar,
  TrendingUp,
  Bot,
  SlidersHorizontal,
  Sparkles,
  Droplets,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import confetti from "canvas-confetti";
import { haptics } from "../../motion/Haptics";
import { toast } from "sonner";

const CARE_TABS = [
  { id: "today", label: "Today", icon: CheckCircle2 },
  { id: "routines", label: "Routines", icon: ListChecks },
  { id: "history", label: "History", icon: Calendar },
  { id: "progress", label: "Insights", icon: TrendingUp },
  { id: "assistant", label: "AI Coach", icon: Bot },
  { id: "profile", label: "Profile", icon: SlidersHorizontal },
];

export const CareTrackerPage = ({ domain = "skin", apiClient }) => {
  const isSkin = domain === "skin";
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlTab = searchParams.get("tab");

  const todayStr = useMemo(
    () => getLocalDateString(new Date(), user?.timezone || "Asia/Kolkata"),
    [user?.timezone]
  );
  const [selectedDate, setSelectedDate] = useState(todayStr);

  const [activeTab, setActiveTab] = useState(
    CARE_TABS.some((t) => t.id === urlTab) ? urlTab : "today"
  );
  const [pendingKeys, setPendingKeys] = useState({});
  const [aiPreview, setAiPreview] = useState(null);
  const [isJsonImportOpen, setIsJsonImportOpen] = useState(false);

  useEffect(() => {
    if (urlTab && CARE_TABS.some((t) => t.id === urlTab)) {
      setActiveTab(urlTab);
    }
  }, [urlTab]);

  const switchTab = (tabId) => {
    haptics.selection();
    setActiveTab(tabId);
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set("tab", tabId);
        return next;
      },
      { replace: true }
    );
  };

  // Core queries
  const { data: dayData, isLoading: isDayLoading } = useQuery({
    queryKey: [`${domain}-day`, selectedDate],
    queryFn: async () => {
      const res = await apiClient.getDay(selectedDate);
      return res.data?.data;
    },
  });

  const { data: calendarMonthData } = useQuery({
    queryKey: [`${domain}-calendar`, selectedDate.slice(0, 7)],
    queryFn: async () => {
      const res = await apiClient.getCalendarMonth(selectedDate.slice(0, 7));
      return res.data?.data;
    },
  });

  const { data: analyticsData } = useQuery({
    queryKey: [`${domain}-analytics`],
    queryFn: async () => {
      const res = await apiClient.getAnalytics();
      return res.data?.data;
    },
    staleTime: 30000,
  });

  const { data: routinesData = [] } = useQuery({
    queryKey: [`${domain}-routines`],
    queryFn: async () => {
      const res = await apiClient.getRoutines();
      return res.data?.data?.routines || [];
    },
  });

  const { data: profileData } = useQuery({
    queryKey: [`${domain}-profile`],
    queryFn: async () => {
      const res = await apiClient.getProfile();
      return res.data?.data?.profile;
    },
  });

  const monthStatusMap = useMemo(() => {
    const map = {};
    (calendarMonthData?.days || []).forEach((d) => {
      map[d.date] = d;
    });
    return map;
  }, [calendarMonthData]);

  // Celebratory confetti when 100% of Today's routine steps finish
  const summary = dayData?.summary;
  useEffect(() => {
    if (
      selectedDate === todayStr &&
      summary &&
      summary.totalScheduled > 0 &&
      summary.totalCompleted === summary.totalScheduled
    ) {
      try {
        confetti({
          particleCount: 65,
          spread: 70,
          origin: { y: 0.65 },
          colors: isSkin
            ? ["#8b5cf6", "#ec4899", "#10b981", "#c084fc"]
            : ["#0d9488", "#10b981", "#84cc16", "#2dd4bf"],
        });
      } catch (_) {}
    }
  }, [summary?.totalCompleted, summary?.totalScheduled, selectedDate, todayStr, isSkin]);

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: [`${domain}-day`] });
    queryClient.invalidateQueries({ queryKey: [`${domain}-day-dashboard`] });
    queryClient.invalidateQueries({ queryKey: [`${domain}-routines`] });
    queryClient.invalidateQueries({ queryKey: [`${domain}-calendar`] });
    queryClient.invalidateQueries({ queryKey: [`${domain}-analytics`] });
    queryClient.invalidateQueries({ queryKey: [`${domain}-profile`] });
  };

  // Optimistic single-step toggle matching Diet Tracker Undo UX
  const handleStepStatus = async (stepKey, nextStatus, skipReason = "") => {
    if (pendingKeys[stepKey]) return;
    setPendingKeys((p) => ({ ...p, [stepKey]: true }));

    const prevCached = queryClient.getQueryData([`${domain}-day`, selectedDate]);
    if (prevCached?.log?.steps) {
      const nextSteps = prevCached.log.steps.map((s) =>
        s.stepKey === stepKey
          ? {
              ...s,
              status: nextStatus,
              completedAt: nextStatus === "completed" ? new Date().toISOString() : null,
              skipReason: nextStatus === "skipped" ? skipReason : "",
            }
          : s
      );
      queryClient.setQueryData([`${domain}-day`, selectedDate], {
        ...prevCached,
        log: { ...prevCached.log, steps: nextSteps },
      });
    }

    try {
      const res = await apiClient.updateStepStatus({
        date: selectedDate,
        stepKey,
        status: nextStatus,
        skipReason,
      });
      const updated = res.data?.data;
      if (updated?.log) {
        queryClient.setQueryData([`${domain}-day`, selectedDate], (cur) => ({
          ...(cur || {}),
          date: selectedDate,
          log: updated.log,
          summary: updated.summary,
          calendarStatus: updated.calendarStatus,
        }));
      }
      queryClient.invalidateQueries({ queryKey: [`${domain}-calendar`] });
      queryClient.invalidateQueries({ queryKey: [`${domain}-analytics`] });
      queryClient.invalidateQueries({ queryKey: [`${domain}-day-dashboard`] });

      if (nextStatus === "completed") {
        toast.success("Step logged! Small win saved", {
          action: {
            label: "Undo",
            onClick: () => handleStepStatus(stepKey, "pending"),
          },
        });
      }
    } catch (err) {
      if (prevCached) {
        queryClient.setQueryData([`${domain}-day`, selectedDate], prevCached);
      }
      toast.error(err.response?.data?.message || "Failed to update step");
    } finally {
      setPendingKeys((p) => {
        const copy = { ...p };
        delete copy[stepKey];
        return copy;
      });
    }
  };

  // Routine-level bulk toggle ("Tick All", "Skip", "Reset")
  const routineGroupMutation = useMutation({
    mutationFn: ({ routineType, status }) =>
      apiClient.updateRoutineStatus({
        date: selectedDate,
        routineType,
        status,
      }),
    onSuccess: (res, { status }) => {
      const updated = res.data?.data;
      if (updated?.log) {
        queryClient.setQueryData([`${domain}-day`, selectedDate], (cur) => ({
          ...(cur || {}),
          date: selectedDate,
          log: updated.log,
          summary: updated.summary,
          calendarStatus: updated.calendarStatus,
        }));
      }
      invalidateAll();
      if (status === "completed") toast.success("Routine marked complete!");
      else if (status === "skipped") toast("Routine marked skipped");
      else toast("Routine reset to pending");
    },
    onError: (err) => toast.error(err.response?.data?.message || "Failed updating routine"),
  });

  const saveNotesMutation = useMutation({
    mutationFn: (notes) => apiClient.updateNotes({ date: selectedDate, notes }),
    onSuccess: () => {
      toast.success("Daily notes saved");
      invalidateAll();
    },
    onError: (err) => toast.error(err.response?.data?.message || "Failed to save note"),
  });

  const createRoutineMutation = useMutation({
    mutationFn: (payload) => apiClient.createRoutine(payload),
    onSuccess: () => {
      haptics.goal();
      toast.success("Routine created!");
      invalidateAll();
    },
    onError: (err) => toast.error(err.response?.data?.message || "Failed to create routine"),
  });

  const importJsonMutation = useMutation({
    mutationFn: (payload) => apiClient.importJson(payload),
    onSuccess: (res) => {
      haptics.goal();
      toast.success(res.data?.message || "Routines imported from JSON!");
      invalidateAll();
      setSelectedDate(todayStr);
      switchTab("today");
    },
    onError: (err) => toast.error(err.response?.data?.message || "Failed to import JSON routines"),
  });

  const updateRoutineMutation = useMutation({
    mutationFn: ({ id, payload }) => apiClient.updateRoutine(id, payload),
    onSuccess: () => {
      toast.success("Routine updated");
      invalidateAll();
    },
    onError: (err) => toast.error(err.response?.data?.message || "Failed to update routine"),
  });

  const toggleActiveMutation = useMutation({
    mutationFn: (id) => apiClient.toggleRoutineActive(id),
    onSuccess: (res) => {
      toast.info(res.data?.message || "Updated routine status");
      invalidateAll();
    },
  });

  const reorderMutation = useMutation({
    mutationFn: ({ id, stepIds }) => apiClient.reorderSteps(id, stepIds),
    onSuccess: () => invalidateAll(),
  });

  const deleteRoutineMutation = useMutation({
    mutationFn: (id) => apiClient.deleteRoutine(id),
    onSuccess: () => {
      toast.info("Routine deleted (past daily history preserved)");
      invalidateAll();
    },
  });

  const saveProfileMutation = useMutation({
    mutationFn: (payload) => apiClient.updateProfile(payload),
    onSuccess: () => invalidateAll(),
    onError: (err) => toast.error(err.response?.data?.message || "Failed to save profile"),
  });

  const generateAiMutation = useMutation({
    mutationFn: (overrides) => apiClient.generateAiRoutine({ profileOverrides: overrides }),
    onSuccess: (res) => {
      haptics.goal();
      setAiPreview(res.data?.data?.preview);
      switchTab("profile");
    },
    onError: (err) => toast.error(err.response?.data?.message || "AI generation failed"),
  });

  const applyAiMutation = useMutation({
    mutationFn: ({ routines, replaceExistingOfSameType }) =>
      apiClient.applyAiRoutine({ routines, replaceExistingOfSameType }),
    onSuccess: (res) => {
      haptics.goal();
      toast.success(res.data?.message || "Routines saved!");
      setAiPreview(null);
      invalidateAll();
      setSelectedDate(todayStr);
      switchTab("today");
    },
    onError: (err) => toast.error(err.response?.data?.message || "Failed to apply routines"),
  });

  const HeroIcon = isSkin ? Sparkles : Droplets;

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-4xl mx-auto space-y-4 sm:space-y-5 pb-24 sm:pb-12"
    >
      {/* Native App Top Header & Full-Width Segmented Mode Switcher matching DailyTrackerPage */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 shadow-xs ${
              isSkin
                ? "bg-purple-100 border-purple-300/80 text-purple-700"
                : "bg-teal-100 border-teal-300/80 text-teal-700"
            }`}
          >
            <HeroIcon className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-2xl font-black text-slate-900 tracking-tight leading-tight">
              {isSkin ? "Daily Skin Care Tracker" : "Daily Hair Care Tracker"}
            </h1>
            <p className="text-[11px] sm:text-xs text-slate-500 font-medium leading-snug">
              {isSkin
                ? "Tap steps as you go · AM, PM & AI skincare coaching"
                : "Tap scalp, wash & night steps · AI routine & streak"}
            </p>
          </div>
        </div>

        {/* Full-Width Responsive App Segmented Control (zero horizontal scroll at 320px!) */}
        <div className="grid grid-cols-3 sm:grid-cols-6 bg-white border border-slate-200/90 rounded-2xl p-1 gap-1 shadow-xs w-full">
          {CARE_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => switchTab(tab.id)}
                className={`min-h-[40px] px-1.5 sm:px-2 text-[11px] sm:text-xs rounded-xl transition-all flex items-center justify-center gap-1 cursor-pointer ${
                  isActive
                    ? isSkin
                      ? "bg-purple-600 text-white shadow-xs font-black ring-1 ring-purple-400"
                      : "bg-teal-600 text-white shadow-xs font-black ring-1 ring-teal-400"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-50 font-semibold"
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Tab Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.16 }}
        >
          {activeTab === "today" && (
            <CareDailyTrackerView
              domain={domain}
              selectedDate={selectedDate}
              todayStr={todayStr}
              onSelectDate={setSelectedDate}
              dayData={dayData}
              isLoading={isDayLoading}
              streakDays={analyticsData?.currentStreak || 0}
              monthStatusMap={monthStatusMap}
              pendingKeys={pendingKeys}
              isMutatingRoutine={routineGroupMutation.isPending}
              onToggleStep={(stepKey, status) => handleStepStatus(stepKey, status)}
              onSkipStep={(stepKey, reason) =>
                handleStepStatus(stepKey, "skipped", reason)
              }
              onToggleRoutineGroup={(routineType, status) =>
                routineGroupMutation.mutate({ routineType, status })
              }
              onSaveNotes={(notes) => saveNotesMutation.mutate(notes)}
              isSavingNotes={saveNotesMutation.isPending}
              onOpenAiBuilder={() => switchTab("profile")}
              onOpenCreateRoutine={() => switchTab("routines")}
              onOpenJsonImport={() => setIsJsonImportOpen(true)}
              onOpenAssistant={() => switchTab("assistant")}
              onOpenHistory={() => switchTab("history")}
            />
          )}

          {activeTab === "routines" && (
            <CareRoutinesManager
              domain={domain}
              routines={routinesData}
              isMutating={
                createRoutineMutation.isPending || updateRoutineMutation.isPending
              }
              onCreateRoutine={(payload, onDone) =>
                createRoutineMutation.mutate(payload, { onSuccess: onDone })
              }
              onUpdateRoutine={(id, payload, onDone) =>
                updateRoutineMutation.mutate({ id, payload }, { onSuccess: onDone })
              }
              onToggleActive={(id) => toggleActiveMutation.mutate(id)}
              onReorderSteps={(id, stepIds) => reorderMutation.mutate({ id, stepIds })}
              onDeleteRoutine={(id) => deleteRoutineMutation.mutate(id)}
              onOpenAiGenerator={() => switchTab("profile")}
              onOpenJsonImport={() => setIsJsonImportOpen(true)}
            />
          )}

          {activeTab === "history" && (
            <CareHistoryCalendarView
              domain={domain}
              apiClient={apiClient}
              todayStr={todayStr}
            />
          )}

          {activeTab === "progress" && (
            <CareProgressInsightsView domain={domain} apiClient={apiClient} />
          )}

          {activeTab === "assistant" && (
            <CareAiAssistantView
              domain={domain}
              apiClient={apiClient}
              hasProfile={Boolean(profileData?.onboardingCompleted)}
              onOpenAiGenerator={() => switchTab("profile")}
            />
          )}

          {activeTab === "profile" && (
            <CareProfileAndAiView
              domain={domain}
              profile={profileData}
              isSavingProfile={saveProfileMutation.isPending}
              isGeneratingAi={generateAiMutation.isPending}
              isApplyingAi={applyAiMutation.isPending}
              aiPreview={aiPreview}
              setAiPreview={setAiPreview}
              onSaveProfile={async (payload, opts = {}) => {
                await saveProfileMutation.mutateAsync(payload);
                if (!opts.silent) {
                  toast.success(
                    isSkin ? "Skin profile saved!" : "Hair profile saved!"
                  );
                }
              }}
              onGenerateAiRoutine={(overrides) =>
                generateAiMutation.mutate(overrides)
              }
              onApplyAiRoutines={(routines, replaceExistingOfSameType) =>
                applyAiMutation.mutate({ routines, replaceExistingOfSameType })
              }
            />
          )}
        </motion.div>
      </AnimatePresence>

      <CareJsonImportSheet
        open={isJsonImportOpen}
        onOpenChange={setIsJsonImportOpen}
        domain={domain}
        isImporting={importJsonMutation.isPending}
        onImportRoutines={(payload, onDone) =>
          importJsonMutation.mutate(payload, { onSuccess: onDone })
        }
      />
    </motion.div>
  );
};

export default CareTrackerPage;
