import React from "react";
import { motion } from "motion/react";
import {
  Dumbbell,
  Flame,
  Trophy,
  Snowflake,
  TrendingUp,
  Activity,
  CheckCircle2,
} from "lucide-react";
import { haptics } from "../../motion/Haptics";
import AnimatedNumber from "../../motion/AnimatedNumber";

export const ProfileStatsStrip = ({
  user,
  workoutStats,
  onActivateFreeze,
  isFreezeLoading = false,
}) => {
  const currentStreak = user?.currentStreak || 0;
  const longestStreak = user?.longestStreak || 0;
  const freezeAvailable = Boolean(user?.streakFreeze?.available);

  const completedSessions = workoutStats?.completedSessionsCount || workoutStats?.totalWorkouts || 0;
  const totalVolumeKg = workoutStats?.totalVolumeKg || 0;

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
      {/* 1. Workouts Logged */}
      <div className="p-3 sm:p-4 rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 shadow-2xs space-y-1 relative overflow-hidden">
        <div className="flex items-center justify-between">
          <span className="text-[10px] sm:text-xs font-black uppercase tracking-wider text-slate-400">
            Workouts
          </span>
          <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center shrink-0">
            <Dumbbell className="w-3 h-3 sm:w-3.5 sm:h-3.5 stroke-[2.5]" />
          </div>
        </div>
        <div className="text-lg sm:text-2xl font-black text-slate-900 tabular-nums">
          <AnimatedNumber value={completedSessions} />
        </div>
        <p className="text-[10px] sm:text-[11px] text-slate-500 font-medium truncate">
          Completed sessions
        </p>
      </div>

      {/* 2. Streak & Best */}
      <div className="p-3 sm:p-4 rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 shadow-2xs space-y-1 relative overflow-hidden">
        <div className="flex items-center justify-between">
          <span className="text-[10px] sm:text-xs font-black uppercase tracking-wider text-slate-400">
            Streak
          </span>
          <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Flame className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-amber-500 text-amber-500" />
          </div>
        </div>
        <div className="flex items-baseline gap-1.5 flex-wrap">
          <div className="text-lg sm:text-2xl font-black text-slate-900 tabular-nums">
            <AnimatedNumber value={currentStreak} />d
          </div>
          <span className="text-[10px] sm:text-xs font-bold text-slate-400">
            / Best: {longestStreak}d
          </span>
        </div>
        <p className="text-[10px] sm:text-[11px] text-slate-500 font-medium truncate">
          Daily habit consistency
        </p>
      </div>

      {/* 3. Total Volume Lifted */}
      <div className="p-3 sm:p-4 rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 shadow-2xs space-y-1 relative overflow-hidden">
        <div className="flex items-center justify-between">
          <span className="text-[10px] sm:text-xs font-black uppercase tracking-wider text-slate-400">
            Total Tonnage
          </span>
          <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-xl bg-lime-50 text-lime-700 flex items-center justify-center shrink-0">
            <TrendingUp className="w-3 h-3 sm:w-3.5 sm:h-3.5 stroke-[2.5]" />
          </div>
        </div>
        <div className="text-lg sm:text-2xl font-black text-slate-900 tabular-nums truncate">
          {totalVolumeKg >= 1000
            ? `${(totalVolumeKg / 1000).toFixed(1)}k kg`
            : `${Math.round(totalVolumeKg).toLocaleString()} kg`}
        </div>
        <p className="text-[10px] sm:text-[11px] text-slate-500 font-medium truncate">
          Cumulative weight moved
        </p>
      </div>

      {/* 4. Streak Freeze Shield */}
      <div className="p-3 sm:p-4 rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 shadow-2xs space-y-1 relative overflow-hidden flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <span className="text-[10px] sm:text-xs font-black uppercase tracking-wider text-slate-400">
            Streak Shield
          </span>
          <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-xl bg-cyan-50 text-cyan-700 flex items-center justify-center shrink-0">
            <Snowflake className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
          </div>
        </div>

        <div className="flex items-center justify-between gap-1 pt-0.5">
          <span className={`text-[10px] sm:text-[11px] font-black px-2 py-0.5 rounded-full shrink-0 ${
            freezeAvailable
              ? "bg-cyan-100 text-cyan-800 border border-cyan-200"
              : "bg-slate-100 text-slate-500 border border-slate-200"
          }`}>
            {freezeAvailable ? "Shield Ready" : "Used"}
          </span>

          {freezeAvailable && (
            <button
              type="button"
              disabled={isFreezeLoading}
              onClick={() => {
                haptics.tick();
                onActivateFreeze();
              }}
              className="text-[9px] sm:text-[10px] font-black bg-cyan-600 hover:bg-cyan-700 text-white px-2 py-0.5 rounded-lg shadow-xs cursor-pointer active:scale-95 transition-all shrink-0"
            >
              Protect
            </button>
          )}
        </div>
        <p className="text-[10px] text-slate-400 font-medium truncate">
          1 weekly freeze safeguard
        </p>
      </div>
    </div>
  );
};
