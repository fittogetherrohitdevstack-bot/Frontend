import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { GlassCard } from "../ui/GlassCard";
import { Skeleton } from "../ui/Skeleton";
import {
  Flame,
  Trophy,
  CheckCircle2,
  Sun,
  Moon,
  Droplets,
  AlertTriangle,
  TrendingUp,
  Info,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

export const CareProgressInsightsView = ({ domain = "skin", apiClient }) => {
  const [chartWindow, setChartWindow] = useState("weekly");
  const isSkin = domain === "skin";

  const { data, isLoading } = useQuery({
    queryKey: [`${domain}-analytics`],
    queryFn: async () => {
      const res = await apiClient.getAnalytics();
      return res.data?.data;
    },
    staleTime: 30000,
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-28 w-full rounded-3xl" />
        <Skeleton className="h-64 w-full rounded-3xl" />
      </div>
    );
  }

  const stats = data || {};
  const chartData =
    (chartWindow === "weekly" ? stats.weeklyChart : stats.monthlyChart) || [];
  const accentStroke = isSkin ? "#7c3aed" : "#0d9488";
  const accentFill = isSkin ? "#ddd6fe" : "#99f6e4";

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <GlassCard className="p-3.5 rounded-3xl bg-white/95 border-slate-200/90">
          <div
            className={`flex items-center gap-1.5 text-[10px] font-black uppercase ${
              isSkin ? "text-purple-700" : "text-teal-700"
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" /> Today
          </div>
          <p className="text-xl sm:text-2xl font-black text-slate-900 mt-1 tabular-nums">
            {stats.todayCompletionPercent ?? 0}%
          </p>
          <span className="text-[10px] font-bold text-slate-500">Completion score</span>
        </GlassCard>

        <GlassCard className="p-3.5 rounded-3xl bg-white/95 border-slate-200/90">
          <div className="flex items-center gap-1.5 text-[10px] font-black uppercase text-orange-600">
            <Flame className="w-3.5 h-3.5" /> Current Streak
          </div>
          <p className="text-xl sm:text-2xl font-black text-slate-900 mt-1 tabular-nums">
            {stats.currentStreak ?? 0}d
          </p>
          <span className="text-[10px] font-bold text-slate-500">Scheduled days</span>
        </GlassCard>

        <GlassCard className="p-3.5 rounded-3xl bg-white/95 border-slate-200/90">
          <div className="flex items-center gap-1.5 text-[10px] font-black uppercase text-amber-600">
            <Trophy className="w-3.5 h-3.5" /> Best Streak
          </div>
          <p className="text-xl sm:text-2xl font-black text-slate-900 mt-1 tabular-nums">
            {stats.bestStreak ?? 0}d
          </p>
          <span className="text-[10px] font-bold text-slate-500">All-time best</span>
        </GlassCard>

        <GlassCard className="p-3.5 rounded-3xl bg-white/95 border-slate-200/90">
          <div className="flex items-center gap-1.5 text-[10px] font-black uppercase text-emerald-600">
            <CheckCircle2 className="w-3.5 h-3.5" /> Steps Done
          </div>
          <p className="text-xl sm:text-2xl font-black text-slate-900 mt-1 tabular-nums">
            {stats.totalCompletedSteps ?? 0}
          </p>
          <span className="text-[10px] font-bold text-slate-500">Last 90 days</span>
        </GlassCard>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
          <span className="text-[10px] font-black uppercase text-slate-500 block">
            7-Day Rate
          </span>
          <span className="text-base font-black text-slate-900 tabular-nums mt-0.5 block">
            {stats.weeklyCompletionRate !== null && stats.weeklyCompletionRate !== undefined
              ? `${stats.weeklyCompletionRate}%`
              : "—"}
          </span>
        </div>

        <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
          <span className="text-[10px] font-black uppercase text-slate-500 block">
            30-Day Rate
          </span>
          <span className="text-base font-black text-slate-900 tabular-nums mt-0.5 block">
            {stats.monthlyCompletionRate !== null && stats.monthlyCompletionRate !== undefined
              ? `${stats.monthlyCompletionRate}%`
              : "—"}
          </span>
        </div>

        <div className="p-3 rounded-2xl bg-amber-50/70 border border-amber-200/70">
          <span className="text-[10px] font-black uppercase text-amber-800 flex items-center gap-1">
            <Sun className="w-3 h-3" /> Morning Rate
          </span>
          <span className="text-base font-black text-amber-950 tabular-nums mt-0.5 block">
            {stats.morningConsistency !== null && stats.morningConsistency !== undefined
              ? `${stats.morningConsistency}%`
              : "—"}
          </span>
        </div>

        {isSkin ? (
          <div className="p-3 rounded-2xl bg-indigo-50/70 border border-indigo-200/70">
            <span className="text-[10px] font-black uppercase text-indigo-800 flex items-center gap-1">
              <Moon className="w-3 h-3" /> Night Rate
            </span>
            <span className="text-base font-black text-indigo-950 tabular-nums mt-0.5 block">
              {stats.nightConsistency !== null && stats.nightConsistency !== undefined
                ? `${stats.nightConsistency}%`
                : "—"}
            </span>
          </div>
        ) : (
          <div className="p-3 rounded-2xl bg-teal-50/70 border border-teal-200/70">
            <span className="text-[10px] font-black uppercase text-teal-800 flex items-center gap-1">
              <Droplets className="w-3 h-3" /> Wash / Weekly
            </span>
            <span className="text-base font-black text-teal-950 tabular-nums mt-0.5 block">
              {stats.washConsistency !== null && stats.washConsistency !== undefined
                ? `${stats.washConsistency}%`
                : "—"}
            </span>
          </div>
        )}
      </div>

      {!stats.hasSufficientHistory && (
        <div className="p-3 rounded-2xl bg-purple-50/80 border border-purple-200/80 flex items-start gap-2 text-xs text-purple-950">
          <Info className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
          <p className="font-medium leading-snug">
            Track at least <strong>3 scheduled days</strong> for richer weekly &amp; monthly trends.
            Unscheduled days never penalize your streak.
          </p>
        </div>
      )}

      <GlassCard className="p-4 sm:p-5 rounded-3xl bg-white/95 border-slate-200/90 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm sm:text-base font-black text-slate-900">
              Consistency Trend
            </h3>
            <p className="text-[11px] font-medium text-slate-500">
              Scheduled daily completion percentage
            </p>
          </div>

          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setChartWindow("weekly")}
              className={`px-3 py-1 rounded-lg text-xs font-black cursor-pointer ${
                chartWindow === "weekly"
                  ? "bg-white text-slate-900 shadow-2xs"
                  : "text-slate-600"
              }`}
            >
              7 Days
            </button>
            <button
              type="button"
              onClick={() => setChartWindow("monthly")}
              className={`px-3 py-1 rounded-lg text-xs font-black cursor-pointer ${
                chartWindow === "monthly"
                  ? "bg-white text-slate-900 shadow-2xs"
                  : "text-slate-600"
              }`}
            >
              30 Days
            </button>
          </div>
        </div>

        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            {chartWindow === "weekly" ? (
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#64748b" }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: "#64748b" }} />
                <Tooltip
                  formatter={(val) => (val === null ? ["Not scheduled", ""] : [`${val}%`, "Score"])}
                />
                <Bar dataKey="overallPercent" fill={accentStroke} radius={[6, 6, 0, 0]} />
              </BarChart>
            ) : (
              <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#64748b" }} interval={4} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: "#64748b" }} />
                <Tooltip
                  formatter={(val) => (val === null ? ["Not scheduled", ""] : [`${val}%`, "Score"])}
                />
                <Area
                  type="monotone"
                  dataKey="overallPercent"
                  stroke={accentStroke}
                  fill={accentFill}
                  connectNulls={false}
                />
              </AreaChart>
            )}
          </ResponsiveContainer>
        </div>
      </GlassCard>

      <GlassCard className="p-4 sm:p-5 rounded-3xl bg-white/95 border-slate-200/90 space-y-2.5">
        <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
          <AlertTriangle className="w-4 h-4 text-amber-500" /> Most Frequently Missed Steps
        </h3>
        {(stats.mostMissedSteps || []).length === 0 ? (
          <p className="text-xs text-slate-500">
            No missed {isSkin ? "skincare" : "hair care"} steps recorded on historical days yet.
          </p>
        ) : (
          <div className="space-y-1.5">
            {stats.mostMissedSteps.map((m, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between px-3 py-2 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs"
              >
                <span className="font-bold text-slate-800 truncate">{m.label}</span>
                <span className="font-black text-rose-700 bg-rose-50 px-2 py-0.5 rounded-lg border border-rose-200 shrink-0">
                  {m.missedCount}× missed
                </span>
              </div>
            ))}
          </div>
        )}
      </GlassCard>
    </div>
  );
};

export default CareProgressInsightsView;
