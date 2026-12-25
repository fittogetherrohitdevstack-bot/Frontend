import React, { useMemo } from "react";
import { motion } from "motion/react";
import { ChevronLeft, ChevronRight, Calendar, RotateCcw } from "lucide-react";
import { GlassCard } from "../ui/GlassCard";
import { haptics } from "../../motion/Haptics";

const shiftIsoDate = (isoDate, deltaDays) => {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
};

const formatDisplayDate = (isoDate) => {
  try {
    const [y, m, d] = isoDate.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return dt.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    });
  } catch {
    return isoDate;
  }
};

export const CareDateStrip = ({
  domain = "skin",
  selectedDate,
  todayStr,
  onSelectDate,
  monthStatusMap = {},
}) => {
  const isSkin = domain === "skin";
  const isToday = selectedDate === todayStr;
  const isFuture = selectedDate > todayStr;
  const isPast = selectedDate < todayStr;

  const weekStrip = useMemo(() => {
    const list = [];
    for (let i = -3; i <= 3; i++) {
      const str = shiftIsoDate(selectedDate, i);
      const [y, m, d] = str.split("-").map(Number);
      const dt = new Date(Date.UTC(y, m - 1, d));
      list.push({
        date: str,
        dayName: dt.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" }),
        dayNum: d,
        isToday: str === todayStr,
        status: monthStatusMap[str]?.status || null,
      });
    }
    return list;
  }, [selectedDate, todayStr, monthStatusMap]);

  const activePill = isSkin
    ? "bg-purple-600 text-white shadow-md shadow-purple-500/20 font-black ring-2 ring-purple-300"
    : "bg-teal-600 text-white shadow-md shadow-teal-500/20 font-black ring-2 ring-teal-300";
  const todayPill = isSkin
    ? "bg-purple-50 text-purple-900 border border-purple-300 font-bold"
    : "bg-teal-50 text-teal-900 border border-teal-300 font-bold";

  return (
    <GlassCard className="p-3.5 sm:p-4 bg-white/95 border-slate-200/90 rounded-3xl shadow-xs space-y-3">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          aria-label="Previous day"
          onClick={() => {
            haptics.tick();
            onSelectDate?.(shiftIsoDate(selectedDate, -1));
          }}
          className="min-h-[42px] min-w-[42px] rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center transition-colors cursor-pointer shrink-0"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <div className="min-w-0 flex flex-col items-center text-center gap-0.5">
          <div className="flex items-center justify-center gap-1.5 flex-wrap">
            <Calendar
              className={`w-4 h-4 shrink-0 ${
                isSkin ? "text-purple-600" : "text-teal-600"
              }`}
            />
            <span className="text-sm sm:text-base font-black text-slate-900">
              {formatDisplayDate(selectedDate)}
            </span>
            {isToday && (
              <span
                className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${
                  isSkin
                    ? "bg-purple-100 text-purple-800 border-purple-300"
                    : "bg-teal-100 text-teal-800 border-teal-300"
                }`}
              >
                TODAY
              </span>
            )}
            {isPast && (
              <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-300">
                HISTORY
              </span>
            )}
            {isFuture && (
              <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                PREVIEW
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] font-medium text-slate-400 tabular-nums">
              {selectedDate}
            </span>
            {!isToday && (
              <button
                type="button"
                onClick={() => {
                  haptics.tick();
                  onSelectDate?.(todayStr);
                }}
                className={`text-[11px] font-extrabold inline-flex items-center gap-1 px-2 py-0.5 rounded-full border cursor-pointer ${
                  isSkin
                    ? "text-purple-700 bg-purple-50 border-purple-200"
                    : "text-teal-700 bg-teal-50 border-teal-200"
                }`}
              >
                <RotateCcw className="w-2.5 h-2.5" />
                Today
              </button>
            )}
          </div>
        </div>

        <button
          type="button"
          aria-label="Next day"
          onClick={() => {
            haptics.tick();
            onSelectDate?.(shiftIsoDate(selectedDate, 1));
          }}
          className="min-h-[42px] min-w-[42px] rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center transition-colors cursor-pointer shrink-0"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* 7-Day Horizontal Quick Strip */}
      <div className="grid grid-cols-7 gap-1 sm:gap-2">
        {weekStrip.map((item) => {
          const isSelected = item.date === selectedDate;
          const dotColor =
            item.status === "completed"
              ? "bg-emerald-400"
              : item.status === "partial"
              ? "bg-amber-400"
              : item.status === "missed"
              ? "bg-rose-400"
              : null;

          return (
            <motion.button
              whileTap={{ scale: 0.92 }}
              key={item.date}
              type="button"
              onClick={() => {
                haptics.tick();
                onSelectDate?.(item.date);
              }}
              className={`min-h-[56px] py-1.5 px-0.5 rounded-2xl text-center transition-all flex flex-col items-center justify-center cursor-pointer relative ${
                isSelected
                  ? activePill
                  : item.isToday
                  ? todayPill
                  : "bg-slate-50 text-slate-600 hover:bg-slate-100 font-semibold"
              }`}
            >
              <span className="text-[10px] uppercase leading-tight font-extrabold">
                {item.dayName}
              </span>
              <span className="text-sm font-black tabular-nums leading-tight mt-0.5">
                {item.dayNum}
              </span>
              {dotColor && (
                <span
                  className={`w-1.5 h-1.5 rounded-full mt-0.5 ${
                    isSelected ? "bg-white" : dotColor
                  }`}
                />
              )}
            </motion.button>
          );
        })}
      </div>
    </GlassCard>
  );
};

export default CareDateStrip;
