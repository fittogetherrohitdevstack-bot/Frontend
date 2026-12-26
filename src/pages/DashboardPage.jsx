import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { dietApi, progressApi, workoutApi, groupApi, weightApi, measurementApi, authApi, sleepApi, skinApi, hairApi, wardrobeApi } from "../api/endpoints";
import { useGroup } from "../context/GroupContext";
import { useAuth } from "../context/AuthContext";
import { AiMealQuickLogModal } from "../components/dashboard/AiMealQuickLogModal";
import { GlassCard } from "../components/ui/GlassCard";
import { Button } from "../components/ui/Button";
import { Skeleton } from "../components/ui/Skeleton";
import { Avatar } from "../components/ui/Avatar";
import { Chip } from "../components/ui/Chip";
import { AnimatedNumber } from "../motion/AnimatedNumber";
import { FadeUp } from "../motion";
import { DueTodayStrip } from "../components/reminders/DueTodayStrip";
import { FitnessActivityHeatmap } from "../components/workouts/FitnessActivityHeatmap";
import { haptics } from "../motion/Haptics";
import { motion, AnimatePresence } from "motion/react";
import { toast } from "sonner";
import confetti from "canvas-confetti";
import {
  UtensilsCrossed,
  Droplets,
  Dumbbell,
  CheckCircle2,
  Users,
  Flame,
  ArrowRight,
  Plus,
  Zap,
  Scale,
  Ruler,
  Snowflake,
  Moon,
  ChevronDown,
  Sparkles,
  Calendar,
  Activity,
  Shirt,
} from "lucide-react";

export const DashboardPage = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, profile } = useAuth();
  const { activeGroup } = useGroup();
  const hideWeight = Boolean(profile?.hideWeightNumbers);
  const ringsCelebrated = useRef(false);
  const [showAdvancedAnalytics, setShowAdvancedAnalytics] = useState(false);
  const [isAiMealModalOpen, setIsAiMealModalOpen] = useState(false);

  // 1. Fetch individual dashboard summary
  const { data: summary, isLoading: isSummaryLoading } = useQuery({
    queryKey: ["my-dashboard-summary"],
    queryFn: async () => {
      const res = await dietApi.getMyDashboard();
      return res.data?.data;
    },
    refetchInterval: 20000,
  });

  // 2. Fetch group dashboard pulse
  const { data: groupPulse } = useQuery({
    queryKey: ["group-dashboard", activeGroup?._id],
    queryFn: async () => {
      if (!activeGroup?._id) return null;
      const res = await groupApi.getDashboard(activeGroup._id);
      return res.data?.data;
    },
    enabled: !!activeGroup?._id,
  });

  // 3. Fetch weight trend summary
  const { data: weightSummary } = useQuery({
    queryKey: ["weight-summary", "7d"],
    queryFn: async () => {
      const res = await weightApi.getWeightSummary("7d");
      return res.data?.data;
    },
  });

  // 4. Fetch measurements summary
  const { data: measurementSummary } = useQuery({
    queryKey: ["measurements-summary", "12w"],
    queryFn: async () => {
      const res = await measurementApi.getSummary("12w");
      return res.data?.data;
    },
  });

  // 5. Fetch sleep & recovery summary
  const { data: sleepData } = useQuery({
    queryKey: ["sleep-dashboard"],
    queryFn: async () => {
      const res = await sleepApi.getDashboard();
      return res.data?.data;
    },
    staleTime: 60000,
  });

  // 6. Fetch daily skin care & hair care routine summaries
  const { data: skinDayData } = useQuery({
    queryKey: ["skin-day-dashboard"],
    queryFn: async () => {
      const res = await skinApi.getDay();
      return res.data?.data;
    },
    staleTime: 60000,
  });

  const { data: hairDayData } = useQuery({
    queryKey: ["hair-day-dashboard"],
    queryFn: async () => {
      const res = await hairApi.getDay();
      return res.data?.data;
    },
    staleTime: 60000,
  });

  const { data: wardrobeDashData } = useQuery({
    queryKey: ["wardrobe-dashboard"],
    queryFn: async () => {
      const res = await wardrobeApi.getDashboard();
      return res.data?.data;
    },
    staleTime: 60000,
  });

  const invalidateSquadQueries = () => {
    queryClient.invalidateQueries({ queryKey: ["group-dashboard"] });
    queryClient.invalidateQueries({ queryKey: ["group-leaderboard"] });
    queryClient.invalidateQueries({ queryKey: ["group-challenges"] });
  };

  // Quick add water mutation
  const waterMutation = useMutation({
    mutationFn: (amountMl) => progressApi.addWater({ amountMl }),
    onSuccess: (res, amount) => {
      haptics.goal();
      toast.success(`Hydrated! +${amount} ml logged 💧`);
      queryClient.invalidateQueries({ queryKey: ["my-dashboard-summary"] });
      queryClient.invalidateQueries({ queryKey: ["today-water"] });
      queryClient.invalidateQueries({ queryKey: ["water-history"] });
      invalidateSquadQueries();

      const currentWater = summary?.water?.consumedMl || 0;
      const targetWater = summary?.water?.targetMl || 3000;
      if (currentWater + amount >= targetWater) {
        confetti({
          particleCount: 70,
          spread: 60,
          colors: ["#06B6D4", "#0284C7", "#10B981", "#84CC16"],
          origin: { y: 0.7 },
        });
      }
    },
  });

  // Quick mark workout attendance
  const workoutMutation = useMutation({
    mutationFn: (status) => workoutApi.markAttendance({ status }),
    onSuccess: (res, status) => {
      haptics.goal();
      toast.success(status === "completed" ? "Workout crushed! +30 points ⚡" : "Rest day logged");
      queryClient.invalidateQueries({ queryKey: ["my-dashboard-summary"] });
      queryClient.invalidateQueries({ queryKey: ["workout-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["workout-analytics"] });
      invalidateSquadQueries();
    },
  });

  // Streak freeze
  const freezeMutation = useMutation({
    mutationFn: () => authApi.activateStreakFreeze(),
    onSuccess: (res) => {
      haptics.goal();
      toast.success(res.data?.message || "Streak freeze activated! ❄️");
      queryClient.invalidateQueries({ queryKey: ["my-dashboard-summary"] });
      queryClient.invalidateQueries({ queryKey: ["workout-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["workout-analytics"] });
      invalidateSquadQueries();
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || "Streak freeze already used this week");
    },
  });

  // Extract nutrition stats
  const nutrition = summary?.nutrition || {};
  const targets = nutrition.targets || { calories: 2200, protein: 140, carbs: 250, fats: 60 };
  const actual = nutrition.actual || { calories: 0, protein: 0, carbs: 0, fats: 0 };
  const water = summary?.water || { consumedMl: 0, targetMl: 3000, percent: 0 };
  const workout = summary?.workout;
  const streak = summary?.streak || 0;

  const calPercent = Math.min(100, Math.round((actual.calories / (targets.calories || 2000)) * 100));
  const proteinPercent = Math.min(100, Math.round((actual.protein / (targets.protein || 140)) * 100));
  const waterPercent = Math.min(100, Math.round((water.consumedMl / (water.targetMl || 3000)) * 100));

  const allGoalsMet =
    actual.calories >= targets.calories &&
    actual.protein >= targets.protein &&
    water.consumedMl >= water.targetMl &&
    workout?.status === "completed";

  useEffect(() => {
    if (allGoalsMet && !ringsCelebrated.current) {
      ringsCelebrated.current = true;
      haptics.goal();
      confetti({
        particleCount: 120,
        spread: 90,
        colors: ["#84CC16", "#7C3AED", "#06B6D4", "#EA580C", "#FFD700"],
        origin: { y: 0.5 },
      });
    }
  }, [allGoalsMet]);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  };

  const userName = user?.name ? user.name.split(" ")[0] : "Athlete";

  if (isSummaryLoading && !summary) {
    return (
      <div className="space-y-4 max-w-4xl mx-auto p-2">
        <Skeleton className="h-20 w-full rounded-3xl" />
        <Skeleton className="h-44 w-full rounded-3xl" />
        <Skeleton className="h-36 w-full rounded-3xl" />
        <Skeleton className="h-28 w-full rounded-3xl" />
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6 max-w-4xl mx-auto pb-10 sm:pb-14">
      {/* 1. CLEAN GREETING & STREAK CONSISTENCY BAR */}
      <FadeUp>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-black uppercase tracking-wider text-lime-700 flex items-center gap-1.5 bg-lime-100/80 px-2.5 py-0.5 rounded-full border border-lime-200">
                <Zap className="w-3.5 h-3.5 fill-lime-600 text-lime-600" /> Today's Focus
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-1">
              {getGreeting()},{" "}
              <span className="bg-gradient-to-r from-lime-600 via-emerald-600 to-teal-600 bg-clip-text text-transparent">
                {userName}
              </span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 font-medium">
              What do you want to accomplish today?
            </p>
          </div>

          {/* Quick Streak & Freeze Pill */}
          <div className="flex items-center gap-2 bg-white/95 backdrop-blur-xl border border-slate-200/90 px-3.5 py-2 rounded-2xl shadow-xs self-start sm:self-auto">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-orange-100 border border-orange-200 flex items-center justify-center text-orange-600 shrink-0">
                <Flame className="w-4 h-4 fill-orange-500 text-orange-500 animate-pulse" />
              </div>
              <div>
                <div className="flex items-baseline gap-1">
                  <AnimatedNumber value={streak} className="text-base font-black text-slate-900" />
                  <span className="text-[11px] font-bold text-orange-600">{streak === 1 ? "day" : "days"}</span>
                </div>
                <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400 block -mt-0.5">
                  Streak
                </span>
              </div>
            </div>

            {activeGroup && (
              <Link
                to="/group"
                className="flex items-center gap-1.5 pl-2.5 border-l border-slate-200 hover:opacity-80 transition-opacity"
              >
                <Users className="w-3.5 h-3.5 text-lime-600" />
                <span className="text-xs font-black text-slate-800">
                  <AnimatedNumber value={groupPulse?.group?.currentStreak || 0} />d
                </span>
              </Link>
            )}

            <button
              type="button"
              disabled={!summary?.streakDetails?.freezeAvailable || freezeMutation.isPending}
              onClick={() => freezeMutation.mutate()}
              title="Protect a missed day with 1 weekly streak freeze"
              className={`ml-1 px-2.5 py-1 rounded-xl text-[10px] font-black inline-flex items-center gap-1 border transition-all cursor-pointer ${
                summary?.streakDetails?.freezeAvailable
                  ? "bg-cyan-50 border-cyan-200 text-cyan-800 hover:bg-cyan-100"
                  : "bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed"
              }`}
            >
              <Snowflake className="w-3 h-3" />
              {summary?.streakDetails?.freezeAvailable ? "Freeze" : "Used"}
            </button>
          </div>
        </div>
      </FadeUp>

      {/* 2. THE HERO WORKOUT CARD: "WHAT SHOULD I DO TODAY?" */}
      <FadeUp delay={0.06}>
        <div className="rounded-3xl p-5 sm:p-6 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white shadow-xl shadow-indigo-950/20 border border-slate-800 relative overflow-hidden">
          {/* Subtle glow orb */}
          <div className="absolute -top-12 -right-12 w-48 h-48 bg-purple-500/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-12 -left-12 w-48 h-48 bg-lime-500/15 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-wider bg-white/10 px-2.5 py-0.5 rounded-full text-purple-300 border border-white/10 flex items-center gap-1">
                  <Dumbbell className="w-3 h-3" /> Workout Action
                </span>
                {workout?.status === "completed" && (
                  <span className="text-[10px] font-black bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-full flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Crushed Today
                  </span>
                )}
                {workout?.status === "rest" && (
                  <span className="text-[10px] font-black bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-2 py-0.5 rounded-full">
                    Rest & Recovery
                  </span>
                )}
              </div>

              <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight truncate">
                {workout ? workout.workoutName : "Today's Training Routine"}
              </h2>

              <p className="text-xs sm:text-sm text-slate-300 font-medium">
                {workout?.status === "completed"
                  ? "Great job! Workout completed for today. Review sets or rest up for tomorrow."
                  : workout?.status === "rest"
                  ? "Planned recovery day. Focus on light walking, hydration, and restful sleep."
                  : workout
                  ? `${workout.durationMinutes || 45} min planned · Ready to begin your session.`
                  : "Start a workout now, browse routines, or mark a planned rest day."}
              </p>
            </div>

            {/* Workout CTA Actions */}
            <div className="flex flex-col sm:flex-row md:flex-col gap-2 shrink-0 md:w-56">
              {workout?.status !== "completed" ? (
                <>
                  <Link to="/workouts" className="w-full">
                    <button
                      type="button"
                      onClick={() => haptics.selection()}
                      className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-lime-400 via-lime-500 to-emerald-500 text-slate-950 font-black text-sm shadow-lg shadow-lime-500/30 hover:brightness-105 active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Dumbbell className="w-4 h-4 fill-slate-950" />
                      <span>Start Workout →</span>
                    </button>
                  </Link>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={workoutMutation.isPending}
                      onClick={() => workoutMutation.mutate("completed")}
                      className="flex-1 py-2 px-3 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold border border-white/10 transition-colors flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Quick Done</span>
                    </button>
                    <button
                      type="button"
                      disabled={workoutMutation.isPending}
                      onClick={() => workoutMutation.mutate("rest")}
                      className="flex-1 py-2 px-3 rounded-xl bg-white/10 hover:bg-white/15 text-slate-300 text-xs font-bold border border-white/10 transition-colors cursor-pointer"
                    >
                      Rest Day
                    </button>
                  </div>
                </>
              ) : (
                <Link to="/workouts" className="w-full">
                  <button
                    type="button"
                    onClick={() => haptics.selection()}
                    className="w-full py-3 px-4 rounded-2xl bg-white/15 hover:bg-white/20 text-white font-black text-xs border border-white/20 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <span>View Workout Details</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </Link>
              )}
            </div>
          </div>
        </div>
      </FadeUp>

      {/* 3. ESSENTIAL DAILY PROGRESS (CALORIES, PROTEIN, WATER) */}
      <FadeUp delay={0.1}>
        <GlassCard glow="none" className="p-3.5 sm:p-5 bg-white/95 border-slate-200 shadow-2xs">
          {/* Header Row: Responsive with no text breaking */}
          <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 mb-3">
            <div className="min-w-0">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block whitespace-nowrap">
                Daily Essentials
              </span>
              <h3 className="text-sm sm:text-lg font-black text-slate-900 tracking-tight whitespace-nowrap">
                Fuel &amp; Hydration
              </h3>
            </div>

            <div className="flex items-center gap-1.5 shrink-0 ml-auto">
              {/* AI Meal Quick-Log Action */}
              <button
                type="button"
                onClick={() => {
                  haptics.selection();
                  setIsAiMealModalOpen(true);
                }}
                title="AI Meal Quick-Log"
                className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-black text-purple-700 bg-purple-50 hover:bg-purple-100 active:scale-95 px-2.5 py-1 sm:py-1.5 rounded-xl border border-purple-200 transition-all shadow-2xs cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-3 h-3 text-purple-600 animate-pulse" />
                <span>AI Log</span>
              </button>

              {/* Daily Tracker Link */}
              <Link
                to="/tracker"
                onClick={() => haptics.tick()}
                title="Open Daily Nutrition Tracker"
                className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-black text-lime-800 bg-lime-100 hover:bg-lime-200 active:scale-95 px-2.5 py-1 sm:py-1.5 rounded-xl border border-lime-300 transition-all shadow-2xs whitespace-nowrap"
              >
                <span><span className="hidden sm:inline">Daily </span>Tracker</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          </div>

          {/* 3 Progress Bars: Calories, Protein, Water */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2 sm:gap-3">
            {/* Calories Card */}
            <div className="p-3 sm:p-3.5 rounded-2xl bg-slate-50/80 border border-slate-200/80 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-700 flex items-center gap-1.5 shrink-0">
                  <span className="w-2 h-2 rounded-full bg-lime-500 shrink-0" />
                  <span>Calories</span>
                </span>
                <span className="font-black text-slate-900 tabular-nums whitespace-nowrap">
                  <AnimatedNumber value={actual.calories} /> / {targets.calories} kcal
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-200/70 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${calPercent}%` }}
                  transition={{ duration: 0.8 }}
                  className="h-full bg-gradient-to-r from-lime-500 to-emerald-500 rounded-full"
                />
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-500 font-medium whitespace-nowrap">
                  {Math.max(0, targets.calories - actual.calories)} kcal left
                </span>
                <Link
                  to="/tracker"
                  onClick={() => haptics.tick()}
                  className="font-bold text-lime-700 hover:text-lime-800 flex items-center gap-0.5 whitespace-nowrap"
                >
                  <span>Log Food</span>
                  <ArrowRight className="w-2.5 h-2.5" />
                </Link>
              </div>
            </div>

            {/* Protein Card */}
            <div className="p-3 sm:p-3.5 rounded-2xl bg-slate-50/80 border border-slate-200/80 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-700 flex items-center gap-1.5 shrink-0">
                  <span className="w-2 h-2 rounded-full bg-purple-500 shrink-0" />
                  <span>Protein</span>
                </span>
                <span className="font-black text-slate-900 tabular-nums whitespace-nowrap">
                  <AnimatedNumber value={actual.protein} /> / {targets.protein}g
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-200/70 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${proteinPercent}%` }}
                  transition={{ duration: 0.8 }}
                  className="h-full bg-gradient-to-r from-purple-500 to-indigo-500 rounded-full"
                />
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-500 font-medium whitespace-nowrap">
                  {Math.max(0, targets.protein - actual.protein)}g left
                </span>
                <Link
                  to="/tracker"
                  onClick={() => haptics.tick()}
                  className="font-bold text-purple-700 hover:text-purple-800 flex items-center gap-0.5 whitespace-nowrap"
                >
                  <span>Details</span>
                  <ArrowRight className="w-2.5 h-2.5" />
                </Link>
              </div>
            </div>

            {/* Hydration Card with Direct Link to /water */}
            <div className="p-3 sm:p-3.5 rounded-2xl bg-slate-50/80 border border-slate-200/80 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <Link
                  to="/water"
                  onClick={() => haptics.tick()}
                  title="Open Dedicated Water Tracking Page"
                  className="font-bold text-slate-700 hover:text-cyan-700 flex items-center gap-1.5 transition-colors group cursor-pointer shrink-0"
                >
                  <span className="w-2 h-2 rounded-full bg-cyan-500 shrink-0" />
                  <span>Water</span>
                  <ArrowRight className="w-2.5 h-2.5 text-slate-400 group-hover:text-cyan-600 transition-transform group-hover:translate-x-0.5" />
                </Link>
                <span className="font-black text-slate-900 tabular-nums whitespace-nowrap">
                  <AnimatedNumber value={water.consumedMl} /> / {water.targetMl} ml
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-200/70 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${waterPercent}%` }}
                  transition={{ duration: 0.8 }}
                  className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full"
                />
              </div>
              <div className="flex items-center justify-between gap-1 text-[11px]">
                <Link
                  to="/water"
                  onClick={() => haptics.tick()}
                  className="text-slate-500 hover:text-cyan-700 font-medium truncate min-w-0 whitespace-nowrap"
                >
                  {Math.max(0, water.targetMl - water.consumedMl)} ml left
                </Link>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={waterMutation.isPending}
                    onClick={() => waterMutation.mutate(250)}
                    className="text-[10px] font-black text-cyan-800 bg-cyan-100 hover:bg-cyan-200 px-2 py-0.5 rounded-lg border border-cyan-300 transition-colors cursor-pointer active:scale-95 whitespace-nowrap"
                  >
                    +250ml
                  </button>
                  <button
                    type="button"
                    disabled={waterMutation.isPending}
                    onClick={() => waterMutation.mutate(500)}
                    className="text-[10px] font-black text-cyan-800 bg-cyan-100 hover:bg-cyan-200 px-2 py-0.5 rounded-lg border border-cyan-300 transition-colors cursor-pointer active:scale-95 whitespace-nowrap"
                  >
                    +500ml
                  </button>
                </div>
              </div>
            </div>
          </div>
        </GlassCard>
      </FadeUp>

      {/* 4. SLEEP RECOVERY & READINESS STRIP */}
      <FadeUp delay={0.14}>
        <div className="p-4 rounded-3xl bg-gradient-to-r from-indigo-50/80 via-white to-purple-50/80 border border-indigo-100 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-indigo-100 text-indigo-700 border border-indigo-200 flex items-center justify-center shrink-0">
              <Moon className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-wider text-indigo-600">
                  Recovery &amp; Sleep
                </span>
                {sleepData?.readiness?.readinessScore !== undefined && (
                  <span className="text-[10px] font-black text-indigo-800 bg-indigo-100 px-2 py-0.5 rounded-full border border-indigo-200">
                    ⚡ {sleepData.readiness.readinessScore}% Readiness
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm font-bold text-slate-900 mt-0.5">
                {sleepData?.lastNight?.durationMinutes
                  ? `Last Night: ${Math.floor(sleepData.lastNight.durationMinutes / 60)}h ${sleepData.lastNight.durationMinutes % 60}m · Morning Feeling: ${sleepData.lastNight.morningFeeling || "Good"}`
                  : "No sleep logged yet for last night."}
              </p>
            </div>
          </div>

          <Link
            to="/sleep"
            onClick={() => haptics.tick()}
            className="text-xs font-black text-indigo-700 bg-white hover:bg-indigo-50 border border-indigo-200 px-3.5 py-2 rounded-xl transition-colors shrink-0 text-center cursor-pointer shadow-xs"
          >
            {sleepData?.lastNight ? "View Sleep Hub →" : "Log Sleep →"}
          </Link>
        </div>
      </FadeUp>

      {/* 4B. DAILY SKIN & HAIR CARE CARDS */}
      <FadeUp delay={0.16}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Skin Care Card */}
          <div className="p-4 rounded-3xl bg-gradient-to-r from-pink-50/80 via-white to-purple-50/80 border border-pink-100 shadow-xs flex flex-col justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-pink-100 text-pink-700 border border-pink-200 flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5 stroke-[2.5]" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] font-black uppercase tracking-wider text-pink-600">
                    Daily Skin Care
                  </span>
                  {(skinDayData?.summary?.totalScheduled || 0) > 0 && (
                    <span className="text-[10px] font-black text-purple-800 bg-purple-100 px-2 py-0.5 rounded-full border border-purple-200">
                      {skinDayData.summary.overallPercent}%
                    </span>
                  )}
                </div>
                <p className="text-xs font-bold text-slate-900 mt-0.5 truncate">
                  {(skinDayData?.summary?.totalScheduled || 0) > 0
                    ? `${skinDayData.summary.totalCompleted}/${skinDayData.summary.totalScheduled} steps · AM ${skinDayData.summary.amPercent}% · PM ${skinDayData.summary.pmPercent}%`
                    : "AI-personalized AM & PM skin routine"}
                </p>
              </div>
            </div>

            <Link
              to="/skin"
              onClick={() => haptics.tick()}
              className="text-xs font-black text-purple-700 bg-white hover:bg-purple-50 border border-purple-200 px-3.5 py-2 rounded-xl transition-colors text-center cursor-pointer shadow-xs"
            >
              {(skinDayData?.summary?.totalScheduled || 0) > 0 ? "Open Skin Tracker →" : "Setup Skin Care →"}
            </Link>
          </div>

          {/* Hair Care Card */}
          <div className="p-4 rounded-3xl bg-gradient-to-r from-teal-50/80 via-white to-emerald-50/80 border border-teal-100 shadow-xs flex flex-col justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-teal-100 text-teal-700 border border-teal-200 flex items-center justify-center shrink-0">
                <Droplets className="w-5 h-5 stroke-[2.5]" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] font-black uppercase tracking-wider text-teal-700">
                    Daily Hair Care
                  </span>
                  {(hairDayData?.summary?.totalScheduled || 0) > 0 && (
                    <span className="text-[10px] font-black text-teal-900 bg-teal-100 px-2 py-0.5 rounded-full border border-teal-200">
                      {hairDayData.summary.overallPercent}%
                    </span>
                  )}
                </div>
                <p className="text-xs font-bold text-slate-900 mt-0.5 truncate">
                  {(hairDayData?.summary?.totalScheduled || 0) > 0
                    ? `${hairDayData.summary.totalCompleted}/${hairDayData.summary.totalScheduled} steps done today`
                    : "AI scalp, wash day & night hair care"}
                </p>
              </div>
            </div>

            <Link
              to="/hair"
              onClick={() => haptics.tick()}
              className="text-xs font-black text-teal-800 bg-white hover:bg-teal-50 border border-teal-200 px-3.5 py-2 rounded-xl transition-colors text-center cursor-pointer shadow-xs"
            >
              {(hairDayData?.summary?.totalScheduled || 0) > 0 ? "Open Hair Tracker →" : "Setup Hair Care →"}
            </Link>
          </div>
        </div>

        {/* 4C. Wardrobe & Laundry Card */}
        <div className="mt-3 p-4 rounded-3xl bg-white/95 border border-slate-200/90 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-slate-900 text-lime-400 flex items-center justify-center shrink-0">
              <Shirt className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                  Wardrobe &amp; Laundry
                </span>
                {(wardrobeDashData?.summary?.dirty || 0) > 0 && (
                  <span className="text-[10px] font-black text-amber-800 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                    {wardrobeDashData.summary.dirty} dirty
                  </span>
                )}
              </div>
              <p className="text-xs font-bold text-slate-900 mt-0.5 truncate">
                {(wardrobeDashData?.summary?.total || 0) > 0
                  ? `${wardrobeDashData.summary.clean} clean · ${wardrobeDashData.summary.dirty + wardrobeDashData.summary.washing + wardrobeDashData.summary.drying} in laundry · ${wardrobeDashData.summary.total} items`
                  : "Track closet, daily wears, laundry & clean outfits"}
              </p>
            </div>
          </div>

          <Link
            to="/wardrobe"
            onClick={() => haptics.tick()}
            className="text-xs font-black text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-200 px-3.5 py-2 rounded-xl transition-colors text-center cursor-pointer shadow-xs shrink-0"
          >
            {(wardrobeDashData?.summary?.total || 0) > 0 ? "Open Wardrobe →" : "Setup Wardrobe →"}
          </Link>
        </div>
      </FadeUp>

      {/* 5. SMART CHECK-INS DUE TODAY */}
      <FadeUp delay={0.18}>
        <DueTodayStrip />
      </FadeUp>

      {/* 6. PROGRESSIVE DISCLOSURE: DEEP ANALYTICS & BODY PROGRESS (LEVEL 3) */}
      <FadeUp delay={0.22}>
        <div className="border border-slate-200/90 rounded-3xl bg-white/95 p-3.5 sm:p-5 shadow-xs">
          <button
            type="button"
            onClick={() => {
              haptics.tick();
              setShowAdvancedAnalytics(!showAdvancedAnalytics);
            }}
            className="w-full flex items-center justify-between text-left cursor-pointer"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
                <Activity className="w-4 h-4 stroke-[2.5]" />
              </div>
              <div className="min-w-0">
                <h4 className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">
                  Body Trends &amp; Advanced Analytics
                </h4>
                <p className="text-[10px] sm:text-[11px] text-slate-500 font-medium truncate">
                  Weight trends, measurements &amp; 365-day consistency
                </p>
              </div>
            </div>
            <motion.div
              animate={{ rotate: showAdvancedAnalytics ? 180 : 0 }}
              transition={{ duration: 0.2 }}
              className="shrink-0 ml-2"
            >
              <ChevronDown className="w-5 h-5 text-slate-400" />
            </motion.div>
          </button>

          {/* Quick Body Metric Pills (Always visible for fast glance) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3 pt-3 border-t border-slate-100">
            <Link
              to="/weight"
              onClick={() => haptics.tick()}
              className="p-2.5 rounded-2xl bg-slate-50/80 hover:bg-lime-50/80 border border-slate-200/70 hover:border-lime-200 transition-colors text-left"
            >
              <div className="flex items-center gap-1 text-[10px] font-bold text-slate-500 uppercase">
                <Scale className="w-3 h-3 text-lime-600" /> Weight
              </div>
              <span className="text-sm font-black text-slate-900 block mt-0.5">
                {hideWeight
                  ? "•••"
                  : weightSummary?.stats?.current
                  ? `${weightSummary.stats.current} kg`
                  : "--"}
              </span>
            </Link>

            <Link
              to="/measurements"
              onClick={() => haptics.tick()}
              className="p-2.5 rounded-2xl bg-slate-50/80 hover:bg-purple-50/80 border border-slate-200/70 hover:border-purple-200 transition-colors text-left"
            >
              <div className="flex items-center gap-1 text-[10px] font-bold text-slate-500 uppercase">
                <Ruler className="w-3 h-3 text-purple-600" /> Waist
              </div>
              <span className="text-sm font-black text-slate-900 block mt-0.5">
                {measurementSummary?.summaryByPart?.waist?.current
                  ? `${measurementSummary.summaryByPart.waist.current} cm`
                  : "--"}
              </span>
            </Link>

            <Link
              to="/photos"
              onClick={() => haptics.tick()}
              className="p-2.5 rounded-2xl bg-slate-50/80 hover:bg-cyan-50/80 border border-slate-200/70 hover:border-cyan-200 transition-colors text-left"
            >
              <div className="flex items-center gap-1 text-[10px] font-bold text-slate-500 uppercase">
                <Sparkles className="w-3 h-3 text-cyan-600" /> Photos
              </div>
              <span className="text-xs font-black text-slate-700 block mt-0.5">
                Compare →
              </span>
            </Link>

            <Link
              to="/profile?tab=progress"
              onClick={() => haptics.tick()}
              className="p-2.5 rounded-2xl bg-slate-50/80 hover:bg-indigo-50/80 border border-slate-200/70 hover:border-indigo-200 transition-colors text-left"
            >
              <div className="flex items-center gap-1 text-[10px] font-bold text-slate-500 uppercase">
                <Calendar className="w-3 h-3 text-indigo-600" /> Records
              </div>
              <span className="text-xs font-black text-slate-700 block mt-0.5">
                Profile →
              </span>
            </Link>
          </div>

          {/* Expanded Heatmap & Deep Analytics */}
          <AnimatePresence>
            {showAdvancedAnalytics && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3 }}
                className="overflow-hidden mt-4 pt-4 border-t border-slate-100"
              >
                <FitnessActivityHeatmap embedded={true} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </FadeUp>

      {/* 7. SQUAD PULSE PREVIEW */}
      {groupPulse ? (
        <FadeUp delay={0.26}>
          <div className="p-4 sm:p-5 rounded-3xl bg-white/95 border border-slate-200/90 shadow-xs">
            <div className="flex items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-lime-100 text-lime-700 flex items-center justify-center shrink-0">
                  <Users className="w-4 h-4 stroke-[2.5]" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">
                    {groupPulse.group?.name || "Squad Activity"}
                  </h4>
                  <span className="text-[10px] text-slate-500 font-medium">
                    {groupPulse.activeMembersCount} teammates active today
                  </span>
                </div>
              </div>

              <Link
                to="/group"
                onClick={() => haptics.tick()}
                className="text-xs font-black text-lime-700 hover:text-lime-800 inline-flex items-center gap-1"
              >
                <span>Squad Hub</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            {/* Teammates Avatar Avatars Strip */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
              {(groupPulse.members || []).map((m) => (
                <div
                  key={m.userId}
                  className="flex items-center gap-2 p-2 rounded-2xl bg-slate-50 border border-slate-200/80 shrink-0 min-w-[130px]"
                >
                  <Avatar src={m.profileImage} name={m.name} size="sm" ringColor="lime" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-slate-900 truncate">{m.name}</p>
                    <span className="text-[9px] text-slate-500 font-medium block">
                      {m.today.workoutCompleted ? "⚡ Crushed" : `${m.today.mealCompletionRate}% Meals`}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </FadeUp>
      ) : null}

      {/* AI Meal Quick-Log Modal */}
      <AiMealQuickLogModal
        isOpen={isAiMealModalOpen}
        onClose={() => setIsAiMealModalOpen(false)}
      />
    </div>
  );
};

export default DashboardPage;
