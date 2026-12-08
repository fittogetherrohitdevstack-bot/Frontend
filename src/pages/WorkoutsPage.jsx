import React, { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { workoutApi, squadWorkoutApi } from "../api/endpoints";
import { GlassCard } from "../components/ui/GlassCard";
import { Button } from "../components/ui/Button";
import { Skeleton } from "../components/ui/Skeleton";
import {
  Dumbbell,
  Play,
  CheckCircle2,
  Calendar,
  Trophy,
  TrendingUp,
  Sparkles,
  Flame,
  Plus,
  Layers,
  History,
  Activity,
  ArrowLeft,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { haptics } from "../motion/Haptics";
import { toast } from "sonner";

// Tab Subcomponents
import WorkoutDashboardTab from "../components/workouts/WorkoutDashboardTab";
import WorkoutPlansTab from "../components/workouts/WorkoutPlansTab";
import ExerciseLibraryTab from "../components/workouts/ExerciseLibraryTab";
import LiveWorkoutTracker from "../components/workouts/LiveWorkoutTracker";
import WorkoutSummaryModal from "../components/workouts/WorkoutSummaryModal";
import WorkoutHistoryTab from "../components/workouts/WorkoutHistoryTab";
import WorkoutAnalyticsTab from "../components/workouts/WorkoutAnalyticsTab";
import PersonalRecordsTab from "../components/workouts/PersonalRecordsTab";
import ReusePreviousExercisesModal from "../components/workouts/ReusePreviousExercisesModal";

const TABS = [
  { id: "dashboard", label: "Today", icon: Activity },
  { id: "plans", label: "Plans", icon: Calendar },
  { id: "history", label: "History", icon: History },
  { id: "exercises", label: "Exercises", icon: Dumbbell },
  { id: "analytics", label: "Analytics", icon: TrendingUp },
  { id: "records", label: "PRs", icon: Trophy },
];

export const WorkoutsPage = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlTab = searchParams.get("tab");
  const urlSubTab = searchParams.get("subtab");

  const [activeTab, setActiveTab] = useState(
    ["dashboard", "plans", "exercises", "history", "analytics", "records"].includes(urlTab)
      ? urlTab
      : "dashboard"
  );

  useEffect(() => {
    if (urlTab && ["dashboard", "plans", "exercises", "history", "analytics", "records"].includes(urlTab)) {
      setActiveTab(urlTab);
    }
  }, [urlTab]);

  // Live session state
  const [isLiveTrackerOpen, setIsLiveTrackerOpen] = useState(false);
  const [activeSession, setActiveSession] = useState(null);
  const [exerciseMeta, setExerciseMeta] = useState({});

  // Completion summary modal state
  const [summaryData, setSummaryData] = useState(null);
  const [isSummaryOpen, setIsSummaryOpen] = useState(false);
  const [completedSessionId, setCompletedSessionId] = useState(null);

  // Reuse previous exercises modal state
  const [reuseModalOpen, setReuseModalOpen] = useState(false);
  const [previousDaySession, setPreviousDaySession] = useState(null);
  const [reuseTargetScheduledDay, setReuseTargetScheduledDay] = useState(null);
  const [isLoadingPrevious, setIsLoadingPrevious] = useState(false);

  // 1. Fetch Dashboard data
  const { data: dashboardData, isLoading: isLoadingDashboard } = useQuery({
    queryKey: ["workout-dashboard"],
    queryFn: async () => {
      const res = await workoutApi.getDashboard();
      return res.data?.data;
    },
  });

  // Automatically sync active in-progress session if one exists
  useEffect(() => {
    if (dashboardData?.hasActiveSession && dashboardData?.activeSession) {
      setActiveSession(dashboardData.activeSession);
    }
  }, [dashboardData]);

  // Hydrate progression metadata (rules, pending weight intentions, overload eval) whenever active session changes
  useEffect(() => {
    if (!activeSession?._id) {
      setExerciseMeta({});
      return;
    }
    workoutApi
      .getActiveSession()
      .then((res) => {
        if (res.data?.data?.exerciseMeta) {
          setExerciseMeta(res.data.data.exerciseMeta);
        }
      })
      .catch(() => {});
  }, [activeSession?._id]);

  // Fetch pending squad workout submissions count for subtle banner notification
  const { data: pendingSquadWorkouts } = useQuery({
    queryKey: ["squad-workouts-pending"],
    queryFn: async () => {
      const res = await squadWorkoutApi.getPending();
      return res.data?.data || { submissions: [], pendingCount: 0 };
    },
    staleTime: 30000,
  });

  // 2. Start workout session mutation
  const startSessionMutation = useMutation({
    mutationFn: (payload) => workoutApi.startSession(payload),
    onSuccess: (res) => {
      const session = res.data?.data?.session;
      const meta = res.data?.data?.exerciseMeta || {};
      setActiveSession(session);
      setExerciseMeta(meta);
      setIsLiveTrackerOpen(true);
      queryClient.invalidateQueries({ queryKey: ["workout-dashboard"] });
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || "Failed to start workout session");
    },
  });

  // 3. Live save mutation (debounced autosave)
  const liveSaveMutation = useMutation({
    mutationFn: (payload) => {
      if (!activeSession?._id) return Promise.resolve();
      return workoutApi.liveSaveSession(activeSession._id, payload);
    },
    onSuccess: (res) => {
      if (res?.data?.data?.session) {
        setActiveSession(res.data.data.session);
      }
      if (res?.data?.data?.exerciseMeta) {
        setExerciseMeta(res.data.data.exerciseMeta);
      }
    },
  });

  // 4. Finish workout mutation
  const finishSessionMutation = useMutation({
    mutationFn: (payload) => {
      if (!activeSession?._id) throw new Error("No active session");
      return workoutApi.finishSession(activeSession._id, payload);
    },
    onSuccess: (res) => {
      const result = res.data?.data;
      setSummaryData(result?.summary);
      setCompletedSessionId(result?.session?._id);
      setIsSummaryOpen(true);
      setIsLiveTrackerOpen(false);
      setActiveSession(null);

      // Invalidate all related caches
      queryClient.invalidateQueries({ queryKey: ["workout-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["workout-history"] });
      queryClient.invalidateQueries({ queryKey: ["workout-analytics"] });
      queryClient.invalidateQueries({ queryKey: ["workout-muscle-map"] });
      queryClient.invalidateQueries({ queryKey: ["personal-records-full"] });
      queryClient.invalidateQueries({ queryKey: ["personal-records"] });
      queryClient.invalidateQueries({ queryKey: ["my-dashboard-summary"] });
      queryClient.invalidateQueries({ queryKey: ["group-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["group-leaderboard"] });
      queryClient.invalidateQueries({ queryKey: ["group-challenges"] });
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || "Failed to finish workout");
    },
  });

  // 5. Cancel workout mutation
  const cancelSessionMutation = useMutation({
    mutationFn: () => {
      if (!activeSession?._id) return Promise.resolve();
      return workoutApi.cancelSession(activeSession._id);
    },
    onSuccess: () => {
      toast.info("Workout session cancelled");
      setIsLiveTrackerOpen(false);
      setActiveSession(null);
      queryClient.invalidateQueries({ queryKey: ["workout-dashboard"] });
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || "Failed to cancel session");
    },
  });

  // 6. Share to squad feed mutation
  const shareToFeedMutation = useMutation({
    mutationFn: ({ caption }) => {
      if (!completedSessionId) throw new Error("No completed session to share");
      return workoutApi.shareSession(completedSessionId, { caption });
    },
    onSuccess: () => {
      toast.success("Workout shared to squad feed!");
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || "Failed to share workout");
    },
  });

  // 7. Mark Attendance / Rest day quick mutation
  const markAttendanceMutation = useMutation({
    mutationFn: (status = "rest") =>
      workoutApi.markAttendance({
        status,
        workoutName: status === "rest" ? "Rest Day Honored" : "Quick Workout",
      }),
    onSuccess: (_, status) => {
      haptics.goal();
      toast.success(
        status === "rest"
          ? "Rest day logged! +30 points earned 🧘"
          : "Workout attendance recorded! +30 points 💪"
      );
      queryClient.invalidateQueries({ queryKey: ["workout-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["today-workout"] });
      queryClient.invalidateQueries({ queryKey: ["my-dashboard-summary"] });
      queryClient.invalidateQueries({ queryKey: ["group-dashboard"] });
    },
  });

  // Handler: Start today's workout with previous exercises check
  const handleStartTodayWorkout = async (scheduledDay) => {
    const planId = dashboardData?.activePlan?._id || null;
    const dayOfWeek =
      scheduledDay?.dayOfWeek !== undefined && scheduledDay?.dayOfWeek !== null
        ? scheduledDay.dayOfWeek
        : dashboardData?.todayWorkout?.dayOfWeek;
    const workoutName =
      scheduledDay?.dayName ||
      dashboardData?.todayWorkout?.dayName ||
      "Daily Workout";
    const dayName = scheduledDay?.dayName || "";

    setReuseTargetScheduledDay(scheduledDay);

    setIsLoadingPrevious(true);
    try {
      const res = await workoutApi.getPreviousDayExercises({
        planId,
        dayOfWeek,
        workoutName,
        dayName,
      });

      const data = res.data?.data;
      if (data?.hasPreviousWorkout && data?.previousSession?.exercises?.length > 0) {
        setPreviousDaySession(data.previousSession);
        setReuseModalOpen(true);
        setIsLoadingPrevious(false);
        return;
      }
    } catch (err) {
      console.warn("Failed to fetch previous exercises:", err);
    } finally {
      setIsLoadingPrevious(false);
    }

    // Fallback: If no previous session found, start immediately with plan exercises
    const payload = {
      workoutPlanId: planId,
      workoutName,
      targetMuscles: scheduledDay?.targetMuscles || [],
      exercises: scheduledDay?.exercises || [],
      dayOfWeek: dayOfWeek !== undefined && dayOfWeek !== null ? dayOfWeek : null,
      planDayName: dayName,
    };
    startSessionMutation.mutate(payload);
  };

  // Handler: Confirm reuse of previous exercises (Option A / Option B)
  const handleConfirmReuse = ({ exercises: chosenExercises }) => {
    setReuseModalOpen(false);
    const planId = dashboardData?.activePlan?._id || null;
    const dayOfWeek =
      reuseTargetScheduledDay?.dayOfWeek !== undefined &&
      reuseTargetScheduledDay?.dayOfWeek !== null
        ? reuseTargetScheduledDay.dayOfWeek
        : dashboardData?.todayWorkout?.dayOfWeek;
    const workoutName =
      reuseTargetScheduledDay?.dayName ||
      previousDaySession?.workoutName ||
      "Daily Workout";
    const dayName =
      reuseTargetScheduledDay?.dayName || previousDaySession?.planDayName || "";

    const payload = {
      workoutPlanId: planId,
      workoutName,
      targetMuscles: reuseTargetScheduledDay?.targetMuscles || [],
      exercises: chosenExercises,
      dayOfWeek: dayOfWeek !== undefined && dayOfWeek !== null ? dayOfWeek : null,
      planDayName: dayName,
    };

    startSessionMutation.mutate(payload);
  };

  // Handler: Start fresh (Option C: skip suggestions)
  const handleStartFresh = () => {
    setReuseModalOpen(false);
    const planId = dashboardData?.activePlan?._id || null;
    const dayOfWeek =
      reuseTargetScheduledDay?.dayOfWeek !== undefined &&
      reuseTargetScheduledDay?.dayOfWeek !== null
        ? reuseTargetScheduledDay.dayOfWeek
        : dashboardData?.todayWorkout?.dayOfWeek;
    const workoutName = reuseTargetScheduledDay?.dayName || "Daily Workout";
    const dayName = reuseTargetScheduledDay?.dayName || "";

    const payload = {
      workoutPlanId: planId,
      workoutName,
      targetMuscles: reuseTargetScheduledDay?.targetMuscles || [],
      exercises: reuseTargetScheduledDay?.exercises || [],
      dayOfWeek: dayOfWeek !== undefined && dayOfWeek !== null ? dayOfWeek : null,
      planDayName: dayName,
    };

    startSessionMutation.mutate(payload);
  };

  // Handler: Start session directly from a squad mate's today plan
  const handleStartWithSquadPlan = ({ teammate, workoutName, targetMuscles, exercises }) => {
    const payload = {
      workoutName: workoutName || `${teammate?.name || "Squad"}'s Workout`,
      targetMuscles: targetMuscles || [],
      exercises: exercises || [],
    };
    startSessionMutation.mutate(payload);
  };

  // Handler: Start with single exercise from library
  const handleStartWithExercise = (exercise) => {
    const payload = {
      workoutName: `${exercise.name} Focus Session`,
      targetMuscles: [exercise.primaryMuscle],
      exercises: [
        {
          exerciseId: exercise._id,
          name: exercise.name,
          primaryMuscle: exercise.primaryMuscle,
          videoUrl: exercise.videoUrl || "",
          videoUrlFemale: exercise.videoUrlFemale || "",
          gifUrl: exercise.gifUrl || "",
          thumbnailUrl: exercise.thumbnailUrl || "",
          images: exercise.images || [],
          mediaType:
            exercise.mediaType ||
            (exercise.videoUrl ? "video" : exercise.gifUrl ? "gif" : "text_only"),
          instructions: exercise.instructions || [],
          equipment: exercise.equipment || "",
          targetSets: 3,
          targetReps: 10,
        },
      ],
    };
    startSessionMutation.mutate(payload);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-6 max-w-5xl mx-auto pb-12"
    >
      {/* If Live Workout Tracker is active, show tracker view */}
      {isLiveTrackerOpen && activeSession ? (
        <div className="space-y-4">
          <LiveWorkoutTracker
            session={activeSession}
            initialExerciseMeta={exerciseMeta}
            onMinimize={() => setIsLiveTrackerOpen(false)}
            onLiveSave={(data) => liveSaveMutation.mutate(data)}
            onFinishWorkout={(data) => finishSessionMutation.mutateAsync(data)}
            onFinishFriendsOnly={() => {
              setIsLiveTrackerOpen(false);
              queryClient.invalidateQueries({ queryKey: ["squad-workouts-sent"] });
            }}
            onCancelWorkout={() => cancelSessionMutation.mutate()}
            isFinishing={finishSessionMutation.isPending}
          />
        </div>
      ) : (
        <>
          {/* Pending Squad Workout Approvals Banner */}
          {(pendingSquadWorkouts?.pendingCount || 0) > 0 && (
            <div className="p-3 sm:p-3.5 rounded-2xl bg-indigo-50/90 border border-indigo-200 flex flex-wrap items-center justify-between gap-2.5 shadow-2xs">
              <div className="min-w-0 flex-1">
                <p className="text-xs sm:text-sm font-black text-indigo-950">
                  {pendingSquadWorkouts.pendingCount} Squad Workout
                  {pendingSquadWorkouts.pendingCount === 1 ? "" : "s"} Waiting for Your Review
                </p>
                <p className="text-[11px] font-semibold text-indigo-700 truncate">
                  A squad mate recorded a workout for you. Inspect, edit if needed, and approve to save it.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate("/group?tab=workouts&subtab=pending")}
                className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black shrink-0 cursor-pointer transition-colors"
              >
                Review &amp; Approve
              </button>
            </div>
          )}
          {/* Main Top Tab Navigation */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 scrollbar-none border-b border-slate-200/80 -mx-4 px-4 sm:mx-0 sm:px-0">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <motion.button
                  key={tab.id}
                  type="button"
                  whileTap={{ scale: 0.95 }}
                  onClick={() => {
                    haptics.selection();
                    setActiveTab(tab.id);
                    setSearchParams(
                      (prev) => {
                        const next = new URLSearchParams(prev);
                        next.set("tab", tab.id);
                        if (tab.id !== "analytics") {
                          next.delete("subtab");
                        }
                        return next;
                      },
                      { replace: true }
                    );
                  }}
                  className={`flex items-center gap-2 px-3.5 py-2.5 rounded-2xl text-xs font-extrabold whitespace-nowrap transition-all cursor-pointer shrink-0 min-h-[44px] ${
                    isActive
                      ? "bg-purple-600 text-white shadow-sm shadow-purple-600/25"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                  }`}
                >
                  <Icon className="w-4 h-4 stroke-[2.5]" />
                  <span>{tab.label}</span>
                  {tab.badge && (
                    <span
                      className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded-full ${
                        isActive
                          ? "bg-white/25 text-white"
                          : "bg-purple-100 text-purple-700 animate-pulse"
                      }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </motion.button>
              );
            })}
          </div>

          {/* Tab Content Display */}
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
            >
              {activeTab === "dashboard" && (
                <WorkoutDashboardTab
                  dashboardData={dashboardData}
                  isLoading={isLoadingDashboard}
                  onStartTodayWorkout={handleStartTodayWorkout}
                  onStartWithSquadPlan={handleStartWithSquadPlan}
                  onResumeActiveWorkout={() => setIsLiveTrackerOpen(true)}
                  onMarkRestDay={() => markAttendanceMutation.mutate("rest")}
                  onNavigateTab={(tabId, subtabId) => {
                    setActiveTab(tabId);
                    setSearchParams(
                      (prev) => {
                        const next = new URLSearchParams(prev);
                        next.set("tab", tabId);
                        if (subtabId) {
                          next.set("subtab", subtabId);
                        } else {
                          next.delete("subtab");
                        }
                        return next;
                      },
                      { replace: true }
                    );
                  }}
                />
              )}

              {activeTab === "plans" && <WorkoutPlansTab />}

              {activeTab === "exercises" && (
                <ExerciseLibraryTab
                  onStartWorkoutWithExercise={(ex) => handleStartWithExercise(ex)}
                />
              )}

              {activeTab === "history" && <WorkoutHistoryTab />}

              {activeTab === "analytics" && (
                <WorkoutAnalyticsTab initialSubTab={urlSubTab || "overview"} />
              )}

              {activeTab === "records" && <PersonalRecordsTab />}
            </motion.div>
          </AnimatePresence>
        </>
      )}

      {/* Workout Completion Summary Modal with Celebration and Squad Sharing */}
      <WorkoutSummaryModal
        open={isSummaryOpen}
        onClose={() => setIsSummaryOpen(false)}
        summaryData={summaryData}
        onShareToFeed={(caption, onSuccess) => {
          shareToFeedMutation.mutate(
            { caption },
            {
              onSuccess: () => {
                onSuccess?.();
              },
            }
          );
        }}
        isSharing={shareToFeedMutation.isPending}
      />

      {/* Automatically Reuse Previous Exercises Modal */}
      <ReusePreviousExercisesModal
        open={reuseModalOpen}
        onOpenChange={setReuseModalOpen}
        workoutName={
          reuseTargetScheduledDay?.dayName ||
          previousDaySession?.workoutName ||
          "Workout"
        }
        previousSession={previousDaySession}
        isLoading={isLoadingPrevious}
        onConfirmReuse={handleConfirmReuse}
        onStartFresh={handleStartFresh}
      />
    </motion.div>
  );
};

export default WorkoutsPage;
