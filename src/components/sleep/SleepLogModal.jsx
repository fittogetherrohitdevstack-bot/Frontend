import React, { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Moon,
  Sun,
  Clock,
  Sparkles,
  Calendar,
  X,
  Check,
  AlertCircle,
  Zap,
  Coffee,
  Heart,
  Smile,
  ShieldCheck,
} from "lucide-react";
import { haptics } from "../../motion/Haptics";
import { Button } from "../ui/Button";

const QUALITY_OPTIONS = [
  { value: 1, label: "Poor", emoji: "😫", desc: "Restless & interrupted" },
  { value: 2, label: "Fair", emoji: "🥱", desc: "Light & groggy" },
  { value: 3, label: "Good", emoji: "🙂", desc: "Adequate rest" },
  { value: 4, label: "Great", emoji: "😊", desc: "Deep & restful" },
  { value: 5, label: "Optimal", emoji: "⚡", desc: "Peak recovery" },
];

const FEELING_OPTIONS = [
  { id: "exhausted", label: "Exhausted", emoji: "😫" },
  { id: "tired", label: "Tired", emoji: "🥱" },
  { id: "normal", label: "Normal", emoji: "🙂" },
  { id: "refreshed", label: "Refreshed", emoji: "🌿" },
  { id: "energized", label: "Energized", emoji: "⚡" },
];

/**
 * Calculates duration in minutes from local date, bedtime (HH:mm) and wakeTime (HH:mm).
 * Properly resolves midnight crossover (e.g. 23:30 to 07:15).
 */
export const calculateDurationFromTimes = (dateStr, bedTimeStr, wakeTimeStr, sessionType = "night") => {
  if (!dateStr || !bedTimeStr || !wakeTimeStr) return 0;

  const [bH, bM] = bedTimeStr.split(":").map(Number);
  const [wH, wM] = wakeTimeStr.split(":").map(Number);

  // For night sleep, if wakeTime <= bedTime, bedtime occurred the previous evening
  // e.g., bedtime 23:00 on Nov 29, wake 07:00 on Nov 30 (dateStr = 2026-11-30)
  let bedDate = new Date(`${dateStr}T${bedTimeStr}:00`);
  let wakeDate = new Date(`${dateStr}T${wakeTimeStr}:00`);

  if (sessionType === "night" && (wH < bH || (wH === bH && wM <= bM))) {
    // Bedtime was yesterday evening
    bedDate = new Date(bedDate.getTime() - 24 * 60 * 60 * 1000);
  } else if (sessionType === "nap" && wakeDate <= bedDate) {
    // For daytime naps, wake must strictly be after bed on the same calendar day
    return 0;
  }

  const diffMs = wakeDate - bedDate;
  return Math.max(0, Math.round(diffMs / 60000));
};

export const SleepLogModal = ({
  open,
  onClose,
  onSubmit,
  isSubmitting = false,
  initialData = null,
  targetHours = 8,
}) => {
  const isEditing = Boolean(initialData?._id);

  // Form states
  const [date, setDate] = useState(() => {
    if (initialData?.date) return initialData.date;
    return new Date().toISOString().slice(0, 10);
  });

  const [sessionType, setSessionType] = useState(() => initialData?.sessionType || "night");

  const [bedtimeTime, setBedtimeTime] = useState(() => {
    if (initialData?.bedtime) {
      const dt = new Date(initialData.bedtime);
      return `${String(dt.getHours()).padStart(2, "0")}:${String(dt.getMinutes()).padStart(2, "0")}`;
    }
    return "23:00";
  });

  const [wakeTimeTime, setWakeTimeTime] = useState(() => {
    if (initialData?.wakeTime) {
      const dt = new Date(initialData.wakeTime);
      return `${String(dt.getHours()).padStart(2, "0")}:${String(dt.getMinutes()).padStart(2, "0")}`;
    }
    return "07:00";
  });

  const [quality, setQuality] = useState(() => initialData?.quality || 3);
  const [morningFeeling, setMorningFeeling] = useState(() => initialData?.morningFeeling || "normal");
  const [notes, setNotes] = useState(() => initialData?.notes || "");
  const [errorMsg, setErrorMsg] = useState("");

  // Sync state if initialData changes
  useEffect(() => {
    if (initialData) {
      setDate(initialData.date || new Date().toISOString().slice(0, 10));
      setSessionType(initialData.sessionType || "night");
      if (initialData.bedtime) {
        const dt = new Date(initialData.bedtime);
        setBedtimeTime(`${String(dt.getHours()).padStart(2, "0")}:${String(dt.getMinutes()).padStart(2, "0")}`);
      }
      if (initialData.wakeTime) {
        const dt = new Date(initialData.wakeTime);
        setWakeTimeTime(`${String(dt.getHours()).padStart(2, "0")}:${String(dt.getMinutes()).padStart(2, "0")}`);
      }
      setQuality(initialData.quality || 3);
      setMorningFeeling(initialData.morningFeeling || "normal");
      setNotes(initialData.notes || "");
    } else {
      setDate(new Date().toISOString().slice(0, 10));
      setSessionType("night");
      setBedtimeTime("23:00");
      setWakeTimeTime("07:00");
      setQuality(3);
      setMorningFeeling("normal");
      setNotes("");
    }
    setErrorMsg("");
  }, [initialData, open]);

  // Real-time calculated duration
  const calculatedMinutes = useMemo(() => {
    return calculateDurationFromTimes(date, bedtimeTime, wakeTimeTime, sessionType);
  }, [date, bedtimeTime, wakeTimeTime, sessionType]);

  const durationHours = Math.floor(calculatedMinutes / 60);
  const durationRemainderMins = calculatedMinutes % 60;

  const handleFormSubmit = (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (calculatedMinutes < 10) {
      setErrorMsg("Wake-up time must be at least 10 minutes after bedtime");
      haptics.warning();
      return;
    }

    if (calculatedMinutes > 1440) {
      setErrorMsg("A single sleep session cannot exceed 24 hours");
      haptics.warning();
      return;
    }

    // Convert local date + time strings to ISO Timestamps
    const [bH, bM] = bedtimeTime.split(":").map(Number);
    const [wH, wM] = wakeTimeTime.split(":").map(Number);

    let bedDate = new Date(`${date}T${bedtimeTime}:00`);
    const wakeDate = new Date(`${date}T${wakeTimeTime}:00`);

    if (sessionType === "night" && (wH < bH || (wH === bH && wM <= bM))) {
      bedDate = new Date(bedDate.getTime() - 24 * 60 * 60 * 1000);
    }

    haptics.tick();
    onSubmit({
      id: initialData?._id,
      date,
      sessionType,
      bedtime: bedDate.toISOString(),
      wakeTime: wakeDate.toISOString(),
      quality: Number(quality),
      morningFeeling,
      notes: notes.trim(),
    });
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto">
      <motion.div
        initial={{ y: "100%", opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: "100%", opacity: 0 }}
        transition={{ type: "spring", damping: 28, stiffness: 300 }}
        className="w-full max-w-lg bg-white rounded-t-3xl sm:rounded-3xl p-4 sm:p-6 pb-8 sm:pb-6 shadow-2xl border border-slate-200 space-y-4 max-h-[92vh] overflow-y-auto"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-700 flex items-center justify-center shadow-xs">
              <Moon className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 tracking-tight">
                {isEditing ? "Edit Sleep Record" : "Log Sleep Session"}
              </h3>
              <p className="text-xs text-slate-500 font-medium">
                {sessionType === "night" ? "Track overnight sleep & recovery" : "Log afternoon power nap"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 text-slate-400 hover:text-slate-700 flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleFormSubmit} className="space-y-4">
          {/* Session Type Segmented Switcher */}
          <div className="grid grid-cols-2 p-1 rounded-2xl bg-slate-100 border border-slate-200/80">
            <button
              type="button"
              onClick={() => {
                haptics.tick();
                setSessionType("night");
              }}
              className={`py-2 px-3 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                sessionType === "night"
                  ? "bg-white text-indigo-900 shadow-xs border border-slate-200/70"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Moon className="w-3.5 h-3.5 text-indigo-600" />
              <span>Night Sleep</span>
            </button>
            <button
              type="button"
              onClick={() => {
                haptics.tick();
                setSessionType("nap");
                if (bedtimeTime === "23:00") setBedtimeTime("14:00");
                if (wakeTimeTime === "07:00") setWakeTimeTime("14:45");
              }}
              className={`py-2 px-3 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                sessionType === "nap"
                  ? "bg-white text-amber-900 shadow-xs border border-slate-200/70"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Zap className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
              <span>Daytime Nap</span>
            </button>
          </div>

          {/* Wake-Up / Target Date */}
          <div className="space-y-1">
            <label className="text-[11px] font-black uppercase tracking-wider text-slate-500 block">
              Tracking Date
            </label>
            <div className="relative">
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full min-h-[46px] px-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-slate-900 text-xs font-bold focus:outline-none focus:border-indigo-500 focus:bg-white"
              />
            </div>
          </div>

          {/* Bedtime & Wake Time Grid */}
          <div className="grid grid-cols-2 gap-3">
            {/* Bedtime Input */}
            <div className="space-y-1">
              <label className="text-[11px] font-black uppercase tracking-wider text-slate-500 flex items-center gap-1">
                <Moon className="w-3.5 h-3.5 text-indigo-600" />
                <span>Bedtime</span>
              </label>
              <input
                type="time"
                required
                value={bedtimeTime}
                onChange={(e) => setBedtimeTime(e.target.value)}
                className="w-full min-h-[46px] px-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-slate-900 text-sm font-black focus:outline-none focus:border-indigo-500 focus:bg-white tabular-nums"
              />
            </div>

            {/* Wake-Up Time Input */}
            <div className="space-y-1">
              <label className="text-[11px] font-black uppercase tracking-wider text-slate-500 flex items-center gap-1">
                <Sun className="w-3.5 h-3.5 text-amber-500" />
                <span>Wake-up</span>
              </label>
              <input
                type="time"
                required
                value={wakeTimeTime}
                onChange={(e) => setWakeTimeTime(e.target.value)}
                className="w-full min-h-[46px] px-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-slate-900 text-sm font-black focus:outline-none focus:border-indigo-500 focus:bg-white tabular-nums"
              />
            </div>
          </div>

          {/* Real-time Sleep Duration HUD Card */}
          <div className="p-3.5 rounded-2xl bg-gradient-to-r from-indigo-50 via-purple-50 to-indigo-50 border border-indigo-200/90 flex items-center justify-between shadow-2xs">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-black">
                <Clock className="w-4 h-4 stroke-[2.5]" />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-indigo-700 block">
                  Calculated Duration
                </span>
                <span className="text-sm font-black text-slate-900">
                  {calculatedMinutes > 0 ? (
                    <>
                      {durationHours}h {durationRemainderMins}m{" "}
                      <span className="text-xs text-slate-500 font-medium">({calculatedMinutes} mins)</span>
                    </>
                  ) : (
                    "0h 0m"
                  )}
                </span>
              </div>
            </div>

            {calculatedMinutes >= targetHours * 60 ? (
              <span className="text-[10px] font-black text-emerald-800 bg-emerald-100 border border-emerald-300 px-2.5 py-1 rounded-full flex items-center gap-1">
                <Check className="w-3 h-3 stroke-[3]" /> Target Met
              </span>
            ) : (
              <span className="text-[10px] font-bold text-slate-500 bg-white border border-slate-200 px-2 py-0.5 rounded-full">
                Target: {targetHours}h
              </span>
            )}
          </div>

          {/* Sleep Quality Selector (1-5) */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-black uppercase tracking-wider text-slate-500 block">
              Sleep Quality Rating
            </label>
            <div className="grid grid-cols-5 gap-1.5">
              {QUALITY_OPTIONS.map((opt) => {
                const isSelected = quality === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      haptics.selection();
                      setQuality(opt.value);
                    }}
                    className={`py-2 px-1 rounded-2xl border text-center transition-all cursor-pointer flex flex-col items-center gap-0.5 ${
                      isSelected
                        ? "bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-600/20 scale-[1.02]"
                        : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    <span className="text-base">{opt.emoji}</span>
                    <span className="text-[10px] font-black leading-tight">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Morning Feeling Chips */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-black uppercase tracking-wider text-slate-500 block">
              Morning Feeling
            </label>
            <div className="flex flex-wrap gap-1.5">
              {FEELING_OPTIONS.map((opt) => {
                const isSelected = morningFeeling === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      haptics.selection();
                      setMorningFeeling(opt.id);
                    }}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                      isSelected
                        ? "bg-slate-900 text-white border-slate-900 shadow-xs"
                        : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    <span>{opt.emoji}</span>
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional Notes */}
          <div className="space-y-1">
            <label className="text-[11px] font-black uppercase tracking-wider text-slate-500 block">
              Session Notes (Optional)
            </label>
            <input
              type="text"
              placeholder="e.g. read 20 mins before bed, slight caffeine at 4 PM..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={500}
              className="w-full px-3.5 py-2 text-xs rounded-2xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-indigo-500 focus:bg-white text-slate-800"
            />
          </div>

          {/* Privacy Note */}
          <div className="flex items-center gap-2 text-[10px] text-slate-500 px-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>Sleep records are 100% private to you and never shared with squads.</span>
          </div>

          {/* Submit Action Button */}
          <div className="pt-2">
            <Button
              type="submit"
              variant="violet"
              size="lg"
              isLoading={isSubmitting}
              className="w-full min-h-[50px] font-black text-sm shadow-xl shadow-purple-600/20 cursor-pointer justify-center rounded-2xl bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-700 text-white"
            >
              <Moon className="w-4 h-4 mr-1.5 stroke-[2.5]" />
              <span>{isEditing ? "Save Sleep Changes" : "Log Sleep Record"}</span>
            </Button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};

export default SleepLogModal;
