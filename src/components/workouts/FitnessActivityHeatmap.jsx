import React, { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { workoutApi } from "../../api/endpoints";
import { GlassCard } from "../ui/GlassCard";
import { Skeleton } from "../ui/Skeleton";
import {
  Calendar,
  Flame,
  Trophy,
  Dumbbell,
  Clock,
  Layers,
  ChevronLeft,
  ChevronRight,
  Info,
  Sparkles,
  Coffee,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { haptics } from "../../motion/Haptics";

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAY_LABELS = ["Mon", "", "Wed", "", "Fri", "", ""];

export const FitnessActivityHeatmap = () => {
  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState(String(currentYear));
  const [selectedDay, setSelectedDay] = useState(null);

  // Fetch heatmap data from backend
  const { data: resData, isLoading, isError } = useQuery({
    queryKey: ["workout-activity-heatmap", selectedYear],
    queryFn: async () => {
      const res = await workoutApi.getActivityHeatmap({ year: selectedYear });
      return res.data?.data;
    },
  });

  const days = resData?.days || [];
  const stats = resData?.stats || {};

  // Group days into 52/53 columns of 7 days (Monday to Sunday)
  const calendarGrid = useMemo(() => {
    if (!days || days.length === 0) return [];

    const weeks = [];
    let currentWeek = [];

    // Find the weekday of the first day (0 = Sunday, 1 = Monday, ..., 6 = Saturday)
    // Convert to ISO weekday (0 = Monday, ..., 6 = Sunday)
    const firstDate = new Date(days[0].date);
    let startDayOfWeek = firstDate.getUTCDay();
    startDayOfWeek = startDayOfWeek === 0 ? 6 : startDayOfWeek - 1; // 0 for Mon, 6 for Sun

    // Pad initial days of first week if not starting on Monday
    for (let i = 0; i < startDayOfWeek; i++) {
      currentWeek.push(null);
    }

    days.forEach((day) => {
      currentWeek.push(day);
      if (currentWeek.length === 7) {
        weeks.push(currentWeek);
        currentWeek = [];
      }
    });

    if (currentWeek.length > 0) {
      while (currentWeek.length < 7) {
        currentWeek.push(null);
      }
      weeks.push(currentWeek);
    }

    return weeks;
  }, [days]);

  // Determine month header positions
  const monthLabels = useMemo(() => {
    if (calendarGrid.length === 0) return [];
    const labels = [];
    let lastMonth = -1;

    calendarGrid.forEach((week, weekIndex) => {
      // Find first non-null day in this week
      const firstDay = week.find((d) => d !== null);
      if (firstDay) {
        const month = Number(firstDay.date.split("-")[1]) - 1;
        if (month !== lastMonth) {
          labels.push({ weekIndex, name: MONTH_NAMES[month] });
          lastMonth = month;
        }
      }
    });

    return labels;
  }, [calendarGrid]);

  // Cell color based on activity level
  const getCellColor = (day) => {
    if (!day) return "transparent";
    if (day.status === "rest" || day.isRest) {
      return "bg-sky-200 border-sky-300"; // Light sky tint for honored rest day
    }
    switch (day.level) {
      case 1:
        return "bg-purple-200 hover:bg-purple-300 border-purple-300/60";
      case 2:
        return "bg-purple-400 hover:bg-purple-500 border-purple-500/60";
      case 3:
        return "bg-purple-600 hover:bg-purple-700 border-purple-700/60";
      case 4:
        return "bg-lime-500 hover:bg-lime-600 border-lime-600/70";
      default:
        return "bg-slate-100 hover:bg-slate-200 border-slate-200/50";
    }
  };

  const activeDayDetail = selectedDay || days[days.length - 1];

  return (
    <div className="space-y-4">
      {/* Activity Heatmap Header & Year Filter */}
      <GlassCard className="p-3.5 sm:p-5 bg-white/95 border-slate-200 shadow-sm space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-black text-slate-900 tracking-tight flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-purple-600" /> Fitness Activity Heatmap
            </h3>
            <p className="text-xs text-slate-500">
              Daily training consistency, frequency, and progressive overloading volume
            </p>
          </div>

          {/* Year Switcher */}
          <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200 w-full sm:w-auto">
            {["trailing", String(currentYear), String(currentYear - 1)].map((yr) => {
              const label = yr === "trailing" ? "Last 365 Days" : yr;
              const isActive = selectedYear === yr;
              return (
                <button
                  key={yr}
                  type="button"
                  onClick={() => {
                    haptics.tick();
                    setSelectedYear(yr);
                    setSelectedDay(null);
                  }}
                  className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                    isActive
                      ? "bg-purple-600 text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 5 KPI Stat Badges */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1">
          {/* Current Streak */}
          <div className="p-3 rounded-2xl bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200/80 shadow-2xs">
            <div className="flex items-center justify-between text-amber-600">
              <span className="text-[10px] uppercase font-black tracking-wider text-amber-800">
                Current Streak
              </span>
              <Flame className="w-3.5 h-3.5 fill-current animate-bounce" />
            </div>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-xl sm:text-2xl font-black text-slate-900">
                {stats.currentStreak || 0}
              </span>
              <span className="text-xs font-bold text-slate-500">days</span>
            </div>
          </div>

          {/* Longest Streak */}
          <div className="p-3 rounded-2xl bg-gradient-to-br from-purple-50 to-indigo-50 border border-purple-200/80 shadow-2xs">
            <div className="flex items-center justify-between text-purple-600">
              <span className="text-[10px] uppercase font-black tracking-wider text-purple-800">
                Longest Streak
              </span>
              <Trophy className="w-3.5 h-3.5" />
            </div>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-xl sm:text-2xl font-black text-slate-900">
                {stats.longestStreak || 0}
              </span>
              <span className="text-xs font-bold text-slate-500">days</span>
            </div>
          </div>

          {/* Total Workouts */}
          <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 shadow-2xs">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-[10px] uppercase font-black tracking-wider text-slate-400">
                Workouts
              </span>
              <Dumbbell className="w-3.5 h-3.5 text-purple-600" />
            </div>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-xl sm:text-2xl font-black text-slate-900">
                {stats.totalWorkouts || 0}
              </span>
              <span className="text-xs font-bold text-slate-500">logged</span>
            </div>
          </div>

          {/* Total Active Days */}
          <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 shadow-2xs">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-[10px] uppercase font-black tracking-wider text-slate-400">
                Active Days
              </span>
              <Calendar className="w-3.5 h-3.5 text-emerald-600" />
            </div>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-xl sm:text-2xl font-black text-slate-900">
                {stats.totalActiveDays || 0}
              </span>
              <span className="text-xs font-bold text-slate-500">days</span>
            </div>
          </div>

          {/* Total Volume */}
          <div className="col-span-2 sm:col-span-1 p-3 rounded-2xl bg-slate-50 border border-slate-200 shadow-2xs">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-[10px] uppercase font-black tracking-wider text-slate-400">
                Year Volume
              </span>
              <Layers className="w-3.5 h-3.5 text-cyan-600" />
            </div>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-xl sm:text-2xl font-black text-slate-900">
                {stats.totalVolumeKg ? `${Math.round(stats.totalVolumeKg / 1000)}k` : "0"}
              </span>
              <span className="text-xs font-bold text-slate-500">kg</span>
            </div>
          </div>
        </div>
      </GlassCard>

      {/* Main Heatmap Grid Card */}
      <GlassCard className="p-4 sm:p-6 bg-white/95 border-slate-200 shadow-sm space-y-4">
        {isLoading ? (
          <div className="h-44 w-full flex items-center justify-center">
            <Skeleton className="h-36 w-full rounded-2xl" />
          </div>
        ) : (
          <div className="space-y-2">
            {/* Horizontal Scroll Wrapper for Calendar Matrix */}
            <div className="overflow-x-auto pb-2 pt-1 scrollbar-thin">
              <div className="min-w-[760px]">
                {/* Month Label Row */}
                <div className="flex text-[10px] font-black text-slate-400 mb-1 pl-7">
                  {monthLabels.map((ml, idx) => (
                    <div
                      key={idx}
                      style={{
                        marginLeft: idx === 0 ? `${ml.weekIndex * 14}px` : undefined,
                        width: "60px",
                      }}
                      className="truncate"
                    >
                      {ml.name}
                    </div>
                  ))}
                </div>

                {/* Days Grid with Weekday Labels */}
                <div className="flex gap-1.5 items-start">
                  {/* Left Weekday Labels (Mon, Wed, Fri) */}
                  <div className="flex flex-col gap-1 text-[9px] font-bold text-slate-400 pt-0.5 select-none w-5">
                    {DAY_LABELS.map((label, idx) => (
                      <span key={idx} className="h-3 leading-3">
                        {label}
                      </span>
                    ))}
                  </div>

                  {/* 52 Columns of 7 Days */}
                  <div className="flex gap-1">
                    {calendarGrid.map((week, weekIdx) => (
                      <div key={weekIdx} className="flex flex-col gap-1">
                        {week.map((day, dayIdx) => {
                          if (!day) {
                            return <div key={dayIdx} className="w-3 h-3 rounded-xs opacity-0" />;
                          }

                          const isSelected = selectedDay?.date === day.date;
                          return (
                            <button
                              key={day.date}
                              type="button"
                              onClick={() => {
                                haptics.tick();
                                setSelectedDay(day);
                              }}
                              className={`w-3 h-3 rounded-xs border transition-all cursor-pointer ${getCellColor(
                                day
                              )} ${
                                isSelected
                                  ? "ring-2 ring-purple-600 ring-offset-1 scale-125 z-10"
                                  : ""
                              }`}
                              title={`${day.date}: ${
                                day.workoutName ||
                                (day.status === "completed"
                                  ? "Workout"
                                  : day.status === "rest"
                                  ? "Rest Day"
                                  : "No Activity")
                              }`}
                            />
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Intensity Legend & Instructions */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs text-slate-500">
              <span className="text-[11px] font-bold">
                Tap any cell to inspect workout details for that day
              </span>

              <div className="flex items-center gap-2">
                <span className="text-[10px] uppercase font-bold text-slate-400">Less</span>
                <span className="w-3 h-3 rounded-xs bg-slate-100 border border-slate-200" title="0 sets" />
                <span className="w-3 h-3 rounded-xs bg-purple-200 border border-purple-300" title="Light" />
                <span className="w-3 h-3 rounded-xs bg-purple-400 border border-purple-500" title="Moderate" />
                <span className="w-3 h-3 rounded-xs bg-purple-600 border border-purple-700" title="Strong" />
                <span className="w-3 h-3 rounded-xs bg-lime-500 border border-lime-600" title="Intense" />
                <span className="text-[10px] uppercase font-bold text-slate-400">More</span>
                <div className="border-l border-slate-200 pl-2 flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-xs bg-sky-200 border border-sky-300" />
                  <span className="text-[10px] font-bold text-sky-800">Rest</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Selected Day Inspector Panel */}
        <AnimatePresence mode="wait">
          {activeDayDetail && (
            <motion.div
              key={activeDayDetail.date}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              className="p-4 rounded-2xl bg-purple-50/70 border border-purple-200/80 space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div
                    className={`w-7 h-7 rounded-xl flex items-center justify-center ${
                      activeDayDetail.status === "completed"
                        ? "bg-purple-600 text-white"
                        : activeDayDetail.status === "rest"
                        ? "bg-sky-500 text-white"
                        : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {activeDayDetail.status === "completed" ? (
                      <Dumbbell className="w-3.5 h-3.5" />
                    ) : activeDayDetail.status === "rest" ? (
                      <Coffee className="w-3.5 h-3.5" />
                    ) : (
                      <Calendar className="w-3.5 h-3.5" />
                    )}
                  </div>
                  <div>
                    <h4 className="font-black text-slate-900 text-sm">
                      {activeDayDetail.date}
                    </h4>
                    <span className="text-[11px] font-bold text-purple-700">
                      {activeDayDetail.workoutName ||
                        (activeDayDetail.status === "completed"
                          ? "Completed Workout"
                          : activeDayDetail.status === "rest"
                          ? "Rest Day Honored"
                          : "No activity recorded")}
                    </span>
                  </div>
                </div>

                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                    activeDayDetail.status === "completed"
                      ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                      : activeDayDetail.status === "rest"
                      ? "bg-sky-100 text-sky-800 border border-sky-200"
                      : "bg-slate-200 text-slate-700"
                  }`}
                >
                  {activeDayDetail.status === "completed"
                    ? "Active Session"
                    : activeDayDetail.status === "rest"
                    ? "Rest Day"
                    : "Rest / Off"}
                </span>
              </div>

              {activeDayDetail.status === "completed" ? (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-xs">
                  <div className="p-2.5 rounded-xl bg-white border border-purple-100">
                    <span className="text-[10px] text-slate-400 font-bold block">Duration</span>
                    <strong className="text-slate-900 font-black">
                      {activeDayDetail.durationMinutes} mins
                    </strong>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white border border-purple-100">
                    <span className="text-[10px] text-slate-400 font-bold block">Total Volume</span>
                    <strong className="text-slate-900 font-black">
                      {activeDayDetail.totalVolumeKg.toLocaleString()} kg
                    </strong>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white border border-purple-100">
                    <span className="text-[10px] text-slate-400 font-bold block">Completed Sets</span>
                    <strong className="text-purple-700 font-black">
                      {activeDayDetail.setsCount} sets
                    </strong>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white border border-purple-100">
                    <span className="text-[10px] text-slate-400 font-bold block">Target Muscles</span>
                    <strong className="text-slate-900 font-black truncate block">
                      {activeDayDetail.targetMuscles?.length > 0
                        ? activeDayDetail.targetMuscles.join(", ")
                        : "General Fitness"}
                    </strong>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-500 pt-1">
                  {activeDayDetail.status === "rest"
                    ? "Rest day was taken to allow muscular recovery and adaptation."
                    : "No workout was logged on this calendar day."}
                </p>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </GlassCard>
    </div>
  );
};

export default FitnessActivityHeatmap;
