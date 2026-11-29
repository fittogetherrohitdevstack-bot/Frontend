import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Moon,
  Sun,
  Clock,
  Sparkles,
  Zap,
  Flame,
  Plus,
  Info,
  Calendar,
  CheckCircle2,
  TrendingUp,
  Smile,
  ShieldCheck,
  ChevronRight,
  ArrowRight,
} from "lucide-react";
import { GlassCard } from "../ui/GlassCard";
import { Button } from "../ui/Button";
import { haptics } from "../../motion/Haptics";
import AnimatedNumber from "../../motion/AnimatedNumber";

export const SleepDashboardHero = ({
  dashboardData,
  onOpenLogModal,
  onOpenReadinessInfo,
}) => {
  const {
    lastNight,
    todayNaps = [],
    weeklyStats = {},
    readiness = {},
    targetHours = 8,
    targetMinutes = 480,
    hasLoggedToday = false,
  } = dashboardData || {};

  const nightMinutes = lastNight?.durationMinutes || 0;
  const napMinutes = todayNaps.reduce((acc, n) => acc + (n.durationMinutes || 0), 0);
  const totalSleepMinutes = nightMinutes + napMinutes;

  const totalSleepHours = (totalSleepMinutes / 60).toFixed(1);
  const percentOfTarget = targetMinutes > 0 ? Math.min(150, Math.round((totalSleepMinutes / targetMinutes) * 100)) : 0;

  // Format bedtime and wakeTime strings cleanly
  const formatTimeStr = (iso) => {
    if (!iso) return "--:--";
    try {
      const dt = new Date(iso);
      return dt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    } catch (_) {
      return "--:--";
    }
  };

  const bedtimeDisplay = formatTimeStr(lastNight?.bedtime);
  const wakeTimeDisplay = formatTimeStr(lastNight?.wakeTime);

  const feelingEmojis = {
    exhausted: "😫",
    tired: "🥱",
    normal: "🙂",
    refreshed: "🌿",
    energized: "⚡",
  };

  return (
    <div className="space-y-4">
      {/* 1. Celestial Night Hero Surface Card */}
      <GlassCard
        glow="violet"
        className="relative overflow-hidden p-4 sm:p-7 bg-gradient-to-br from-indigo-950 via-slate-900 to-slate-950 text-white rounded-3xl shadow-xl border border-indigo-900/60"
      >
        {/* Soft Ambient Starlight Blobs */}
        <div className="absolute top-0 right-0 w-80 h-80 rounded-full bg-indigo-500/20 blur-[100px] pointer-events-none" />
        <div className="absolute -bottom-20 left-10 w-72 h-72 rounded-full bg-purple-500/15 blur-[90px] pointer-events-none" />

        <div className="relative z-10 space-y-5">
          {/* Top Pill & Action Row */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-xs font-black uppercase tracking-wider text-indigo-200">
              <Moon className="w-3.5 h-3.5 text-indigo-400 stroke-[2.5]" />
              <span>Night Recovery &amp; Sleep</span>
            </div>

            <button
              type="button"
              onClick={() => {
                haptics.selection();
                onOpenLogModal();
              }}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-indigo-500 via-purple-500 to-indigo-600 text-white text-xs font-black shadow-lg shadow-purple-600/30 hover:opacity-95 active:scale-98 transition-all cursor-pointer flex items-center gap-1.5 border border-indigo-400/30"
            >
              <Plus className="w-3.5 h-3.5 stroke-[3]" />
              <span>{hasLoggedToday ? "Log Another / Nap" : "Log Last Night"}</span>
            </button>
          </div>

          {/* Main Metric Display & Visual Ring */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pt-1">
            <div className="space-y-2">
              <span className="text-xs font-bold text-indigo-300 uppercase tracking-wider block">
                {lastNight ? "Last Night's Sleep" : "No Sleep Logged Yet for Today"}
              </span>

              <div className="flex items-baseline gap-2">
                <span className="text-4xl sm:text-5xl font-black text-white tracking-tight tabular-nums">
                  {totalSleepMinutes > 0 ? (
                    <>
                      {Math.floor(totalSleepMinutes / 60)}h {totalSleepMinutes % 60}m
                    </>
                  ) : (
                    "0h 0m"
                  )}
                </span>
                <span className="text-xs font-bold text-indigo-300">
                  / {targetHours}h goal ({percentOfTarget}%)
                </span>
              </div>

              {/* Bedtime & Wake Time Flow */}
              <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white/10 border border-white/10">
                  <Moon className="w-3 h-3 text-indigo-300" />
                  <span className="text-slate-300 font-medium">Bed:</span>
                  <span className="font-black text-white">{bedtimeDisplay}</span>
                </div>
                <span className="text-indigo-400 font-bold">→</span>
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white/10 border border-white/10">
                  <Sun className="w-3 h-3 text-amber-400" />
                  <span className="text-slate-300 font-medium">Wake:</span>
                  <span className="font-black text-white">{wakeTimeDisplay}</span>
                </div>

                {lastNight?.morningFeeling && (
                  <span className="px-2.5 py-1 rounded-xl bg-indigo-500/20 border border-indigo-400/30 font-black text-indigo-200 capitalize flex items-center gap-1">
                    <span>{feelingEmojis[lastNight.morningFeeling] || "🙂"}</span>
                    <span>{lastNight.morningFeeling}</span>
                  </span>
                )}
              </div>
            </div>

            {/* Circular Recovery / Readiness Gauge */}
            <div className="flex items-center gap-4 bg-white/5 border border-white/10 p-3.5 sm:p-4 rounded-2xl backdrop-blur-md w-full sm:w-auto shrink-0 justify-between sm:justify-start">
              <div className="relative w-16 h-16 sm:w-18 sm:h-18 flex items-center justify-center">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                  <path
                    className="text-white/15"
                    strokeWidth="3.5"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                  <path
                    className="text-emerald-400 transition-all duration-1000 ease-out"
                    strokeDasharray={`${readiness.score || 0}, 100`}
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-lg sm:text-xl font-black text-white leading-none">
                    {readiness.score || 0}
                  </span>
                  <span className="text-[9px] font-bold text-slate-400 leading-none mt-0.5">SCORE</span>
                </div>
              </div>

              <div>
                <button
                  type="button"
                  onClick={onOpenReadinessInfo}
                  className="text-[10px] font-black uppercase tracking-wider text-emerald-400 hover:text-emerald-300 flex items-center gap-1 cursor-pointer"
                >
                  <span>Daily Readiness</span>
                  <Info className="w-3 h-3" />
                </button>
                <h4 className="text-sm font-black text-white tracking-tight mt-0.5">
                  {readiness.status || "Moderate Recovery"}
                </h4>
                <p className="text-[11px] text-slate-300 font-medium max-w-[170px] leading-snug mt-0.5 line-clamp-2">
                  {readiness.advice || "Adequate sleep logged."}
                </p>
              </div>
            </div>
          </div>

          {/* Daytime Naps strip if logged */}
          {todayNaps.length > 0 && (
            <div className="pt-3 border-t border-white/10 flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-amber-300 flex items-center gap-1">
                <Zap className="w-3.5 h-3.5 fill-amber-400 text-amber-400" /> Daytime Naps ({todayNaps.length}):
              </span>
              {todayNaps.map((nap, idx) => (
                <span
                  key={nap._id || idx}
                  className="text-xs font-black bg-white/10 px-2.5 py-1 rounded-xl border border-white/15 text-slate-200"
                >
                  +{nap.durationMinutes}m ({formatTimeStr(nap.bedtime)} – {formatTimeStr(nap.wakeTime)})
                </span>
              ))}
            </div>
          )}
        </div>
      </GlassCard>

      {/* 2. Key Weekly Sleep Vital Stat Tiles (3-Column Mobile Bento) */}
      <div className="grid grid-cols-3 gap-2 sm:gap-4">
        {/* Weekly Avg */}
        <div className="p-3 sm:p-4 rounded-2xl bg-white border border-slate-200/90 shadow-2xs">
          <span className="text-[10px] sm:text-xs font-black uppercase tracking-wider text-slate-400 block truncate">
            7d Average
          </span>
          <div className="text-lg sm:text-2xl font-black text-slate-900 mt-0.5 tabular-nums">
            {weeklyStats.averageHours || 0}h
          </div>
          <span className="text-[10px] sm:text-xs text-slate-500 font-medium truncate block">
            {weeklyStats.daysLogged || 0}/7 days
          </span>
        </div>

        {/* Consistency */}
        <div className="p-3 sm:p-4 rounded-2xl bg-white border border-slate-200/90 shadow-2xs">
          <span className="text-[10px] sm:text-xs font-black uppercase tracking-wider text-slate-400 block truncate">
            Rhythm
          </span>
          <div className="text-base sm:text-xl font-black text-indigo-700 mt-0.5 truncate">
            {weeklyStats.bedtimeConsistency || "Optimal"}
          </div>
          <span className="text-[10px] sm:text-xs text-slate-500 font-medium truncate block">
            Bedtime rhythm
          </span>
        </div>

        {/* Goal Adherence */}
        <div className="p-3 sm:p-4 rounded-2xl bg-white border border-slate-200/90 shadow-2xs">
          <span className="text-[10px] sm:text-xs font-black uppercase tracking-wider text-slate-400 block truncate">
            Goal Hit
          </span>
          <div className="text-lg sm:text-2xl font-black text-emerald-700 mt-0.5 tabular-nums">
            {weeklyStats.weeklyGoalHitDays || 0} / 7
          </div>
          <span className="text-[10px] sm:text-xs text-slate-500 font-medium truncate block">
            ≥ {targetHours}h / night
          </span>
        </div>
      </div>
    </div>
  );
};

export default SleepDashboardHero;
