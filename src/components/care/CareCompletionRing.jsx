import React from "react";
import { motion } from "motion/react";
import {
  Flame,
  CheckCheck,
  TrendingUp,
  Sun,
  Moon,
  Droplets,
  Sparkles,
  Bot,
  Calendar,
} from "lucide-react";
import { GlassCard } from "../ui/GlassCard";
import { AnimatedNumber } from "../../motion/AnimatedNumber";

export const CareCompletionRing = ({
  domain = "skin", // "skin" | "hair"
  summary = {},
  streakDays = 0,
  isToday = true,
  onOpenAiBuilder,
  onOpenAssistant,
  onOpenHistory,
}) => {
  const isSkin = domain === "skin";
  const totalScheduled = summary.totalScheduled || 0;
  const totalCompleted = summary.totalCompleted || 0;
  const overallPercent = summary.overallPercent || 0;
  const amTotal = summary.amTotal || 0;
  const amCompleted = summary.amCompleted || 0;
  const amPercent = summary.amPercent || 0;
  const pmTotal = summary.pmTotal || 0;
  const pmCompleted = summary.pmCompleted || 0;
  const pmPercent = summary.pmPercent || 0;
  const washTotal = summary.washTotal || 0;
  const washCompleted = summary.washCompleted || 0;
  const washPercent = summary.washPercent || 0;

  const isAllDone = totalScheduled > 0 && overallPercent >= 100;

  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset =
    circumference - (Math.min(100, overallPercent) / 100) * circumference;

  const pillAccent = isSkin
    ? "bg-purple-50 border-purple-200/80 text-purple-950"
    : "bg-teal-50 border-teal-200/80 text-teal-950";
  const iconAccent = isSkin ? "text-purple-600" : "text-teal-600";
  const doneBadgeAccent = isSkin
    ? "bg-purple-100/80 border-purple-300 text-purple-950"
    : "bg-teal-100/80 border-teal-300 text-teal-950";
  const strokeHex = isAllDone
    ? "#10b981"
    : isSkin
    ? "#7c3aed"
    : "#0d9488";

  return (
    <GlassCard className="relative overflow-hidden p-4 sm:p-5 bg-white/95 border-slate-200/90 rounded-3xl shadow-sm space-y-4">
      <div
        className={`absolute -top-24 -right-24 w-56 h-56 rounded-full blur-3xl pointer-events-none transition-all duration-700 ${
          isAllDone
            ? "bg-emerald-500/20"
            : isSkin
            ? "bg-purple-500/10"
            : "bg-teal-500/10"
        }`}
      />

      {/* Top Row: Badge + Streak + Items Fraction */}
      <div className="flex items-center justify-between gap-2 flex-wrap relative z-10">
        <div className="flex items-center gap-1.5 flex-wrap">
          <div
            className={`flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-black shadow-2xs ${pillAccent}`}
          >
            <TrendingUp className={`w-3.5 h-3.5 ${iconAccent}`} />
            <span>
              {isToday
                ? isSkin
                  ? "Today's Skin Care"
                  : "Today's Hair Care"
                : isSkin
                ? "Daily Skin Score"
                : "Daily Hair Score"}
            </span>
          </div>

          {streakDays > 0 && (
            <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-300/80 text-amber-800 text-xs font-black">
              <Flame className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
              <span>{streakDays}d Streak</span>
            </div>
          )}
        </div>

        <div
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-black tabular-nums shadow-2xs ${doneBadgeAccent}`}
        >
          <CheckCheck className={`w-3.5 h-3.5 ${iconAccent}`} />
          <span>
            {totalCompleted}/{totalScheduled} steps ({overallPercent}%)
          </span>
        </div>
      </div>

      {/* Ring + Breakdown Grid matching TrackerMacroRing */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center pt-0.5 relative z-10">
        {/* Left: Circular Progress Ring */}
        <div className="md:col-span-5 flex items-center gap-4 justify-center md:justify-start">
          <div className="relative w-28 h-28 sm:w-32 sm:h-32 shrink-0 flex items-center justify-center">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
              <circle
                cx="60"
                cy="60"
                r={radius}
                stroke="#f1f5f9"
                strokeWidth="10"
                fill="none"
              />
              <motion.circle
                cx="60"
                cy="60"
                r={radius}
                stroke={strokeHex}
                strokeWidth="10"
                strokeLinecap="round"
                fill="none"
                strokeDasharray={circumference}
                initial={{ strokeDashoffset: circumference }}
                animate={{ strokeDashoffset }}
                transition={{ duration: 0.65, ease: "easeOut" }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-2xl font-black text-slate-900 tabular-nums leading-none">
                <AnimatedNumber value={overallPercent} />%
              </span>
              <span className="text-[10px] font-bold uppercase text-slate-400 mt-1">
                {totalScheduled === 0
                  ? "Rest Day"
                  : isAllDone
                  ? "Complete ✨"
                  : `${Math.max(0, totalScheduled - totalCompleted)} Left`}
              </span>
            </div>
          </div>

          <div className="min-w-0 space-y-1">
            <p className="text-sm font-black text-slate-900 leading-tight">
              {totalScheduled === 0
                ? "Nothing scheduled"
                : isAllDone
                ? "Routine completed!"
                : "Keep building consistency"}
            </p>
            <p className="text-xs text-slate-500 font-medium leading-snug">
              {totalScheduled === 0
                ? "Add a daily routine or generate one with AI."
                : `${totalCompleted} completed${
                    summary.totalSkipped > 0 ? ` · ${summary.totalSkipped} skipped` : ""
                  }`}
            </p>
          </div>
        </div>

        {/* Right: AM / PM / Wash Breakdown Bars */}
        <div className="md:col-span-7 space-y-2.5">
          {/* Morning Bar */}
          <div className="p-2.5 rounded-2xl bg-amber-50/70 border border-amber-200/70 space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-extrabold text-amber-900 flex items-center gap-1.5">
                <Sun className="w-3.5 h-3.5 text-amber-600" />
                {isSkin ? "Morning (AM)" : "Daily Scalp / AM"}
              </span>
              <span className="font-black text-amber-950 tabular-nums">
                {amTotal > 0 ? `${amCompleted}/${amTotal} (${amPercent}%)` : "Not scheduled"}
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-amber-200/60 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${amTotal > 0 ? amPercent : 0}%` }}
                transition={{ duration: 0.4 }}
                className="h-full bg-gradient-to-r from-amber-500 to-orange-400 rounded-full"
              />
            </div>
          </div>

          {/* Night Bar */}
          <div className="p-2.5 rounded-2xl bg-indigo-50/70 border border-indigo-200/70 space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-extrabold text-indigo-900 flex items-center gap-1.5">
                <Moon className="w-3.5 h-3.5 text-indigo-600" />
                Night (PM)
              </span>
              <span className="font-black text-indigo-950 tabular-nums">
                {pmTotal > 0 ? `${pmCompleted}/${pmTotal} (${pmPercent}%)` : "Not scheduled"}
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-indigo-200/60 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${pmTotal > 0 ? pmPercent : 0}%` }}
                transition={{ duration: 0.4 }}
                className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full"
              />
            </div>
          </div>

          {/* Wash Day Bar (for Hair Care when present) */}
          {!isSkin && washTotal > 0 && (
            <div className="p-2.5 rounded-2xl bg-teal-50/80 border border-teal-200/80 space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-extrabold text-teal-900 flex items-center gap-1.5">
                  <Droplets className="w-3.5 h-3.5 text-teal-600" />
                  Wash Day &amp; Weekly
                </span>
                <span className="font-black text-teal-950 tabular-nums">
                  {washCompleted}/{washTotal} ({washPercent}%)
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-teal-200/60 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${washPercent}%` }}
                  transition={{ duration: 0.4 }}
                  className="h-full bg-gradient-to-r from-teal-500 to-emerald-500 rounded-full"
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* App Quick Shortcuts Strip */}
      <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-slate-100 relative z-10">
        <button
          type="button"
          onClick={onOpenAiBuilder}
          className="min-h-[38px] px-2 rounded-xl bg-slate-50 hover:bg-purple-50 border border-slate-200/80 text-[11px] font-black text-slate-700 hover:text-purple-800 flex items-center justify-center gap-1 cursor-pointer transition-colors"
        >
          <Sparkles className={`w-3.5 h-3.5 ${iconAccent} shrink-0`} />
          <span className="truncate">AI Builder</span>
        </button>
        <button
          type="button"
          onClick={onOpenAssistant}
          className="min-h-[38px] px-2 rounded-xl bg-slate-50 hover:bg-indigo-50 border border-slate-200/80 text-[11px] font-black text-slate-700 hover:text-indigo-800 flex items-center justify-center gap-1 cursor-pointer transition-colors"
        >
          <Bot className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
          <span className="truncate">AI Coach</span>
        </button>
        <button
          type="button"
          onClick={onOpenHistory}
          className="min-h-[38px] px-2 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200/80 text-[11px] font-black text-slate-700 hover:text-emerald-800 flex items-center justify-center gap-1 cursor-pointer transition-colors"
        >
          <Calendar className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          <span className="truncate">Calendar</span>
        </button>
      </div>
    </GlassCard>
  );
};

export default CareCompletionRing;
