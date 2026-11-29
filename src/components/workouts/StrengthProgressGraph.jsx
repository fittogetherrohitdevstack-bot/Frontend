import React, { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { workoutApi } from "../../api/endpoints";
import { GlassCard } from "../ui/GlassCard";
import { Button } from "../ui/Button";
import { Skeleton } from "../ui/Skeleton";
import {
  TrendingUp,
  Trophy,
  Dumbbell,
  Calendar,
  Layers,
  ArrowUpRight,
  ArrowDownRight,
  Sparkles,
  ChevronDown,
  Search,
  Filter,
  CheckCircle2,
  Info,
} from "lucide-react";
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";
import { motion, AnimatePresence } from "motion/react";
import { haptics } from "../../motion/Haptics";

const TIME_RANGES = [
  { id: "7d", label: "7D" },
  { id: "30d", label: "30D" },
  { id: "90d", label: "3M" },
  { id: "180d", label: "6M" },
  { id: "365d", label: "1Y" },
  { id: "all", label: "ALL" },
];

const METRIC_VIEWS = [
  { id: "weight", label: "Max Weight (kg)", color: "#8B5CF6" },
  { id: "volume", label: "Total Volume (kg)", color: "#10B981" },
  { id: "est1rm", label: "Estimated 1RM (kg)", color: "#EC4899" },
];

export const StrengthProgressGraph = ({ initialExerciseName = "" }) => {
  const [selectedExercise, setSelectedExercise] = useState(initialExerciseName);
  const [timeRange, setTimeRange] = useState("90d");
  const [metricView, setMetricView] = useState("weight");
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Fetch strength progression from backend API
  const { data: resData, isLoading, isError, refetch } = useQuery({
    queryKey: ["strength-progression", selectedExercise, timeRange],
    queryFn: async () => {
      const res = await workoutApi.getStrengthProgression({
        exerciseName: selectedExercise || undefined,
        timeRange,
      });
      return res.data?.data;
    },
  });

  const exercise = resData?.exercise;
  const progression = resData?.progression || [];
  const stats = resData?.stats || {};
  const userExercises = resData?.userExercises || [];

  // Filter exercises in picker modal
  const filteredExercises = useMemo(() => {
    if (!searchQuery.trim()) return userExercises;
    const q = searchQuery.toLowerCase().trim();
    return userExercises.filter(
      (e) =>
        e.name.toLowerCase().includes(q) ||
        (e.primaryMuscle && e.primaryMuscle.toLowerCase().includes(q))
    );
  }, [userExercises, searchQuery]);

  // Current active exercise name
  const activeExerciseName = selectedExercise || exercise?.name || (userExercises[0]?.name ?? "Exercise");

  // Chart gradient colors based on active metric
  const activeColor =
    metricView === "weight" ? "#8B5CF6" : metricView === "volume" ? "#10B981" : "#EC4899";

  return (
    <div className="space-y-4">
      {/* Exercise Picker & Time Range Controls */}
      <GlassCard className="p-3.5 sm:p-5 bg-white/95 border-slate-200 shadow-sm space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Exercise Selector Button */}
          <div className="relative">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-1">
              Select Exercise
            </span>
            <button
              type="button"
              onClick={() => {
                haptics.tick();
                setIsPickerOpen(!isPickerOpen);
              }}
              className="w-full sm:w-auto min-w-[240px] flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-2xl bg-purple-50/80 hover:bg-purple-100/80 border border-purple-200/80 text-left transition-all cursor-pointer group"
            >
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-7 h-7 rounded-xl bg-purple-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <Dumbbell className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0">
                  <h4 className="font-black text-slate-900 text-xs sm:text-sm truncate group-hover:text-purple-700 transition-colors">
                    {activeExerciseName}
                  </h4>
                  <span className="text-[10px] font-bold text-purple-700 uppercase tracking-tight block">
                    {exercise?.primaryMuscle || "Strength"}
                  </span>
                </div>
              </div>
              <ChevronDown className="w-4 h-4 text-purple-600 shrink-0 group-hover:translate-y-0.5 transition-transform" />
            </button>

            {/* Exercise Dropdown Menu */}
            <AnimatePresence>
              {isPickerOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.98 }}
                  transition={{ duration: 0.15 }}
                  className="absolute top-full left-0 mt-2 w-full sm:w-80 max-h-72 bg-white rounded-2xl border border-slate-200 shadow-xl z-50 overflow-hidden flex flex-col"
                >
                  {/* Search inside picker */}
                  <div className="p-2.5 border-b border-slate-100 bg-slate-50">
                    <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-xs">
                      <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <input
                        type="text"
                        placeholder="Search logged exercises..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full bg-transparent outline-none text-slate-800 placeholder:text-slate-400 text-xs"
                        autoFocus
                      />
                    </div>
                  </div>

                  {/* Exercise list */}
                  <div className="overflow-y-auto divide-y divide-slate-50 flex-1 p-1">
                    {filteredExercises.length === 0 ? (
                      <p className="p-4 text-center text-xs text-slate-400">
                        No matching exercises with completed sets found.
                      </p>
                    ) : (
                      filteredExercises.map((ex) => {
                        const isSelected = ex.name.toLowerCase() === activeExerciseName.toLowerCase();
                        return (
                          <button
                            key={ex.name}
                            type="button"
                            onClick={() => {
                              haptics.tick();
                              setSelectedExercise(ex.name);
                              setIsPickerOpen(false);
                              setSearchQuery("");
                            }}
                            className={`w-full flex items-center justify-between p-2 rounded-xl text-left transition-colors cursor-pointer ${
                              isSelected
                                ? "bg-purple-100 text-purple-900 font-black"
                                : "hover:bg-slate-50 text-slate-700 font-bold"
                            }`}
                          >
                            <div className="min-w-0 pr-2">
                              <span className="text-xs truncate block">{ex.name}</span>
                              <span className="text-[10px] text-slate-400 font-normal">
                                {ex.primaryMuscle} • {ex.sessionCount} sessions
                              </span>
                            </div>
                            {isSelected && (
                              <CheckCircle2 className="w-4 h-4 text-purple-600 shrink-0" />
                            )}
                          </button>
                        );
                      })
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Time Range Pills */}
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-1">
              Time Range
            </span>
            <div className="grid grid-cols-6 gap-1 bg-slate-100 p-1 rounded-2xl border border-slate-200/80">
              {TIME_RANGES.map((tr) => {
                const isActive = timeRange === tr.id;
                return (
                  <button
                    key={tr.id}
                    type="button"
                    onClick={() => {
                      haptics.tick();
                      setTimeRange(tr.id);
                    }}
                    className={`py-1.5 px-2 rounded-xl text-[11px] font-black tracking-tight transition-all cursor-pointer ${
                      isActive
                        ? "bg-purple-600 text-white shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {tr.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Popular Quick Pills (Top 4 most frequent) */}
        {userExercises.length > 1 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 shrink-0 mr-1">
              Quick:
            </span>
            {userExercises.slice(0, 5).map((ex) => (
              <button
                key={ex.name}
                type="button"
                onClick={() => {
                  haptics.tick();
                  setSelectedExercise(ex.name);
                }}
                className={`px-2.5 py-1 rounded-xl text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                  ex.name.toLowerCase() === activeExerciseName.toLowerCase()
                    ? "bg-purple-600 text-white shadow-2xs"
                    : "bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200/60"
                }`}
              >
                {ex.name}
              </button>
            ))}
          </div>
        )}
      </GlassCard>

      {/* KPI Stats Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {/* Personal Record (All-Time) */}
        <GlassCard className="p-3.5 bg-white/95 border-slate-200 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-amber-500">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
              All-Time PR
            </span>
            <Trophy className="w-3.5 h-3.5 fill-current" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-xl sm:text-2xl font-black text-slate-900">
              {stats.currentPR?.weight || 0}
            </span>
            <span className="text-xs font-bold text-slate-500">kg</span>
          </div>
          <span className="text-[10px] text-slate-400 block truncate">
            {stats.currentPR?.reps ? `Best: ${stats.currentPR.reps} reps` : "No PR logged"}
            {stats.currentPR?.estimated1RM ? ` • 1RM ~${stats.currentPR.estimated1RM}kg` : ""}
          </span>
        </GlassCard>

        {/* Period Max Weight */}
        <GlassCard className="p-3.5 bg-white/95 border-slate-200 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-purple-600">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
              Period Peak
            </span>
            <Dumbbell className="w-3.5 h-3.5" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-xl sm:text-2xl font-black text-slate-900">
              {stats.maxWeight || 0}
            </span>
            <span className="text-xs font-bold text-slate-500">kg</span>
          </div>
          <span className="text-[10px] text-slate-400 block truncate">
            Highest weight lifted in range
          </span>
        </GlassCard>

        {/* Period Total Volume */}
        <GlassCard className="p-3.5 bg-white/95 border-slate-200 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-emerald-600">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
              Total Volume
            </span>
            <Layers className="w-3.5 h-3.5" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-xl sm:text-2xl font-black text-slate-900">
              {Number(stats.totalVolume || 0).toLocaleString()}
            </span>
            <span className="text-xs font-bold text-slate-500">kg</span>
          </div>
          <span className="text-[10px] text-slate-400 block truncate">
            {stats.totalSets || 0} sets across {stats.totalSessionsInRange || 0} workouts
          </span>
        </GlassCard>

        {/* Strength Delta / Progression */}
        <GlassCard className="p-3.5 bg-white/95 border-slate-200 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-indigo-600">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
              Strength Trend
            </span>
            {stats.weightChange >= 0 ? (
              <ArrowUpRight className="w-3.5 h-3.5 text-emerald-600" />
            ) : (
              <ArrowDownRight className="w-3.5 h-3.5 text-rose-500" />
            )}
          </div>
          <div className="flex items-baseline gap-1">
            <span
              className={`text-xl sm:text-2xl font-black ${
                stats.weightChange > 0
                  ? "text-emerald-600"
                  : stats.weightChange < 0
                  ? "text-rose-600"
                  : "text-slate-900"
              }`}
            >
              {stats.weightChange > 0 ? `+${stats.weightChange}` : stats.weightChange}
            </span>
            <span className="text-xs font-bold text-slate-500">kg</span>
          </div>
          <span className="text-[10px] font-bold text-slate-500 block truncate">
            {stats.weightChangePercent > 0 ? `+${stats.weightChangePercent}%` : `${stats.weightChangePercent}%`}{" "}
            vs period start
          </span>
        </GlassCard>
      </div>

      {/* Main Interactive Chart */}
      <GlassCard className="p-4 sm:p-6 bg-white/95 border-slate-200 shadow-sm space-y-4">
        {/* Header & Metric View Switcher */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-black text-slate-900 tracking-tight flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-purple-600" /> Progression Curve — {activeExerciseName}
            </h3>
            <p className="text-xs text-slate-500">
              Chronological tracking of completed sets and progressive overload
            </p>
          </div>

          {/* Metric View Tabs */}
          <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200 w-full sm:w-auto">
            {METRIC_VIEWS.map((mv) => {
              const isActive = metricView === mv.id;
              return (
                <button
                  key={mv.id}
                  type="button"
                  onClick={() => {
                    haptics.tick();
                    setMetricView(mv.id);
                  }}
                  className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    isActive
                      ? "bg-white text-purple-700 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {mv.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Chart Content Area */}
        {isLoading ? (
          <div className="h-72 w-full flex items-center justify-center">
            <Skeleton className="h-64 w-full rounded-2xl" />
          </div>
        ) : progression.length === 0 ? (
          <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-200/80 space-y-2">
            <Dumbbell className="w-10 h-10 text-slate-300 mx-auto stroke-[1.5]" />
            <h4 className="font-black text-slate-800 text-sm">No progression data in this time range</h4>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Complete a workout containing <strong>{activeExerciseName}</strong> to record your weight, reps, and volume.
            </p>
          </div>
        ) : (
          <div className="h-72 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={progression}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="progressionGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={activeColor} stopOpacity={0.4} />
                    <stop offset="95%" stopColor={activeColor} stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 10, fill: "#94A3B8" }}
                  tickLine={false}
                  axisLine={{ stroke: "#E2E8F0" }}
                  tickFormatter={(val) => {
                    const parts = (val || "").split("-");
                    return parts.length === 3 ? `${parts[1]}/${parts[2]}` : val;
                  }}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: "#94A3B8" }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(val) => `${val}kg`}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null;
                    const data = payload[0].payload;
                    return (
                      <div className="p-3 bg-slate-900/95 backdrop-blur-md rounded-2xl shadow-xl text-white text-xs border border-white/10 space-y-1.5 max-w-xs">
                        <div className="flex items-center justify-between border-b border-white/10 pb-1 gap-2">
                          <span className="font-black text-purple-300">{data.date}</span>
                          <span className="text-[10px] text-slate-400 truncate max-w-[140px]">
                            {data.workoutName}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-[11px] pt-0.5">
                          <div>
                            <span className="text-slate-400 block text-[10px]">Peak Lift</span>
                            <span className="font-black text-white text-sm">{data.maxWeight} kg</span>
                          </div>
                          <div>
                            <span className="text-slate-400 block text-[10px]">Total Volume</span>
                            <span className="font-black text-emerald-400 text-sm">
                              {data.totalVolume.toLocaleString()} kg
                            </span>
                          </div>
                        </div>
                        {data.bestSet && (
                          <div className="text-[10px] text-slate-300 pt-0.5 border-t border-white/5">
                            Best Set:{" "}
                            <strong className="text-white">
                              {data.bestSet.weight} kg × {data.bestSet.reps} reps
                            </strong>{" "}
                            (1RM ~{data.estimated1RM} kg)
                          </div>
                        )}
                        {data.sets && data.sets.length > 0 && (
                          <div className="text-[10px] text-slate-400 pt-0.5 flex flex-wrap gap-1">
                            {data.sets.map((s, idx) => (
                              <span
                                key={idx}
                                className={`px-1.5 py-0.5 rounded ${
                                  s.isPR ? "bg-amber-400/20 text-amber-300 font-bold" : "bg-white/10 text-slate-200"
                                }`}
                              >
                                #{s.setNumber}: {s.weight}k×{s.reps}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  }}
                />
                <Area
                  type="monotone"
                  dataKey={
                    metricView === "weight"
                      ? "maxWeight"
                      : metricView === "volume"
                      ? "totalVolume"
                      : "estimated1RM"
                  }
                  stroke={activeColor}
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#progressionGradient)"
                />
                <Line
                  type="monotone"
                  dataKey={
                    metricView === "weight"
                      ? "maxWeight"
                      : metricView === "volume"
                      ? "totalVolume"
                      : "estimated1RM"
                  }
                  stroke={activeColor}
                  strokeWidth={2.5}
                  dot={{ r: 3.5, fill: activeColor, strokeWidth: 2, stroke: "#fff" }}
                  activeDot={{ r: 6, fill: activeColor, strokeWidth: 2, stroke: "#fff" }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Previous vs Current Performance Comparison Card */}
        {progression.length > 1 && (
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[10px] uppercase font-black text-slate-400 block">
                  Last Session Comparison
                </span>
                <span className="text-xs font-bold text-slate-800">
                  {progression[progression.length - 1]?.date} vs {progression[progression.length - 2]?.date}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-4 text-xs">
              <div>
                <span className="text-[10px] text-slate-400 block">Weight Delta</span>
                <strong
                  className={
                    progression[progression.length - 1].maxWeight >=
                    progression[progression.length - 2].maxWeight
                      ? "text-emerald-600 font-black"
                      : "text-rose-600 font-black"
                  }
                >
                  {progression[progression.length - 1].maxWeight -
                    progression[progression.length - 2].maxWeight >=
                  0
                    ? `+${(
                        progression[progression.length - 1].maxWeight -
                        progression[progression.length - 2].maxWeight
                      ).toFixed(1)}`
                    : (
                        progression[progression.length - 1].maxWeight -
                        progression[progression.length - 2].maxWeight
                      ).toFixed(1)}{" "}
                  kg
                </strong>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block">Volume Delta</span>
                <strong
                  className={
                    progression[progression.length - 1].totalVolume >=
                    progression[progression.length - 2].totalVolume
                      ? "text-emerald-600 font-black"
                      : "text-rose-600 font-black"
                  }
                >
                  {progression[progression.length - 1].totalVolume -
                    progression[progression.length - 2].totalVolume >=
                  0
                    ? `+${(
                        progression[progression.length - 1].totalVolume -
                        progression[progression.length - 2].totalVolume
                      ).toLocaleString()}`
                    : (
                        progression[progression.length - 1].totalVolume -
                        progression[progression.length - 2].totalVolume
                      ).toLocaleString()}{" "}
                  kg
                </strong>
              </div>
            </div>
          </div>
        )}
      </GlassCard>
    </div>
  );
};

export default StrengthProgressGraph;
