import React, { useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
  Cell,
} from "recharts";
import {
  TrendingUp,
  Moon,
  Sun,
  Clock,
  Dumbbell,
  Sparkles,
  Zap,
  Activity,
  Calendar,
  AlertCircle,
  Info,
} from "lucide-react";
import { GlassCard } from "../ui/GlassCard";
import { haptics } from "../../motion/Haptics";

export const SleepChartsTab = ({
  analyticsData,
  targetHours = 8,
  selectedRange = "30d",
  onRangeChange,
  isLoading = false,
}) => {
  const [chartMetric, setChartMetric] = useState("duration"); // duration | timing

  const dailyTrends = analyticsData?.dailyTrends || [];
  const correlation = analyticsData?.correlation || {};

  const rangeButtons = [
    { id: "7d", label: "7 Days" },
    { id: "14d", label: "14 Days" },
    { id: "30d", label: "30 Days" },
    { id: "90d", label: "3 Months" },
  ];

  return (
    <div className="space-y-4">
      {/* Chart Control Bar */}
      <GlassCard className="p-3 sm:p-5 bg-white border border-slate-200/90 shadow-2xs space-y-3 rounded-2xl sm:rounded-3xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div>
            <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider text-slate-400 block">
              Sleep & Recovery Trends
            </span>
            <h3 className="text-sm sm:text-lg font-black text-slate-900 tracking-tight">
              Sleep Duration & Consistency
            </h3>
          </div>

          {/* Timeframe Filter Pills */}
          <div className="grid grid-cols-4 sm:flex gap-1 bg-slate-100 p-1 rounded-xl sm:rounded-2xl border border-slate-200/80">
            {rangeButtons.map((rb) => {
              const active = selectedRange === rb.id;
              return (
                <button
                  key={rb.id}
                  type="button"
                  onClick={() => {
                    haptics.tick();
                    onRangeChange(rb.id);
                  }}
                  className={`py-1 sm:py-1.5 px-2 sm:px-3 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-black transition-all cursor-pointer text-center ${
                    active
                      ? "bg-white text-indigo-900 shadow-xs border border-slate-200/60"
                      : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  {rb.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Chart View Mode Switcher */}
        <div className="flex items-center gap-1.5 pt-0.5 border-t border-slate-100">
          <button
            type="button"
            onClick={() => {
              haptics.tick();
              setChartMetric("duration");
            }}
            className={`px-2.5 py-1.5 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
              chartMetric === "duration"
                ? "bg-indigo-50 border border-indigo-200 text-indigo-700 shadow-2xs"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <Moon className="w-3.5 h-3.5" />
            <span>Daily Duration</span>
          </button>
          <button
            type="button"
            onClick={() => {
              haptics.tick();
              setChartMetric("timing");
            }}
            className={`px-2.5 py-1.5 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
              chartMetric === "timing"
                ? "bg-purple-50 border border-purple-200 text-purple-700 shadow-2xs"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Bed & Wake Range</span>
          </button>
        </div>

        {/* Chart Canvas */}
        <div className="h-56 sm:h-72 w-full pt-1">
          {dailyTrends.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-4">
              <Moon className="w-8 h-8 text-slate-300 mb-1" />
              <p className="text-xs font-bold text-slate-500">No sleep records found in this range.</p>
              <span className="text-[11px] text-slate-400">Log your first night's rest above to start tracking trends.</span>
            </div>
          ) : chartMetric === "duration" ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyTrends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis
                  dataKey="date"
                  tickFormatter={(d) => d.slice(5)}
                  tick={{ fontSize: 10, fill: "#64748B", fontWeight: 700 }}
                  axisLine={{ stroke: "#CBD5E1" }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 12]}
                  ticks={[0, 4, 6, 8, 10, 12]}
                  tick={{ fontSize: 10, fill: "#64748B", fontWeight: 700 }}
                  axisLine={false}
                  tickLine={false}
                  unit="h"
                />
                <Tooltip
                  cursor={{ fill: "rgba(99, 102, 241, 0.06)" }}
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="bg-slate-900 text-white p-2.5 rounded-2xl shadow-xl text-xs space-y-1">
                          <p className="text-[10px] font-bold text-indigo-300">{data.date}</p>
                          <p className="text-sm font-black text-white">{data.hours} hours ({data.minutes} mins)</p>
                          <div className="text-[10px] text-slate-300 flex items-center justify-between gap-3 pt-0.5 border-t border-slate-800">
                            <span>Bed: {data.bedtime || "--"}</span>
                            <span>Wake: {data.wakeTime || "--"}</span>
                          </div>
                          {data.hadWorkout && (
                            <p className="text-[10px] font-bold text-emerald-400 flex items-center gap-1">
                              ✓ Completed Workout ({data.workoutVolumeKg} kg vol)
                            </p>
                          )}
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <ReferenceLine
                  y={targetHours}
                  stroke="#84CC16"
                  strokeDasharray="4 4"
                  label={{
                    value: `Goal: ${targetHours}h`,
                    position: "right",
                    fill: "#65A30D",
                    fontSize: 10,
                    fontWeight: "bold",
                  }}
                />
                <Bar dataKey="hours" radius={[6, 6, 2, 2]}>
                  {dailyTrends.map((entry, index) => {
                    const isGoal = entry.hours >= targetHours;
                    return (
                      <Cell
                        key={`cell-${index}`}
                        fill={isGoal ? "#84CC16" : entry.hours >= 6 ? "#6366F1" : "#F59E0B"}
                      />
                    );
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dailyTrends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis
                  dataKey="date"
                  tickFormatter={(d) => d.slice(5)}
                  tick={{ fontSize: 10, fill: "#64748B", fontWeight: 700 }}
                  axisLine={{ stroke: "#CBD5E1" }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 12]}
                  tick={{ fontSize: 10, fill: "#64748B", fontWeight: 700 }}
                  axisLine={false}
                  tickLine={false}
                  unit="h"
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="bg-slate-900 text-white p-2.5 rounded-2xl shadow-xl text-xs space-y-1">
                          <p className="text-[10px] font-bold text-indigo-300">{data.date}</p>
                          <p className="text-sm font-black text-white">{data.hours}h duration</p>
                          <p className="text-[10px] text-slate-300">Schedule: {data.bedtime} → {data.wakeTime}</p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="hours"
                  stroke="#7C3AED"
                  strokeWidth={3}
                  dot={{ r: 3, fill: "#7C3AED" }}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </GlassCard>

      {/* 2. Workout and Recovery Connection Card */}
      <GlassCard className="p-3.5 sm:p-5 bg-gradient-to-br from-indigo-50/70 via-white to-purple-50/70 border border-indigo-200/90 shadow-2xs space-y-3 rounded-2xl sm:rounded-3xl">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-indigo-600/20">
            <Dumbbell className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.5]" />
          </div>
          <div>
            <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider text-indigo-700 block">
              Observed Fitness Patterns
            </span>
            <h3 className="text-sm sm:text-base font-black text-slate-900 tracking-tight">
              Sleep &amp; Workout Performance Connection
            </h3>
          </div>
        </div>

        {/* 2-Column Comparative Metric Bento */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-0.5">
          {/* Tile 1: Sleep before workout days vs rest days */}
          <div className="p-3 sm:p-3.5 rounded-xl sm:rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-1">
            <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider text-slate-400 block">
              Training Day Recovery
            </span>
            <div className="flex items-baseline justify-between">
              <div>
                <span className="text-lg sm:text-xl font-black text-slate-900 tabular-nums">
                  {correlation.avgSleepWorkoutDaysHours || 0}h
                </span>
                <span className="text-xs text-slate-500 font-medium"> on workout days</span>
              </div>
              <div className="text-right">
                <span className="text-xs sm:text-sm font-bold text-slate-600 tabular-nums">
                  {correlation.avgSleepRestDaysHours || 0}h
                </span>
                <span className="text-[9px] sm:text-[10px] text-slate-400 font-medium block">on rest days</span>
              </div>
            </div>
            <p className="text-[10px] sm:text-[11px] text-slate-500 pt-0.5 leading-snug">
              Average sleep duration recorded before days you completed a training session.
            </p>
          </div>

          {/* Tile 2: Volume on High Sleep vs Low Sleep */}
          <div className="p-3 sm:p-3.5 rounded-xl sm:rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-1">
            <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider text-slate-400 block">
              Volume Output Delta
            </span>
            <div className="flex items-baseline justify-between">
              <div>
                <span className="text-lg sm:text-xl font-black text-indigo-700 tabular-nums">
                  {correlation.avgVolumeOnGoodSleepKg ? `${correlation.avgVolumeOnGoodSleepKg} kg` : "--"}
                </span>
                <span className="text-xs text-slate-500 font-medium"> on ≥7.5h sleep</span>
              </div>
              {correlation.volumeDifferencePercent > 0 && (
                <span className="text-[10px] sm:text-xs font-black text-emerald-700 bg-emerald-100 border border-emerald-300 px-2 py-0.5 rounded-full">
                  +{correlation.volumeDifferencePercent}% Vol
                </span>
              )}
            </div>
            <p className="text-[10px] sm:text-[11px] text-slate-500 pt-0.5 leading-snug">
              {correlation.avgVolumeOnLowSleepKg > 0
                ? `Compared to ${correlation.avgVolumeOnLowSleepKg} kg volume average on <7h sleep.`
                : "Compares average volume lifted between well-rested and low-sleep sessions."}
            </p>
          </div>
        </div>

        {/* Observation Summary Banner */}
        <div className="p-3 rounded-2xl bg-white/90 border border-indigo-200 flex items-start gap-2.5 text-xs text-slate-700">
          <Sparkles className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="font-extrabold text-slate-900">{correlation.observationSummary}</p>
            <p className="text-[10px] text-slate-500">
              Correlations reflect your personal logged history and do not constitute clinical or medical guidance.
            </p>
          </div>
        </div>
      </GlassCard>
    </div>
  );
};

export default SleepChartsTab;
