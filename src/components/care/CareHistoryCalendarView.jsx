import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { GlassCard } from "../ui/GlassCard";
import { Skeleton } from "../ui/Skeleton";
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  CheckCircle2,
  Ban,
  AlertCircle,
  Clock,
} from "lucide-react";
import { haptics } from "../../motion/Haptics";

const WEEKDAY_HEADERS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const STATUS_STYLES = {
  completed: "bg-emerald-100 border-emerald-300 text-emerald-950 font-black",
  partial: "bg-amber-100 border-amber-300 text-amber-950 font-black",
  missed: "bg-rose-100 border-rose-300 text-rose-900 font-bold",
  unscheduled: "bg-slate-100/80 border-slate-200 text-slate-500 font-medium",
  future: "bg-white border-slate-100 text-slate-300",
};

const shiftMonth = (monthStr, delta) => {
  const [y, m] = monthStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}`;
};

const formatTime = (iso) => {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
};

export const CareHistoryCalendarView = ({ domain = "skin", apiClient, todayStr }) => {
  const [month, setMonth] = useState(
    (todayStr || new Date().toISOString().slice(0, 10)).slice(0, 7)
  );
  const [selectedDate, setSelectedDate] = useState(
    todayStr || new Date().toISOString().slice(0, 10)
  );

  const { data: calendarData, isLoading: isCalLoading } = useQuery({
    queryKey: [`${domain}-calendar`, month],
    queryFn: async () => {
      const res = await apiClient.getCalendarMonth(month);
      return res.data?.data;
    },
  });

  const { data: selectedDayData, isLoading: isDayLoading } = useQuery({
    queryKey: [`${domain}-day`, selectedDate],
    queryFn: async () => {
      const res = await apiClient.getDay(selectedDate);
      return res.data?.data;
    },
    enabled: Boolean(selectedDate),
  });

  const isSkin = domain === "skin";
  const days = calendarData?.days || [];
  const firstDow = days[0]?.date
    ? new Date(`${days[0].date}T00:00:00Z`).getUTCDay()
    : 0;

  const selectedLog = selectedDayData?.log;
  const selectedSum = selectedDayData?.summary;

  return (
    <div className="space-y-4">
      <GlassCard className="p-4 sm:p-5 rounded-3xl bg-white/95 border-slate-200/90 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CalendarIcon
              className={`w-4 h-4 ${isSkin ? "text-purple-600" : "text-teal-600"}`}
            />
            <h3 className="text-sm sm:text-base font-black text-slate-900">{month}</h3>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                haptics.tick();
                setMonth((m) => shiftMonth(m, -1));
              }}
              className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700 cursor-pointer"
              aria-label="Previous month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                haptics.tick();
                setMonth((m) => shiftMonth(m, 1));
              }}
              className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700 cursor-pointer"
              aria-label="Next month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-[10px] font-bold text-slate-600">
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" /> All Done
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400" /> Partial
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-400" /> Missed
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-300" /> No Routine
          </span>
        </div>

        {isCalLoading ? (
          <Skeleton className="h-56 w-full rounded-2xl" />
        ) : (
          <div className="space-y-1.5">
            <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-black text-slate-400 uppercase">
              {WEEKDAY_HEADERS.map((h) => (
                <div key={h} className="py-1">
                  {h}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {Array.from({ length: firstDow }).map((_, i) => (
                <div key={`pad-${i}`} />
              ))}
              {days.map((d) => {
                const isSelected = selectedDate === d.date;
                return (
                  <button
                    key={d.date}
                    type="button"
                    disabled={d.status === "future"}
                    onClick={() => {
                      haptics.tick();
                      setSelectedDate(d.date);
                    }}
                    className={`min-h-[42px] sm:min-h-[46px] rounded-xl border text-xs flex flex-col items-center justify-center transition-all cursor-pointer disabled:cursor-default ${
                      STATUS_STYLES[d.status] || STATUS_STYLES.unscheduled
                    } ${
                      isSelected
                        ? isSkin
                          ? "ring-2 ring-purple-600 ring-offset-1 scale-[1.02]"
                          : "ring-2 ring-teal-600 ring-offset-1 scale-[1.02]"
                        : ""
                    }`}
                  >
                    <span>{d.day}</span>
                    {d.hasLog && d.totalScheduled > 0 && (
                      <span className="text-[9px] leading-none opacity-80 mt-0.5">
                        {d.overallPercent}%
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </GlassCard>

      <GlassCard className="p-4 sm:p-5 rounded-3xl bg-white/95 border-slate-200/90 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
              Preserved Daily Snapshot
            </span>
            <h4 className="text-sm sm:text-base font-black text-slate-900">
              {selectedDate}
            </h4>
          </div>
          {selectedSum && selectedSum.totalScheduled > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-black">
              <span
                className={`px-2.5 py-1 rounded-xl ${
                  isSkin
                    ? "bg-purple-100 text-purple-800"
                    : "bg-teal-100 text-teal-800"
                }`}
              >
                Overall {selectedSum.overallPercent}%
              </span>
              {selectedSum.amTotal > 0 && (
                <span className="px-2 py-1 rounded-xl bg-amber-50 text-amber-800 border border-amber-200">
                  AM {selectedSum.amPercent}%
                </span>
              )}
              {selectedSum.pmTotal > 0 && (
                <span className="px-2 py-1 rounded-xl bg-indigo-50 text-indigo-800 border border-indigo-200">
                  PM {selectedSum.pmPercent}%
                </span>
              )}
            </div>
          )}
        </div>

        {isDayLoading ? (
          <Skeleton className="h-28 w-full rounded-2xl" />
        ) : !selectedLog || (selectedLog.steps || []).length === 0 ? (
          <p className="text-xs text-slate-500 py-3">
            No {isSkin ? "skincare" : "hair care"} routine was scheduled or logged on {selectedDate}.
          </p>
        ) : (
          <div className="space-y-2">
            {(selectedLog.steps || []).map((st) => {
              const isPast = selectedDate < (calendarData?.todayStr || todayStr);
              const effectiveStatus =
                st.status === "pending" && isPast ? "missed" : st.status;
              return (
                <div
                  key={st.stepKey}
                  className="p-2.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-slate-200 text-slate-800">
                        {String(st.routineType).replace("_", " ")}
                      </span>
                      <span className="font-black text-slate-900 truncate">{st.name}</span>
                    </div>
                    {st.productName && (
                      <p className="text-[11px] text-slate-500 truncate mt-0.5">
                        {st.productName}
                      </p>
                    )}
                    {effectiveStatus === "completed" && st.completedAt && (
                      <p className="text-[10px] font-bold text-emerald-700 mt-0.5 flex items-center gap-1">
                        <Clock className="w-3 h-3" /> Completed at {formatTime(st.completedAt)}
                      </p>
                    )}
                    {effectiveStatus === "skipped" && st.skipReason && (
                      <p className="text-[10px] font-bold text-amber-700 mt-0.5">
                        Reason: {st.skipReason}
                      </p>
                    )}
                  </div>

                  <span
                    className={`px-2 py-1 rounded-xl text-[10px] font-black uppercase inline-flex items-center gap-1 shrink-0 ${
                      effectiveStatus === "completed"
                        ? "bg-emerald-100 text-emerald-800"
                        : effectiveStatus === "skipped"
                        ? "bg-amber-100 text-amber-800"
                        : effectiveStatus === "missed"
                        ? "bg-rose-100 text-rose-800"
                        : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {effectiveStatus === "completed" && <CheckCircle2 className="w-3 h-3" />}
                    {effectiveStatus === "skipped" && <Ban className="w-3 h-3" />}
                    {effectiveStatus === "missed" && <AlertCircle className="w-3 h-3" />}
                    {effectiveStatus}
                  </span>
                </div>
              );
            })}

            {selectedLog.notes && (
              <div className="p-2.5 rounded-2xl bg-slate-100 border border-slate-200 text-xs text-slate-800 font-medium">
                <strong>Daily Note:</strong> {selectedLog.notes}
              </div>
            )}
          </div>
        )}
      </GlassCard>
    </div>
  );
};

export default CareHistoryCalendarView;
