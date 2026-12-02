import React, { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { workoutApi } from "../../api/endpoints";
import { GlassCard } from "../ui/GlassCard";
import { Button } from "../ui/Button";
import { Skeleton } from "../ui/Skeleton";
import { CompletedWorkoutDetailModal } from "./CompletedWorkoutDetailModal";
import { EditCompletedWorkoutModal } from "./EditCompletedWorkoutModal";
import { DeleteWorkoutConfirmDialog } from "./DeleteWorkoutConfirmDialog";
import { CopySquadPlanModal } from "./CopySquadPlanModal";
import {
  Dumbbell,
  Play,
  CheckCircle2,
  Calendar,
  Flame,
  Clock,
  TrendingUp,
  RotateCcw,
  Sparkles,
  Zap,
  ChevronRight,
  Plus,
  Trophy,
  Eye,
  Users,
} from "lucide-react";
import { motion } from "motion/react";
import { haptics } from "../../motion/Haptics";
import { toast } from "sonner";

const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
};

export const WorkoutDashboardTab = ({
  dashboardData,
  isLoading,
  onStartTodayWorkout,
  onStartWithSquadPlan,
  onResumeActiveWorkout,
  onMarkRestDay,
  onNavigateTab,
}) => {
  const queryClient = useQueryClient();

  const [isSquadPlanOpen, setIsSquadPlanOpen] = useState(false);

  // History modal states for dashboard recent workouts
  const [detailSession, setDetailSession] = useState(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  const [editingSession, setEditingSession] = useState(null);
  const [isEditOpen, setIsEditOpen] = useState(false);

  const [deletingSession, setDeletingSession] = useState(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  // Update session mutation
  const updateSessionMutation = useMutation({
    mutationFn: ({ id, payload }) => workoutApi.updateCompletedSession(id, payload),
    onSuccess: (res) => {
      haptics.goal();
      toast.success("Workout session updated successfully!");
      setIsEditOpen(false);
      setEditingSession(null);
      if (detailSession?._id === res.data?.data?.session?._id) {
        setDetailSession(res.data.data.session);
      }
      queryClient.invalidateQueries({ queryKey: ["workout-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["workout-history"] });
      queryClient.invalidateQueries({ queryKey: ["workout-analytics"] });
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || "Failed to update workout");
    },
  });

  // Delete session mutation
  const deleteSessionMutation = useMutation({
    mutationFn: (id) => workoutApi.deleteCompletedSession(id),
    onSuccess: () => {
      haptics.tick();
      toast.success("Workout session deleted successfully");
      setIsDeleteOpen(false);
      setDeletingSession(null);
      setIsDetailOpen(false);
      setDetailSession(null);
      queryClient.invalidateQueries({ queryKey: ["workout-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["workout-history"] });
      queryClient.invalidateQueries({ queryKey: ["workout-analytics"] });
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || "Failed to delete workout");
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-44 w-full rounded-3xl" />
        <Skeleton className="h-32 w-full rounded-3xl" />
        <Skeleton className="h-64 w-full rounded-3xl" />
      </div>
    );
  }

  const {
    hasActiveSession,
    activeSession,
    todaySession,
    activePlan,
    scheduledDay,
    previousDayWorkout,
    weeklyCalendar = [],
    weeklyStats = {},
    streak = {},
    lastCompletedSession,
    recentWorkouts = [],
  } = dashboardData || {};

  const isTodayCompleted = todaySession?.status === "completed";
  const isTodayRest = todaySession?.status === "rest" || scheduledDay?.isRestDay;

  return (
    <div className="space-y-6">
      {/* 1. Unfinished / In-Progress Session Resume Banner */}
      {hasActiveSession && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 sm:p-5 rounded-3xl bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-700 text-white shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center shrink-0 animate-pulse">
              <Dumbbell className="w-6 h-6 stroke-[2.5]" />
            </div>
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-purple-200 block">
                Session In Progress
              </span>
              <h3 className="text-base sm:text-lg font-black tracking-tight">
                {activeSession.workoutName || "Live Workout"}
              </h3>
              <p className="text-xs text-purple-100">
                You have an active session! Pick up right where you left off.
              </p>
            </div>
          </div>

          <Button
            size="md"
            onClick={() => {
              haptics.goal();
              onResumeActiveWorkout();
            }}
            className="bg-white text-purple-800 hover:bg-purple-50 font-black text-xs shadow-md min-h-[44px] shrink-0 justify-center"
          >
            <Play className="w-4 h-4 mr-1.5 fill-purple-800" /> Resume Workout
          </Button>
        </motion.div>
      )}

      {/* 2. Hero Today's Overview Card */}
      <GlassCard className="p-5 sm:p-7 bg-white/95 border-slate-200/90 shadow-sm relative overflow-hidden">
        {/* Soft radial glow */}
        <div className="absolute top-0 right-0 w-72 h-72 bg-purple-100/40 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-black uppercase tracking-wider text-purple-700 bg-purple-100 px-3 py-1 rounded-full border border-purple-200">
                {getGreeting()} 💪
              </span>

              {streak.current > 0 && (
                <span className="inline-flex items-center gap-1 text-xs font-black text-amber-700 bg-amber-100 px-2.5 py-0.5 rounded-full border border-amber-200">
                  <Flame className="w-3.5 h-3.5 text-amber-600 fill-amber-500" />
                  {streak.current} Day Streak
                </span>
              )}

              {isTodayCompleted ? (
                <span className="text-xs font-bold text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-full border border-emerald-300 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Workout Done (+30 pts)
                </span>
              ) : isTodayRest ? (
                <span className="text-xs font-bold text-slate-700 bg-slate-100 px-2.5 py-0.5 rounded-full border border-slate-200">
                  Rest & Recovery Day
                </span>
              ) : null}
            </div>

            <h1 className="text-xl sm:text-3xl font-black text-slate-900 tracking-tight">
              {scheduledDay?.dayName || todaySession?.workoutName || (activePlan ? "Scheduled Workout" : "Daily Workout")}
            </h1>

            {/* Target Muscles Chips */}
            {scheduledDay?.targetMuscles && scheduledDay.targetMuscles.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-xs text-slate-500 font-medium">Focus:</span>
                {scheduledDay.targetMuscles.map((muscle) => (
                  <span
                    key={muscle}
                    className="text-[11px] font-black uppercase px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-700 border border-slate-200"
                  >
                    {muscle}
                  </span>
                ))}
              </div>
            )}

            {/* Active Plan reference */}
            <p className="text-xs text-slate-500 font-medium">
              Plan:{" "}
              <strong className="text-slate-800">
                {activePlan ? activePlan.name : "No active plan selected"}
              </strong>
            </p>

            {/* Recurring day previous workout indicator */}
            {previousDayWorkout?.hasPrevious && !isTodayCompleted && (
              <div className="flex items-start sm:items-center gap-2 p-2.5 sm:px-3 sm:py-1.5 rounded-xl bg-purple-50/90 border border-purple-200/90 text-purple-900 text-[11px] sm:text-xs font-bold w-full sm:w-fit shadow-2xs">
                <Sparkles className="w-3.5 h-3.5 text-purple-600 fill-purple-600 shrink-0 mt-0.5 sm:mt-0" />
                <span className="leading-snug">
                  Previous <strong>{previousDayWorkout.workoutName}</strong> detected: {previousDayWorkout.exercisesCount} exercises ({previousDayWorkout.date})
                </span>
              </div>
            )}
          </div>

          {/* Today CTA Buttons */}
          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2">
            {!hasActiveSession && (
              <>
                <Button
                  size="lg"
                  variant="primary"
                  onClick={() => {
                    haptics.goal();
                    onStartTodayWorkout(scheduledDay);
                  }}
                  className="font-black text-sm min-h-[48px] shadow-lg shadow-purple-600/20 justify-center"
                >
                  <Play className="w-4 h-4 mr-2 fill-current" />
                  {isTodayCompleted ? "Start Another Workout" : "Start Workout"}
                </Button>

                {onStartWithSquadPlan && (
                  <Button
                    size="md"
                    variant="outline"
                    onClick={() => {
                      haptics.tick();
                      setIsSquadPlanOpen(true);
                    }}
                    className="text-xs font-black min-h-[44px] border-lime-300 bg-lime-50/70 text-lime-800 hover:bg-lime-100 justify-center"
                  >
                    <Users className="w-3.5 h-3.5 mr-1.5 text-lime-700" />
                    <span>Copy Squad Plan</span>
                  </Button>
                )}
              </>
            )}

            {!isTodayCompleted && !isTodayRest && (
              <Button
                size="md"
                variant="secondary"
                onClick={() => {
                  haptics.tick();
                  onMarkRestDay();
                }}
                className="text-xs font-bold min-h-[44px] justify-center"
              >
                Mark as Rest Day
              </Button>
            )}
          </div>
        </div>
      </GlassCard>

      {/* 3. Weekly 7-Day Activity Calendar Strip */}
      <GlassCard className="p-4 sm:p-5 bg-white/95 border-slate-200 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-purple-600" />
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-900">
              Weekly Activity Calendar
            </h3>
          </div>
          <span className="text-xs font-bold text-slate-500">
            {weeklyStats.completedWorkouts || 0} of {weeklyStats.weeklyGoal || 4} days hit (
            {weeklyStats.completionPercentage || 0}%)
          </span>
        </div>

        {/* 7 Day Pills */}
        <div className="grid grid-cols-7 gap-1 sm:gap-2">
          {weeklyCalendar.map((day) => {
            const isCompleted = day.status === "completed";
            const isRest = day.status === "rest";
            const isMissed = day.status === "missed";
            const isToday = day.isToday;

            return (
              <div
                key={day.date}
                className={`p-1.5 sm:p-2.5 rounded-xl sm:rounded-2xl text-center border transition-all ${
                  isToday
                    ? "ring-2 ring-purple-500 border-purple-300"
                    : "border-slate-200"
                } ${
                  isCompleted
                    ? "bg-emerald-50 text-emerald-900 border-emerald-300 shadow-2xs"
                    : isRest
                    ? "bg-slate-50 text-slate-500"
                    : isMissed
                    ? "bg-amber-50/60 text-amber-800 border-amber-200"
                    : "bg-white text-slate-700"
                }`}
              >
                <span className="text-[9px] sm:text-[10px] font-black uppercase block text-slate-400">
                  {day.dayLabel}
                </span>
                <span className="text-[11px] sm:text-xs font-extrabold block my-0.5 sm:my-1">
                  {day.date.split("-")[2]}
                </span>

                <div className="flex justify-center mt-0.5">
                  {isCompleted ? (
                    <span className="w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center">
                      <CheckCircle2 className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                    </span>
                  ) : isRest ? (
                    <span className="text-[9px] sm:text-[10px] font-bold text-slate-400">Rest</span>
                  ) : isMissed ? (
                    <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-amber-400" />
                  ) : (
                    <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-slate-200" />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </GlassCard>

      {/* 4. Weekly Statistics Tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <GlassCard className="p-4 bg-white/95 border-slate-200">
          <TrendingUp className="w-4 h-4 text-purple-600 mb-1" />
          <span className="text-[10px] font-black uppercase text-slate-400 block">Weekly Volume</span>
          <span className="text-lg font-black text-slate-900">
            {weeklyStats.totalVolumeKg || 0} kg
          </span>
        </GlassCard>

        <GlassCard className="p-4 bg-white/95 border-slate-200">
          <Clock className="w-4 h-4 text-lime-600 mb-1" />
          <span className="text-[10px] font-black uppercase text-slate-400 block">
            Workout Time
          </span>
          <span className="text-lg font-black text-slate-900">
            {weeklyStats.totalDurationMinutes || 0} mins
          </span>
        </GlassCard>

        <GlassCard className="p-4 bg-white/95 border-slate-200">
          <Flame className="w-4 h-4 text-amber-500 mb-1" />
          <span className="text-[10px] font-black uppercase text-slate-400 block">
            Est. Calories
          </span>
          <span className="text-lg font-black text-slate-900">
            ~{weeklyStats.estimatedCaloriesBurned || 0}
          </span>
        </GlassCard>

        <GlassCard className="p-4 bg-white/95 border-slate-200">
          <Trophy className="w-4 h-4 text-cyan-600 mb-1" />
          <span className="text-[10px] font-black uppercase text-slate-400 block">Goal Progress</span>
          <span className="text-lg font-black text-slate-900">
            {weeklyStats.completedWorkouts || 0} / {weeklyStats.weeklyGoal || 4}
          </span>
        </GlassCard>
      </div>

      {/* 4.5. Fitness Visualizers & Strength Analytics Spotlight */}
      <GlassCard className="p-4 sm:p-5 bg-gradient-to-br from-purple-500/5 via-indigo-500/5 to-white border border-purple-200/90 rounded-3xl shadow-sm space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
              <TrendingUp className="w-4 h-4 stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm sm:text-base font-extrabold text-slate-900 tracking-tight">
                  Strength & Progress Visualizers
                </h3>
                <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-purple-100 text-purple-700">
                  New
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Exercise curves, 14-muscle anatomy map & 52-week activity heatmap
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              haptics.tick();
              onNavigateTab("analytics", "overview");
            }}
            className="hidden sm:inline-flex items-center gap-1 text-xs font-bold text-purple-700 hover:text-purple-900 cursor-pointer"
          >
            <span>Open Hub</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* 3 Mobile-first Touch Tiles */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-3">
          {/* Tile 1: Strength Progress */}
          <button
            type="button"
            onClick={() => {
              haptics.selection();
              onNavigateTab("analytics", "strength");
            }}
            className="p-3.5 rounded-2xl bg-white border border-purple-200/80 hover:border-purple-300 shadow-2xs hover:shadow-xs text-left transition-all cursor-pointer flex items-center justify-between min-h-[52px] group"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <Dumbbell className="w-4 h-4 stroke-[2.5]" />
              </div>
              <div className="min-w-0">
                <h4 className="text-xs font-extrabold text-slate-900 leading-tight">Strength Curves</h4>
                <p className="text-[11px] text-slate-500 truncate">Max weight, 1RM & volume</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-purple-400 group-hover:text-purple-700 shrink-0" />
          </button>

          {/* Tile 2: Muscle Map */}
          <button
            type="button"
            onClick={() => {
              haptics.selection();
              onNavigateTab("analytics", "muscle_map");
            }}
            className="p-3.5 rounded-2xl bg-white border border-indigo-200/80 hover:border-indigo-300 shadow-2xs hover:shadow-xs text-left transition-all cursor-pointer flex items-center justify-between min-h-[52px] group"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <Sparkles className="w-4 h-4 stroke-[2.5]" />
              </div>
              <div className="min-w-0">
                <h4 className="text-xs font-extrabold text-slate-900 leading-tight">Muscle Heat Map</h4>
                <p className="text-[11px] text-slate-500 truncate">14 anatomical muscle zones</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-indigo-400 group-hover:text-indigo-700 shrink-0" />
          </button>

          {/* Tile 3: Activity Heatmap */}
          <button
            type="button"
            onClick={() => {
              haptics.selection();
              onNavigateTab("analytics", "heatmap");
            }}
            className="p-3.5 rounded-2xl bg-white border border-emerald-200/80 hover:border-emerald-300 shadow-2xs hover:shadow-xs text-left transition-all cursor-pointer flex items-center justify-between min-h-[52px] group"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <Calendar className="w-4 h-4 stroke-[2.5]" />
              </div>
              <div className="min-w-0">
                <h4 className="text-xs font-extrabold text-slate-900 leading-tight">Activity Heatmap</h4>
                <p className="text-[11px] text-slate-500 truncate">52-week streak & consistency</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-emerald-400 group-hover:text-emerald-700 shrink-0" />
          </button>
        </div>
      </GlassCard>

      {/* 5. Quick Access Shortcuts */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div
          onClick={() => {
            haptics.tick();
            onNavigateTab("plans");
          }}
          className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-purple-300 shadow-2xs hover:shadow-xs transition-all cursor-pointer flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center">
              <Calendar className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <h4 className="font-extrabold text-slate-900 text-sm">Workout Plans & Splits</h4>
              <p className="text-xs text-slate-500">7 built-in templates & custom plan builder</p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </div>

        <div
          onClick={() => {
            haptics.tick();
            onNavigateTab("exercises");
          }}
          className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-purple-300 shadow-2xs hover:shadow-xs transition-all cursor-pointer flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-lime-100 text-lime-800 flex items-center justify-center">
              <Dumbbell className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <h4 className="font-extrabold text-slate-900 text-sm">Exercise Library</h4>
              <p className="text-xs text-slate-500">50+ exercises with form cues & alternatives</p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </div>
      </div>

      {/* 6. Recent Workouts */}
      {recentWorkouts.length > 0 && (
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-extrabold text-slate-900 tracking-tight">
              Recent Workout Sessions
            </h3>
            <button
              type="button"
              onClick={() => onNavigateTab("history")}
              className="text-xs font-bold text-purple-700 hover:underline cursor-pointer"
            >
              View Full History →
            </button>
          </div>

          <div className="space-y-2">
            {recentWorkouts.map((w) => (
              <div
                key={w._id}
                onClick={() => {
                  haptics.tick();
                  setDetailSession(w);
                  setIsDetailOpen(true);
                }}
                className="p-3.5 rounded-2xl bg-white border border-slate-200 hover:border-purple-300 hover:shadow-xs transition-all flex items-center justify-between gap-3 shadow-2xs cursor-pointer group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                    <Dumbbell className="w-4 h-4 stroke-[2.5]" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-bold text-slate-900 text-sm truncate group-hover:text-purple-700 transition-colors">
                      {w.workoutName || "Workout"}
                    </h4>
                    <span className="text-[11px] text-slate-500">
                      {w.date} • {w.durationMinutes || 0} mins • {w.totalVolumeKg || 0} kg
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                    Completed
                  </span>
                  <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* View Detail Modal */}
      {detailSession && (
        <CompletedWorkoutDetailModal
          session={detailSession}
          open={isDetailOpen}
          onOpenChange={setIsDetailOpen}
          onEditWorkout={(sess) => {
            setIsDetailOpen(false);
            setEditingSession(sess);
            setIsEditOpen(true);
          }}
          onDeleteWorkout={(sess) => {
            setDeletingSession(sess);
            setIsDeleteOpen(true);
          }}
        />
      )}

      {/* Edit Completed Workout Modal */}
      {editingSession && (
        <EditCompletedWorkoutModal
          session={editingSession}
          open={isEditOpen}
          onOpenChange={setIsEditOpen}
          onSave={(id, payload) => updateSessionMutation.mutate({ id, payload })}
          isSaving={updateSessionMutation.isPending}
        />
      )}

      {/* Delete Confirmation Dialog */}
      {deletingSession && (
        <DeleteWorkoutConfirmDialog
          open={isDeleteOpen}
          onClose={() => setIsDeleteOpen(false)}
          onConfirm={() => deleteSessionMutation.mutate(deletingSession._id)}
          isDeleting={deleteSessionMutation.isPending}
          workoutName={deletingSession.workoutName}
          workoutDate={deletingSession.date}
        />
      )}

      {/* Copy Squad Mate's Today Plan Modal */}
      {onStartWithSquadPlan && (
        <CopySquadPlanModal
          open={isSquadPlanOpen}
          onOpenChange={setIsSquadPlanOpen}
          hasExistingExercises={false}
          onCopyPlan={({ teammate, workoutName, targetMuscles, exercises }) => {
            onStartWithSquadPlan({
              teammate,
              workoutName,
              targetMuscles,
              exercises,
            });
          }}
        />
      )}
    </div>
  );
};

export default WorkoutDashboardTab;
