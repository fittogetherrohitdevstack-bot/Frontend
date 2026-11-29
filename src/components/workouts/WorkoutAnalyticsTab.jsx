import React, { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { workoutApi } from "../../api/endpoints";
import { GlassCard } from "../ui/GlassCard";
import { Skeleton } from "../ui/Skeleton";
import { MuscleBodyMap } from "./MuscleBodyMap";
import { StrengthProgressGraph } from "./StrengthProgressGraph";
import { FitnessActivityHeatmap } from "./FitnessActivityHeatmap";
import {
  TrendingUp,
  BarChart3,
  Dumbbell,
  Clock,
  Layers,
  Sparkles,
  Calendar,
  Flame,
  ArrowRight,
  Activity,
} from "lucide-react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { motion, AnimatePresence } from "motion/react";
import { haptics } from "../../motion/Haptics";

const SUB_TABS = [
  { id: "overview", label: "Overview & Trends", icon: TrendingUp },
  { id: "strength", label: "Strength Progress", icon: Dumbbell },
  { id: "muscle_map", label: "Muscle Map", icon: Sparkles },
  { id: "heatmap", label: "Activity Heatmap", icon: Calendar },
];

export const WorkoutAnalyticsTab = ({ initialSubTab = "overview" }) => {
  const [activeSubTab, setActiveSubTab] = useState(
    ["overview", "strength", "muscle_map", "heatmap"].includes(initialSubTab)
      ? initialSubTab
      : "overview"
  );
  const [muscleTimeRange, setMuscleTimeRange] = useState("7d");
  const [selectedExerciseForStrength, setSelectedExerciseForStrength] = useState("");

  useEffect(() => {
    if (initialSubTab && ["overview", "strength", "muscle_map", "heatmap"].includes(initialSubTab)) {
      setActiveSubTab(initialSubTab);
    }
  }, [initialSubTab]);

  // 1. Fetch Analytics data (volume trends, frequency, summary)
  const { data: analyticsData, isLoading: isLoadingAnalytics } = useQuery({
    queryKey: ["workout-analytics"],
    queryFn: async () => {
      const res = await workoutApi.getAnalytics();
      return res.data?.data;
    },
  });

  // 2. Fetch Muscle Map data
  const { data: muscleMapData, isLoading: isLoadingMap } = useQuery({
    queryKey: ["workout-muscle-map", muscleTimeRange],
    queryFn: async () => {
      const res = await workoutApi.getMuscleMap({ timeRange: muscleTimeRange });
      return res.data?.data?.muscleMap || [];
    },
  });

  if (isLoadingAnalytics || isLoadingMap) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-28 w-full rounded-3xl" />
        <Skeleton className="h-64 w-full rounded-3xl" />
      </div>
    );
  }

  const summary = analyticsData?.summary || {};
  const volumeTrend = analyticsData?.volumeTrend || [];
  const muscleBreakdown = analyticsData?.muscleBreakdown || [];

  return (
    <div className="space-y-5">
      {/* Visual Analytics Navigation Subtabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 -mx-4 px-4 sm:mx-0 sm:px-0 scrollbar-none border-b border-slate-200/80">
        {SUB_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                haptics.selection();
                setActiveSubTab(tab.id);
              }}
              className={`flex items-center gap-2 px-3.5 py-2.5 rounded-2xl text-xs font-black whitespace-nowrap transition-all cursor-pointer shrink-0 min-h-[44px] ${
                isActive
                  ? "bg-purple-600 text-white shadow-sm shadow-purple-600/25"
                  : "bg-slate-100/80 hover:bg-slate-200/80 text-slate-700"
              }`}
            >
              <Icon className="w-4 h-4 stroke-[2.2]" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Subtab Contents */}
      <AnimatePresence mode="wait">
        {activeSubTab === "strength" && (
          <motion.div
            key="strength-tab"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
          >
            <StrengthProgressGraph initialExerciseName={selectedExerciseForStrength} />
          </motion.div>
        )}

        {activeSubTab === "muscle_map" && (
          <motion.div
            key="muscle-map-tab"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
          >
            <MuscleBodyMap
              muscleMapData={muscleMapData}
              activeTimeRange={muscleTimeRange}
              onTimeRangeChange={(tr) => setMuscleTimeRange(tr)}
              onSelectExercise={(exName) => {
                setSelectedExerciseForStrength(exName);
                setActiveSubTab("strength");
              }}
            />
          </motion.div>
        )}

        {activeSubTab === "heatmap" && (
          <motion.div
            key="heatmap-tab"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
          >
            <FitnessActivityHeatmap />
          </motion.div>
        )}

        {activeSubTab === "overview" && (
          <motion.div
            key="overview-tab"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="space-y-6"
          >
            {/* 4 Summary Stat Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <GlassCard className="p-4 bg-white/95 border-slate-200 shadow-2xs space-y-1">
                <Dumbbell className="w-5 h-5 text-purple-600 mb-1" />
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                  Workouts Logged
                </span>
                <span className="text-xl sm:text-2xl font-black text-slate-900">
                  {summary.totalWorkouts || 0}
                </span>
              </GlassCard>

              <GlassCard className="p-4 bg-white/95 border-slate-200 shadow-2xs space-y-1">
                <TrendingUp className="w-5 h-5 text-lime-600 mb-1" />
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                  Total Volume
                </span>
                <span className="text-xl sm:text-2xl font-black text-slate-900">
                  {summary.totalVolumeKg?.toLocaleString() || 0} kg
                </span>
              </GlassCard>

              <GlassCard className="p-4 bg-white/95 border-slate-200 shadow-2xs space-y-1">
                <Clock className="w-5 h-5 text-amber-600 mb-1" />
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                  Avg Duration
                </span>
                <span className="text-xl sm:text-2xl font-black text-slate-900">
                  {summary.avgDurationMinutes || 0} mins
                </span>
              </GlassCard>

              <GlassCard className="p-4 bg-white/95 border-slate-200 shadow-2xs space-y-1">
                <Layers className="w-5 h-5 text-cyan-600 mb-1" />
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                  Total Duration
                </span>
                <span className="text-xl sm:text-2xl font-black text-slate-900">
                  {summary.totalDurationMinutes || 0} mins
                </span>
              </GlassCard>
            </div>

            {/* Quick Spotlight Hub Cards to New Visualizations */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div
                onClick={() => {
                  haptics.tick();
                  setActiveSubTab("strength");
                }}
                className="p-4 rounded-2xl bg-gradient-to-br from-purple-50 to-indigo-50 border border-purple-200/80 hover:border-purple-300 transition-all cursor-pointer group shadow-2xs space-y-2"
              >
                <div className="flex items-center justify-between text-purple-600">
                  <div className="w-8 h-8 rounded-xl bg-purple-600 text-white flex items-center justify-center shadow-xs">
                    <TrendingUp className="w-4 h-4" />
                  </div>
                  <ArrowRight className="w-4 h-4 text-purple-600 group-hover:translate-x-1 transition-transform" />
                </div>
                <div>
                  <h4 className="font-black text-slate-900 text-sm">Strength Progress Graph</h4>
                  <p className="text-xs text-slate-500 line-clamp-2 mt-0.5">
                    Interactive exercise weight curves, 1RM progression, and personal records.
                  </p>
                </div>
              </div>

              <div
                onClick={() => {
                  haptics.tick();
                  setActiveSubTab("muscle_map");
                }}
                className="p-4 rounded-2xl bg-gradient-to-br from-lime-50 to-emerald-50 border border-lime-200/80 hover:border-lime-300 transition-all cursor-pointer group shadow-2xs space-y-2"
              >
                <div className="flex items-center justify-between text-lime-700">
                  <div className="w-8 h-8 rounded-xl bg-lime-600 text-white flex items-center justify-center shadow-xs">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <ArrowRight className="w-4 h-4 text-lime-700 group-hover:translate-x-1 transition-transform" />
                </div>
                <div>
                  <h4 className="font-black text-slate-900 text-sm">Interactive Muscle Map</h4>
                  <p className="text-xs text-slate-500 line-clamp-2 mt-0.5">
                    14 anatomical muscle groups with volume heatmaps and performed exercises.
                  </p>
                </div>
              </div>

              <div
                onClick={() => {
                  haptics.tick();
                  setActiveSubTab("heatmap");
                }}
                className="p-4 rounded-2xl bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200/80 hover:border-amber-300 transition-all cursor-pointer group shadow-2xs space-y-2"
              >
                <div className="flex items-center justify-between text-amber-700">
                  <div className="w-8 h-8 rounded-xl bg-amber-600 text-white flex items-center justify-center shadow-xs">
                    <Calendar className="w-4 h-4" />
                  </div>
                  <ArrowRight className="w-4 h-4 text-amber-700 group-hover:translate-x-1 transition-transform" />
                </div>
                <div>
                  <h4 className="font-black text-slate-900 text-sm">Fitness Activity Heatmap</h4>
                  <p className="text-xs text-slate-500 line-clamp-2 mt-0.5">
                    Annual consistency grid, streaks, daily volume intensity, and recovery days.
                  </p>
                </div>
              </div>
            </div>

            {/* Weekly Training Volume Chart */}
            <GlassCard className="p-4 sm:p-6 bg-white/95 border-slate-200 shadow-sm space-y-4">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 tracking-tight flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-purple-600" /> Weekly Training Volume Progression (kg)
                </h3>
                <p className="text-xs text-slate-500">
                  Total kilograms lifted per calendar week to track progressive overload
                </p>
              </div>

              {volumeTrend.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-8">
                  Complete workouts to generate your weekly volume progression chart.
                </p>
              ) : (
                <div className="h-60 w-full pt-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={volumeTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="volumeGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#84CC16" stopOpacity={0.4} />
                          <stop offset="95%" stopColor="#84CC16" stopOpacity={0.0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                      <XAxis
                        dataKey="week"
                        tick={{ fontSize: 10, fill: "#94A3B8" }}
                        tickLine={false}
                        axisLine={{ stroke: "#E2E8F0" }}
                      />
                      <YAxis
                        tick={{ fontSize: 10, fill: "#94A3B8" }}
                        tickLine={false}
                        axisLine={false}
                        tickFormatter={(val) => `${val}kg`}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#1E293B",
                          borderRadius: "12px",
                          border: "none",
                          color: "#fff",
                          fontSize: "12px",
                        }}
                        formatter={(val) => [`${val} kg`, "Volume"]}
                        labelFormatter={(lbl) => `Week of ${lbl}`}
                      />
                      <Area
                        type="monotone"
                        dataKey="volumeKg"
                        stroke="#84CC16"
                        strokeWidth={3}
                        fillOpacity={1}
                        fill="url(#volumeGradient)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </GlassCard>

            {/* Muscle Group Frequency Breakdown */}
            {muscleBreakdown.length > 0 && (
              <GlassCard className="p-4 sm:p-6 bg-white/95 border-slate-200 shadow-sm space-y-4">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 tracking-tight flex items-center gap-1.5">
                    <BarChart3 className="w-4 h-4 text-purple-600" /> Muscle Group Training Frequency
                  </h3>
                  <p className="text-xs text-slate-500">
                    Total number of sessions targeting each muscle group
                  </p>
                </div>

                <div className="h-56 w-full pt-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={muscleBreakdown} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                      <XAxis
                        dataKey="muscle"
                        tick={{ fontSize: 10, fill: "#94A3B8" }}
                        tickLine={false}
                        axisLine={{ stroke: "#E2E8F0" }}
                      />
                      <YAxis
                        tick={{ fontSize: 10, fill: "#94A3B8" }}
                        tickLine={false}
                        axisLine={false}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#1E293B",
                          borderRadius: "12px",
                          border: "none",
                          color: "#fff",
                          fontSize: "12px",
                        }}
                      />
                      <Bar dataKey="count" fill="#8B5CF6" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </GlassCard>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default WorkoutAnalyticsTab;
