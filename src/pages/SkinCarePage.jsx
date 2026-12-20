import React, { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { skinApi } from "../api/endpoints";
import { useAuth } from "../context/AuthContext";
import { getLocalDateString } from "../utils/date";
import { SkinDailyTrackerTab } from "../components/skin/SkinDailyTrackerTab";
import { SkinRoutinesTab } from "../components/skin/SkinRoutinesTab";
import { SkinHistoryCalendarTab } from "../components/skin/SkinHistoryCalendarTab";
import { SkinProgressTab } from "../components/skin/SkinProgressTab";
import { SkinAiAssistantTab } from "../components/skin/SkinAiAssistantTab";
import { SkinProfileTab } from "../components/skin/SkinProfileTab";
import {
  CheckSquare,
  ListChecks,
  Calendar,
  TrendingUp,
  Bot,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { haptics } from "../motion/Haptics";
import { toast } from "sonner";

const SKIN_TABS = [
  { id: "today", label: "Today", icon: CheckSquare },
  { id: "routines", label: "My Routines", icon: ListChecks },
  { id: "history", label: "History", icon: Calendar },
  { id: "progress", label: "Progress", icon: TrendingUp },
  { id: "assistant", label: "AI Assistant", icon: Bot },
  { id: "profile", label: "Profile", icon: SlidersHorizontal },
];

export const SkinCarePage = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlTab = searchParams.get("tab");

  const [activeTab, setActiveTab] = useState(
    SKIN_TABS.some((t) => t.id === urlTab) ? urlTab : "today"
  );
  const [pendingKeys, setPendingKeys] = useState({});
  const [aiPreview, setAiPreview] = useState(null);

  useEffect(() => {
    if (urlTab && SKIN_TABS.some((t) => t.id === urlTab)) {
      setActiveTab(urlTab);
    }
  }, [urlTab]);

  const todayStr = getLocalDateString(new Date(), user?.timezone || "Asia/Kolkata");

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

  // Queries
  const { data: dayData, isLoading: isDayLoading } = useQuery({
    queryKey: ["skin-day", todayStr],
    queryFn: async () => {
      const res = await skinApi.getDay(todayStr);
      return res.data?.data;
    },
  });

  const { data: routinesData = [] } = useQuery({
    queryKey: ["skin-routines"],
    queryFn: async () => {
      const res = await skinApi.getRoutines();
      return res.data?.data?.routines || [];
    },
  });

  const { data: profileData } = useQuery({
    queryKey: ["skin-profile"],
    queryFn: async () => {
      const res = await skinApi.getProfile();
      return res.data?.data?.profile;
    },
  });

  const invalidateSkinQueries = () => {
    queryClient.invalidateQueries({ queryKey: ["skin-day"] });
    queryClient.invalidateQueries({ queryKey: ["skin-routines"] });
    queryClient.invalidateQueries({ queryKey: ["skin-calendar"] });
    queryClient.invalidateQueries({ queryKey: ["skin-analytics"] });
    queryClient.invalidateQueries({ queryKey: ["skin-profile"] });
  };

  // Step toggle / skip with optimistic state + rapid-click lock per stepKey
  const handleStepStatus = async (stepKey, nextStatus, skipReason = "") => {
    if (pendingKeys[stepKey]) return;
    setPendingKeys((p) => ({ ...p, [stepKey]: true }));

    // Optimistic UI update
    const prevCached = queryClient.getQueryData(["skin-day", todayStr]);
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
      queryClient.setQueryData(["skin-day", todayStr], {
        ...prevCached,
        log: { ...prevCached.log, steps: nextSteps },
      });
    }

    try {
      const res = await skinApi.updateStepStatus({
        date: todayStr,
        stepKey,
        status: nextStatus,
        skipReason,
      });
      const updated = res.data?.data;
      if (updated?.log) {
        queryClient.setQueryData(["skin-day", todayStr], (cur) => ({
          ...(cur || {}),
          date: todayStr,
          log: updated.log,
          summary: updated.summary,
          calendarStatus: updated.calendarStatus,
        }));
      }
      queryClient.invalidateQueries({ queryKey: ["skin-calendar"] });
      queryClient.invalidateQueries({ queryKey: ["skin-analytics"] });
    } catch (err) {
      if (prevCached) {
        queryClient.setQueryData(["skin-day", todayStr], prevCached);
      }
      toast.error(err.response?.data?.message || "Failed to update skincare step");
    } finally {
      setPendingKeys((p) => {
        const copy = { ...p };
        delete copy[stepKey];
        return copy;
      });
    }
  };

  const saveNotesMutation = useMutation({
    mutationFn: (notes) => skinApi.updateNotes({ date: todayStr, notes }),
    onSuccess: () => {
      toast.success("Daily skin notes saved");
      invalidateSkinQueries();
    },
    onError: (err) => toast.error(err.response?.data?.message || "Failed to save note"),
  });

  const createRoutineMutation = useMutation({
    mutationFn: (payload) => skinApi.createRoutine(payload),
    onSuccess: (_, __, ctx) => {
      haptics.goal();
      toast.success("Skincare routine created!");
      invalidateSkinQueries();
    },
    onError: (err) => toast.error(err.response?.data?.message || "Failed to create routine"),
  });

  const updateRoutineMutation = useMutation({
    mutationFn: ({ id, payload }) => skinApi.updateRoutine(id, payload),
    onSuccess: () => {
      toast.success("Routine updated");
      invalidateSkinQueries();
    },
    onError: (err) => toast.error(err.response?.data?.message || "Failed to update routine"),
  });

  const toggleActiveMutation = useMutation({
    mutationFn: (id) => skinApi.toggleRoutineActive(id),
    onSuccess: (res) => {
      toast.info(res.data?.message || "Updated routine status");
      invalidateSkinQueries();
    },
  });

  const reorderMutation = useMutation({
    mutationFn: ({ id, stepIds }) => skinApi.reorderSteps(id, stepIds),
    onSuccess: () => invalidateSkinQueries(),
  });

  const deleteRoutineMutation = useMutation({
    mutationFn: (id) => skinApi.deleteRoutine(id),
    onSuccess: () => {
      toast.info("Routine deleted (past daily history preserved)");
      invalidateSkinQueries();
    },
  });

  const saveProfileMutation = useMutation({
    mutationFn: (payload) => skinApi.updateProfile(payload),
    onSuccess: () => invalidateSkinQueries(),
    onError: (err) => toast.error(err.response?.data?.message || "Failed to save profile"),
  });

  const generateAiMutation = useMutation({
    mutationFn: (overrides) => skinApi.generateAiRoutine({ profileOverrides: overrides }),
    onSuccess: (res) => {
      haptics.goal();
      setAiPreview(res.data?.data?.preview);
      switchTab("profile");
    },
    onError: (err) => toast.error(err.response?.data?.message || "AI generation failed"),
  });

  const applyAiMutation = useMutation({
    mutationFn: ({ routines, replaceExistingOfSameType }) =>
      skinApi.applyAiRoutine({ routines, replaceExistingOfSameType }),
    onSuccess: (res) => {
      haptics.goal();
      toast.success(res.data?.message || "AI routines saved!");
      setAiPreview(null);
      invalidateSkinQueries();
      switchTab("today");
    },
    onError: (err) => toast.error(err.response?.data?.message || "Failed to apply routines"),
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-5 max-w-5xl mx-auto pb-12"
    >
      {/* Compact Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-purple-600 to-pink-500 text-white flex items-center justify-center shadow-sm shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight truncate">
              AI Daily Skin Care
            </h1>
            <p className="text-xs font-medium text-slate-500 truncate">
              Personalized routines, daily check-ins, and streak consistency
            </p>
          </div>
        </div>
      </div>

      {/* Scrollable Mobile-First Tab Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 scrollbar-none border-b border-slate-200/80 -mx-3 px-3 sm:mx-0 sm:px-0">
        {SKIN_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => switchTab(tab.id)}
              className={`flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl text-xs font-extrabold whitespace-nowrap transition-all cursor-pointer shrink-0 min-h-[42px] ${
                isActive
                  ? "bg-purple-600 text-white shadow-sm shadow-purple-600/25"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
              }`}
            >
              <Icon className="w-4 h-4 stroke-[2.5]" />
              <span>{tab.label}</span>
            </button>
          );
        })}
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
            <SkinDailyTrackerTab
              dayData={dayData}
              isLoading={isDayLoading}
              pendingKeys={pendingKeys}
              onToggleStep={(stepKey, status) => handleStepStatus(stepKey, status)}
              onSkipStep={(stepKey, reason) => handleStepStatus(stepKey, "skipped", reason)}
              onSaveNotes={(notes) => saveNotesMutation.mutate(notes)}
              isSavingNotes={saveNotesMutation.isPending}
              onOpenAiGenerator={() => switchTab("profile")}
              onOpenCreateRoutine={() => switchTab("routines")}
            />
          )}

          {activeTab === "routines" && (
            <SkinRoutinesTab
              routines={routinesData}
              isMutating={createRoutineMutation.isPending || updateRoutineMutation.isPending}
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
            />
          )}

          {activeTab === "history" && <SkinHistoryCalendarTab todayStr={todayStr} />}

          {activeTab === "progress" && <SkinProgressTab />}

          {activeTab === "assistant" && (
            <SkinAiAssistantTab
              hasProfile={Boolean(profileData?.onboardingCompleted)}
              onOpenAiGenerator={() => switchTab("profile")}
            />
          )}

          {activeTab === "profile" && (
            <SkinProfileTab
              profile={profileData}
              isSavingProfile={saveProfileMutation.isPending}
              isGeneratingAi={generateAiMutation.isPending}
              isApplyingAi={applyAiMutation.isPending}
              aiPreview={aiPreview}
              setAiPreview={setAiPreview}
              onSaveProfile={async (payload, opts = {}) => {
                await saveProfileMutation.mutateAsync(payload);
                if (!opts.silent) toast.success("Skin profile saved!");
              }}
              onGenerateAiRoutine={(overrides) => generateAiMutation.mutate(overrides)}
              onApplyAiRoutines={(routines, replaceExistingOfSameType) =>
                applyAiMutation.mutate({ routines, replaceExistingOfSameType })
              }
            />
          )}
        </motion.div>
      </AnimatePresence>
    </motion.div>
  );
};

export default SkinCarePage;
