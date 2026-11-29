import React, { useState, useMemo, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { weightApi, measurementApi, mealChartApi } from "../api/endpoints";
import { useAuth } from "../context/AuthContext";
import { getLocalDateString } from "../utils/date";
import { ThisWeekCard } from "../components/targets/ThisWeekCard";
import { DueTodayStrip } from "../components/reminders/DueTodayStrip";
import { WeeklyHistoryContent } from "../components/targets/WeeklyHistoryView";
import { CopyAllHistoryModal } from "../components/common/CopyAllHistoryModal";
import { GlassCard } from "../components/ui/GlassCard";
import { Button } from "../components/ui/Button";
import { Skeleton } from "../components/ui/Skeleton";
import {
  TrendingUp,
  Scale,
  Ruler,
  UtensilsCrossed,
  Eye,
  EyeOff,
  Flame,
  CheckCircle2,
  Calendar,
  Sparkles,
  ArrowRight,
  TrendingDown,
  Activity,
  Layers,
  Percent,
  Camera,
  Copy,
  Dumbbell,
  Moon,
} from "lucide-react";
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";
import { motion } from "motion/react";
import { haptics } from "../motion/Haptics";
import { cardHoverProps, buttonPressProps } from "../motion";

export const ProgressPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, profile } = useAuth();
  const [hideNumbers, setHideNumbers] = useState(Boolean(profile?.hideWeightNumbers));
  const [isCopyHistoryOpen, setIsCopyHistoryOpen] = useState(
    searchParams.get("copy") === "true" || searchParams.get("export") === "true"
  );

  useEffect(() => {
    if (searchParams.get("copy") === "true" || searchParams.get("export") === "true") {
      setIsCopyHistoryOpen(true);
    }
  }, [searchParams]);
  const isHidden = Boolean(hideNumbers || profile?.hideWeightNumbers);
  const todayLocalDate = getLocalDateString(new Date(), user?.timezone);

  // Queries for the three pillars: Weight, Measurements, Diet
  const { data: weightSummaryRes, isLoading: isWeightLoading } = useQuery({
    queryKey: ["weight-summary", "30d"],
    queryFn: async () => {
      const res = await weightApi.getWeightSummary("30d");
      return res.data?.data;
    },
  });

  const { data: measureSummaryRes, isLoading: isMeasureLoading } = useQuery({
    queryKey: ["measurements-summary", "12w"],
    queryFn: async () => {
      const res = await measurementApi.getSummary("12w");
      return res.data?.data;
    },
  });

  const { data: dietSummaryRes, isLoading: isDietLoading } = useQuery({
    queryKey: ["meal-summary", "30d"],
    queryFn: async () => {
      const res = await mealChartApi.getSummary("30d");
      return res.data?.data;
    },
  });

  const { data: todayDietRes } = useQuery({
    queryKey: ["meal-day-chart", todayLocalDate],
    queryFn: async () => {
      const res = await mealChartApi.getDayChart(todayLocalDate);
      return res.data?.data;
    },
  });

  const weightSummary = weightSummaryRes || {};
  const measureSummary = measureSummaryRes || {};
  const dietSummary = dietSummaryRes || {};
  const todayDiet = todayDietRes || {};

  // Combined Chart: Weekly Average Calories vs Weekly Average Weight
  const combinedChartData = useMemo(() => {
    const weeklyWeights = weightSummary.weeklyAverages || [];
    const weeklyDiets = dietSummary.weeklyAverages || [];

    // Map by weekStart
    const map = new Map();
    weeklyWeights.forEach((w) => {
      map.set(w.weekStart, {
        weekStart: w.weekStart,
        label: w.weekStart.slice(5),
        weight: w.averageWeight,
        calories: null,
      });
    });

    weeklyDiets.forEach((d) => {
      const existing = map.get(d.weekStart) || {
        weekStart: d.weekStart,
        label: d.weekStart.slice(5),
        weight: null,
      };
      existing.calories = d.averageCalories;
      map.set(d.weekStart, existing);
    });

    return Array.from(map.values()).sort((a, b) => a.weekStart.localeCompare(b.weekStart));
  }, [weightSummary.weeklyAverages, dietSummary.weeklyAverages]);

  const mask = (val, suffix = "") => {
    if (isHidden) return "•••";
    if (val === undefined || val === null) return "--";
    return `${val}${suffix}`;
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-8 sm:pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 flex items-center justify-center text-emerald-600">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
                My Progress Dashboard
              </h1>
              <p className="text-xs text-gray-500">
                Integrated body composition, weight trend, and nutritional compliance
              </p>
            </div>
          </div>
        </div>

        {/* Privacy Toggle & Copy History */}
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              haptics.tick();
              setIsCopyHistoryOpen(true);
            }}
            className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-purple-50 hover:bg-purple-100 border border-purple-200/90 text-xs font-black text-purple-800 shadow-sm transition-all min-h-[44px]"
          >
            <Copy className="w-3.5 h-3.5 text-purple-600 shrink-0" />
            <span className="truncate">Copy All History</span>
          </Button>

          <button
            type="button"
            onClick={() => {
              haptics.tick();
              setHideNumbers(!hideNumbers);
            }}
            className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-gray-200/80 text-xs font-semibold text-gray-600 hover:text-gray-900 shadow-sm transition-all min-h-[44px]"
          >
            {isHidden ? <EyeOff className="w-3.5 h-3.5 shrink-0" /> : <Eye className="w-3.5 h-3.5 shrink-0" />}
            <span className="truncate">{isHidden ? "Show Numbers" : "Privacy Mode"}</span>
          </button>
        </div>
      </div>

      {/* Smart Check-Ins Due Today Strip */}
      <DueTodayStrip />

      {/* Quick Action Floating Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        <motion.div whileHover={cardHoverProps} whileTap={buttonPressProps} className="h-full">
          <Button
            variant="secondary"
            onClick={() => navigate("/sleep")}
            className="w-full h-full bg-white hover:bg-slate-50 text-slate-800 border border-slate-200/90 text-xs font-bold py-2.5 rounded-xl shadow-xs flex items-center justify-center gap-1.5 min-h-[44px]"
          >
            <Moon className="w-4 h-4 text-indigo-600" />
            <span>Sleep &amp; Rest</span>
          </Button>
        </motion.div>

        <motion.div whileHover={cardHoverProps} whileTap={buttonPressProps} className="h-full">
          <Button
            variant="secondary"
            onClick={() => navigate("/weight")}
            className="w-full h-full bg-white hover:bg-slate-50 text-slate-800 border border-slate-200/90 text-xs font-bold py-2.5 rounded-xl shadow-xs flex items-center justify-center gap-1.5 min-h-[44px]"
          >
            <Scale className="w-4 h-4 text-lime-600" />
            <span>Log Weight</span>
          </Button>
        </motion.div>

        <motion.div whileHover={cardHoverProps} whileTap={buttonPressProps} className="h-full">
          <Button
            variant="secondary"
            onClick={() => navigate("/measurements")}
            className="w-full h-full bg-white hover:bg-slate-50 text-slate-800 border border-slate-200/90 text-xs font-bold py-2.5 rounded-xl shadow-xs flex items-center justify-center gap-1.5 min-h-[44px]"
          >
            <Ruler className="w-4 h-4 text-violet-600" />
            <span>Weekly Check-in</span>
          </Button>
        </motion.div>

        <motion.div whileHover={cardHoverProps} whileTap={buttonPressProps} className="h-full">
          <Button
            variant="secondary"
            onClick={() => navigate("/photos")}
            className="w-full h-full bg-white hover:bg-slate-50 text-slate-800 border border-slate-200/90 text-xs font-bold py-2.5 rounded-xl shadow-xs flex items-center justify-center gap-1.5 min-h-[44px]"
          >
            <Camera className="w-4 h-4 text-sky-600" />
            <span>Bi-Weekly Photos</span>
          </Button>
        </motion.div>

        <motion.div whileHover={cardHoverProps} whileTap={buttonPressProps} className="col-span-2 sm:col-span-1 h-full">
          <Button
            variant="secondary"
            onClick={() => navigate("/tracker")}
            className="w-full h-full bg-white hover:bg-slate-50 text-slate-800 border border-slate-200/90 text-xs font-bold py-2.5 rounded-xl shadow-xs flex items-center justify-center gap-1.5 min-h-[44px]"
          >
            <UtensilsCrossed className="w-4 h-4 text-emerald-600" />
            <span>Diet Tracker</span>
          </Button>
        </motion.div>
      </div>

      {/* Strength & Muscle Map Spotlight Banner */}
      <GlassCard
        onClick={() => {
          haptics.tick();
          navigate("/workouts?tab=analytics");
        }}
        className="p-4 sm:p-5 bg-gradient-to-r from-purple-50 via-indigo-50/60 to-purple-50 border border-purple-200/90 rounded-2xl shadow-sm hover:border-purple-400 transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4 group"
      >
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-purple-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-purple-600/20 group-hover:scale-105 transition-transform">
            <Sparkles className="w-6 h-6 stroke-[2.5]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black uppercase tracking-wider text-purple-700 bg-purple-100/90 px-2 py-0.5 rounded-full border border-purple-200">
                Visual Analytics
              </span>
              <span className="text-[10px] font-bold text-slate-500">Interactive</span>
            </div>
            <h3 className="text-base font-black text-slate-900 tracking-tight mt-0.5">
              Strength Progress Graph & Interactive Muscle Map
            </h3>
            <p className="text-xs text-slate-600">
              Explore your 1RM progression across compound lifts and front/back muscle training frequency.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 text-xs font-black text-purple-700 group-hover:translate-x-1 transition-transform shrink-0 self-end sm:self-auto">
          <span>Open Analytics</span>
          <ArrowRight className="w-4 h-4 stroke-[2.5]" />
        </div>
      </GlassCard>

      {/* Weekly Target & Pace Overview ("This Week" card) */}
      <ThisWeekCard forceHideNumbers={isHidden} />

      {/* Bento Grid: 3 Pillars (Weight, Measurements, Diet) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Pillar 1: Daily Weight */}
        <GlassCard
          onClick={() => navigate("/weight")}
          className="p-4 sm:p-5 bg-white border border-gray-200/80 rounded-2xl shadow-sm hover:border-lime-500/50 transition-all cursor-pointer space-y-3"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-500 flex items-center gap-1.5">
              <Scale className="w-4 h-4 text-lime-600" />
              <span>Weight Trend</span>
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-gray-400" />
          </div>

          <div>
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
              7-Day Weekly Avg
            </span>
            <div className="text-2xl sm:text-3xl font-black text-gray-900 mt-0.5">
              {mask(weightSummary.sevenDayMovingAverage, " kg")}
            </div>
          </div>

          <div className="pt-2 border-t border-gray-100 flex items-center justify-between text-xs">
            <span className="text-gray-500">Latest Single Day</span>
            <span className="font-bold text-gray-900">
              {mask(weightSummary.currentWeight, " kg")}
            </span>
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="text-gray-500">Change This Week</span>
            <span
              className={`font-bold ${
                weightSummary.changeLast7Days !== 0
                  ? weightSummary.changeLast7Days < 0
                    ? "text-emerald-600"
                    : "text-violet-600"
                  : "text-gray-400"
              }`}
            >
              {mask(
                weightSummary.changeLast7Days !== undefined
                  ? `${weightSummary.changeLast7Days > 0 ? "+" : ""}${weightSummary.changeLast7Days} kg`
                  : "--"
              )}
            </span>
          </div>
        </GlassCard>

        {/* Pillar 2: Weekly Measurements */}
        <GlassCard
          onClick={() => navigate("/measurements")}
          className="p-4 sm:p-5 bg-white border border-gray-200/80 rounded-2xl shadow-sm hover:border-violet-500/50 transition-all cursor-pointer space-y-3"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-500 flex items-center gap-1.5">
              <Ruler className="w-4 h-4 text-violet-600" />
              <span>Body Circumference</span>
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-gray-400" />
          </div>

          <div>
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
              Weekly Check-in
            </span>
            <div className="text-sm font-bold text-gray-900 mt-1 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-violet-600" />
              <span>
                {measureSummary.lastEntry
                  ? `Last: ${measureSummary.lastEntry.date}`
                  : "Needs first check-in"}
              </span>
            </div>
          </div>

          <div className="pt-2 border-t border-gray-100 flex items-center justify-between text-xs">
            <span className="text-gray-500">Waist / Chest</span>
            <span className="font-bold text-gray-900">
              {mask(measureSummary.summaryByPart?.waist?.current, " cm")} /{" "}
              {mask(measureSummary.summaryByPart?.chest?.current, " cm")}
            </span>
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="text-gray-500">Waist-to-Hip Ratio</span>
            <span className="font-bold text-violet-600">
              {mask(measureSummary.ratios?.waistToHip)}
            </span>
          </div>
        </GlassCard>

        {/* Pillar 3: Daily Diet */}
        <GlassCard
          onClick={() => navigate("/tracker")}
          className="p-4 sm:p-5 bg-white border border-gray-200/80 rounded-2xl shadow-sm hover:border-emerald-500/50 transition-all cursor-pointer space-y-3"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-500 flex items-center gap-1.5">
              <UtensilsCrossed className="w-4 h-4 text-emerald-600" />
              <span>Today's Diet</span>
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-gray-400" />
          </div>

          <div>
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
              Consumed Today
            </span>
            <div className="text-2xl sm:text-3xl font-black text-gray-900 mt-0.5">
              {mask(todayDiet.consumedTotals?.calories, " kcal")}
            </div>
          </div>

          <div className="pt-2 border-t border-gray-100 flex items-center justify-between text-xs">
            <span className="text-gray-500">Completion</span>
            <span className="font-bold text-emerald-600">
              {mask(todayDiet.completionPercentage, "% eaten")}
            </span>
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="text-gray-500">Adherence Streak</span>
            <span className="font-bold text-amber-600 flex items-center gap-1">
              <Flame className="w-3.5 h-3.5 text-amber-500" />
              <span>{mask(dietSummary.summary?.currentStreak, " days")}</span>
            </span>
          </div>
        </GlassCard>
      </div>

      {/* Workout & Strength Analytics Spotlight */}
      <GlassCard className="p-4 sm:p-5 bg-gradient-to-br from-purple-500/5 via-indigo-500/5 to-white border border-purple-200/70 rounded-2xl shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-purple-600/10 text-purple-600">
                <Activity className="w-4 h-4 stroke-[2.5]" />
              </span>
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900 tracking-tight">
                Strength & Workout Progress
              </h3>
              <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-purple-100 text-purple-700">
                Visualizer
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Analyze exercise-wise progression curves, 14-muscle training heat, and annual workout streaks
            </p>
          </div>

          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              haptics.tick();
              navigate("/workouts?tab=analytics");
            }}
            className="flex items-center gap-1.5 text-xs font-bold text-purple-700 hover:text-purple-900 border-purple-200 bg-white hover:bg-purple-50 rounded-xl min-h-[44px] shrink-0"
          >
            <span>Open Analytics Hub</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
          {/* Tile 1: Strength Progress */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            onClick={() => {
              haptics.selection();
              navigate("/workouts?tab=analytics&subtab=strength");
            }}
            className="p-3.5 rounded-xl border border-purple-200/80 bg-white/90 hover:bg-purple-50/70 text-left transition-all space-y-1.5 group cursor-pointer shadow-xs min-h-[44px]"
          >
            <div className="flex items-center justify-between">
              <span className="p-1.5 rounded-lg bg-purple-100 text-purple-700 group-hover:scale-110 transition-transform">
                <Dumbbell className="w-4 h-4 stroke-[2.5]" />
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-purple-600 group-hover:translate-x-0.5 transition-all" />
            </div>
            <div>
              <h4 className="text-xs font-extrabold text-slate-900 group-hover:text-purple-700 transition-colors">
                Strength Progress Curves
              </h4>
              <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                Max weight, 1RM & volume trends across 7D to 1Y
              </p>
            </div>
          </motion.button>

          {/* Tile 2: Muscle Map */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            onClick={() => {
              haptics.selection();
              navigate("/workouts?tab=analytics&subtab=muscle_map");
            }}
            className="p-3.5 rounded-xl border border-indigo-200/80 bg-white/90 hover:bg-indigo-50/70 text-left transition-all space-y-1.5 group cursor-pointer shadow-xs min-h-[44px]"
          >
            <div className="flex items-center justify-between">
              <span className="p-1.5 rounded-lg bg-indigo-100 text-indigo-700 group-hover:scale-110 transition-transform">
                <Sparkles className="w-4 h-4 stroke-[2.5]" />
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-0.5 transition-all" />
            </div>
            <div>
              <h4 className="text-xs font-extrabold text-slate-900 group-hover:text-indigo-700 transition-colors">
                Interactive Muscle Map
              </h4>
              <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                Front & back 14-muscle volume & recovery heat
              </p>
            </div>
          </motion.button>

          {/* Tile 3: Activity Heatmap */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            onClick={() => {
              haptics.selection();
              navigate("/workouts?tab=analytics&subtab=heatmap");
            }}
            className="p-3.5 rounded-xl border border-emerald-200/80 bg-white/90 hover:bg-emerald-50/70 text-left transition-all space-y-1.5 group cursor-pointer shadow-xs min-h-[44px]"
          >
            <div className="flex items-center justify-between">
              <span className="p-1.5 rounded-lg bg-emerald-100 text-emerald-700 group-hover:scale-110 transition-transform">
                <Calendar className="w-4 h-4 stroke-[2.5]" />
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-all" />
            </div>
            <div>
              <h4 className="text-xs font-extrabold text-slate-900 group-hover:text-emerald-700 transition-colors">
                Fitness Activity Heatmap
              </h4>
              <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                52-week consistency matrix, streaks & active days
              </p>
            </div>
          </motion.button>
        </div>
      </GlassCard>

      {/* Combined Chart: Weekly Calories vs Weekly Weight Trend */}
      <GlassCard className="p-4 sm:p-5 bg-white border border-gray-200/80 rounded-2xl shadow-sm space-y-4">
        <div>
          <div className="flex items-center justify-between">
            <h3 className="text-sm sm:text-base font-bold text-gray-900">
              Nutrition vs Bodyweight Correlation
            </h3>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
              Weekly Averages
            </span>
          </div>
          <p className="text-xs text-gray-500">
            Compare average calorie intake (bars) against weight movement (line) to observe your body's energy balance
          </p>
        </div>

        <div className="h-72 w-full pt-2">
          {combinedChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={combinedChartData}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: "#64748B" }}
                  tickLine={false}
                />
                {/* Left Axis: Calories */}
                <YAxis
                  yAxisId="left"
                  tick={{ fontSize: 11, fill: "#64748B" }}
                  tickLine={false}
                  domain={[0, "auto"]}
                />
                {/* Right Axis: Weight */}
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  tick={{ fontSize: 11, fill: "#64748B" }}
                  tickLine={false}
                  domain={["auto", "auto"]}
                />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="bg-white border border-gray-200 rounded-xl p-3 shadow-lg text-xs space-y-1">
                          <div className="font-bold text-gray-900 border-b pb-1 mb-1">{label}</div>
                          {payload.map((entry) => (
                            <div
                              key={entry.dataKey}
                              className="flex items-center justify-between gap-4"
                            >
                              <span className="font-medium text-gray-600">{entry.name}:</span>
                              <span className="font-bold text-gray-900">
                                {isHidden && entry.dataKey !== "calories" ? "•••" : entry.value}{" "}
                                {entry.dataKey === "calories" ? "kcal" : "kg"}
                              </span>
                            </div>
                          ))}
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
                <Bar
                  yAxisId="left"
                  dataKey="calories"
                  name="Avg Calories"
                  fill="#84CC16"
                  radius={[6, 6, 0, 0]}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="weight"
                  name="Avg Weight"
                  stroke="#7C5CFF"
                  strokeWidth={3}
                  dot={{ r: 4, fill: "#7C5CFF" }}
                  connectNulls
                />
              </ComposedChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center text-gray-400 space-y-2">
              <TrendingUp className="w-8 h-8 opacity-40 text-emerald-500" />
              <p className="text-xs">
                Log weight and diet across weeks to visualize your energy-balance correlation
              </p>
            </div>
          )}
        </div>
      </GlassCard>

      {/* 12-Week Targets vs Actual History */}
      <WeeklyHistoryContent weeksCount={12} hideNumbersOverride={isHidden} hideWhenDisabled />

      {/* Copy All History Modal */}
      <CopyAllHistoryModal
        open={isCopyHistoryOpen}
        onOpenChange={setIsCopyHistoryOpen}
        initialScope="all"
      />
    </div>
  );
};
