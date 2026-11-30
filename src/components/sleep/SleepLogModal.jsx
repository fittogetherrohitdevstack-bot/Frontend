import React, { useState, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "motion/react";
import {
  Moon,
  Sun,
  Clock,
  Calendar,
  X,
  Check,
  AlertCircle,
  Zap,
  ShieldCheck,
} from "lucide-react";
import { haptics } from "../../motion/Haptics";
import { Button } from "../ui/Button";

const QUALITY_OPTIONS = [
  { value: 1, label: "Poor", emoji: "😫" },
  { value: 2, label: "Fair", emoji: "🥱" },
  { value: 3, label: "Good", emoji: "🙂" },
  { value: 4, label: "Great", emoji: "😊" },
  { value: 5, label: "Peak", emoji: "⚡" },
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

  let bedDate = new Date(`${dateStr}T${bedTimeStr}:00`);
  let wakeDate = new Date(`${dateStr}T${wakeTimeStr}:00`);

  if (sessionType === "night" && (wH < bH || (wH === bH && wM <= bM))) {
    bedDate = new Date(bedDate.getTime() - 24 * 60 * 60 * 1000);
  } else if (sessionType === "nap" && wakeDate <= bedDate) {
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

  // Sync when initialData changes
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

  // Lock body scroll while modal is open
  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  // Live duration calculations
  const calculatedMinutes = useMemo(() => {
    return calculateDurationFromTimes(date, bedtimeTime, wakeTimeTime, sessionType);
  }, [date, bedtimeTime, wakeTimeTime, sessionType]);

  const durationHours = Math.floor(calculatedMinutes / 60);
  const durationRemainderMins = calculatedMinutes % 60;

  const handleFormSubmit = (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (!date) {
      setErrorMsg("Please select a tracking date");
      haptics.warning();
      return;
    }

    if (!bedtimeTime || !wakeTimeTime) {
      setErrorMsg("Both bedtime and wake time are required");
      haptics.warning();
      return;
    }

    if (calculatedMinutes <= 0) {
      setErrorMsg(
        sessionType === "nap"
          ? "Nap wake-up time must be after bedtime on the same day"
          : "Invalid sleep times. Calculated sleep duration must be greater than 0 minutes"
      );
      haptics.warning();
      return;
    }

    if (calculatedMinutes > 24 * 60) {
      setErrorMsg("A single sleep session cannot exceed 24 hours");
      haptics.warning();
      return;
    }

    const [bH, bM] = bedtimeTime.split(":").map(Number);
    const [wH, wM] = wakeTimeTime.split(":").map(Number);

    let bedDate = new Date(`${date}T${bedtimeTime}:00`);
    const wakeDate = new Date(`${date}T${wakeTimeTime}:00`);

    if (sessionType === "night" && (wH < bH || (wH === bH && wM <= bM))) {
      bedDate = new Date(bedDate.getTime() - 24 * 60 * 60 * 1000);
    }

    haptics.tick();
    onSubmit(
      {
        date,
        sessionType,
        bedtime: bedDate.toISOString(),
        wakeTime: wakeDate.toISOString(),
        quality: Number(quality),
        morningFeeling,
        notes: notes.trim(),
      },
      isEditing,
      initialData?._id
    );
  };

  if (!open) return null;

  const content = (
    <div className="fixed inset-0 z-[999] bg-slate-950/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-hidden">
      {/* Backdrop tap to close */}
      <div className="absolute inset-0" onClick={onClose} />

      <motion.div
        initial={{ y: "100%", opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: "100%", opacity: 0 }}
        transition={{ type: "spring", damping: 28, stiffness: 320 }}
        className="relative z-10 w-full max-w-lg bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200/90 flex flex-col max-h-[78vh] sm:max-h-[85vh] overflow-hidden"
      >
        {/* Mobile top grabber pill */}
        <div className="w-12 h-1.5 rounded-full bg-slate-300 mx-auto mt-2.5 mb-1 sm:hidden shrink-0" />

        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-2.5 sm:py-3 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-700 flex items-center justify-center shrink-0">
              <Moon className="w-4 h-4 stroke-[2.5]" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-black text-slate-900 tracking-tight truncate">
                {isEditing ? "Edit Sleep Record" : "Log Sleep Session"}
              </h3>
              <p className="text-[11px] text-slate-500 font-medium truncate">
                {sessionType === "night" ? "Overnight recovery & rest" : "Daytime power nap"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 hover:text-slate-800 flex items-center justify-center cursor-pointer transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleFormSubmit} className="flex-1 flex flex-col min-h-0">
          <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-3.5 space-y-3.5 overscroll-contain">
            {errorMsg && (
              <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Session Type Switcher */}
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

            {/* Date Input */}
            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase tracking-wider text-slate-500 block">
                Tracking Date
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-slate-900 text-xs font-bold focus:outline-none focus:border-indigo-500 focus:bg-white"
              />
            </div>

            {/* Bedtime & Wake-up Time Row */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase tracking-wider text-slate-500 flex items-center gap-1">
                  <Moon className="w-3 h-3 text-indigo-600" />
                  <span>Bedtime</span>
                </label>
                <input
                  type="time"
                  required
                  value={bedtimeTime}
                  onChange={(e) => setBedtimeTime(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-2xl bg-slate-50 border border-slate-200 text-slate-900 text-sm font-black focus:outline-none focus:border-indigo-500 focus:bg-white tabular-nums"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase tracking-wider text-slate-500 flex items-center gap-1">
                  <Sun className="w-3 h-3 text-amber-500" />
                  <span>Wake-up</span>
                </label>
                <input
                  type="time"
                  required
                  value={wakeTimeTime}
                  onChange={(e) => setWakeTimeTime(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-2xl bg-slate-50 border border-slate-200 text-slate-900 text-sm font-black focus:outline-none focus:border-indigo-500 focus:bg-white tabular-nums"
                />
              </div>
            </div>

            {/* Real-time Duration Card */}
            <div className="p-3 rounded-2xl bg-gradient-to-r from-indigo-50 via-purple-50 to-indigo-50 border border-indigo-200/90 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-black shrink-0">
                  <Clock className="w-4 h-4 stroke-[2.5]" />
                </div>
                <div>
                  <span className="text-[9px] font-black uppercase tracking-wider text-indigo-700 block">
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
                <span className="text-[10px] font-black text-emerald-800 bg-emerald-100 border border-emerald-300 px-2 py-0.5 rounded-full flex items-center gap-1 shrink-0">
                  <Check className="w-3 h-3 stroke-[3]" /> Target Met
                </span>
              ) : (
                <span className="text-[10px] font-bold text-slate-500 bg-white border border-slate-200 px-2 py-0.5 rounded-full shrink-0">
                  Target: {targetHours}h
                </span>
              )}
            </div>

            {/* Quality Rating (1 to 5) */}
            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase tracking-wider text-slate-500 block">
                Sleep Quality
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
                          ? "bg-indigo-600 text-white border-indigo-600 shadow-sm font-black"
                          : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      <span className="text-base">{opt.emoji}</span>
                      <span className="text-[10px] font-extrabold leading-tight">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Morning Feeling Chips */}
            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase tracking-wider text-slate-500 block">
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
              <label className="text-[10px] font-black uppercase tracking-wider text-slate-500 block">
                Notes (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. read 20 mins, light caffeine at 4 PM..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                maxLength={500}
                className="w-full px-3.5 py-2 text-xs rounded-2xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-indigo-500 focus:bg-white text-slate-800"
              />
            </div>
          </div>

          {/* Sticky Bottom Action Bar — Always accessible with safe bottom padding */}
          <div className="p-3 sm:p-4 bg-white/95 backdrop-blur-md border-t border-slate-100 shrink-0 pb-7 sm:pb-4">
            <Button
              type="submit"
              variant="violet"
              size="lg"
              isLoading={isSubmitting}
              className="w-full min-h-[44px] sm:min-h-[48px] font-black text-xs sm:text-sm shadow-lg shadow-indigo-600/25 cursor-pointer justify-center rounded-2xl bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-700 text-white active:scale-98"
            >
              <Moon className="w-4 h-4 mr-1.5 stroke-[2.5]" />
              <span>{isEditing ? "Save Changes" : "Save Sleep Session"}</span>
            </Button>
          </div>
        </form>
      </motion.div>
    </div>
  );

  return typeof document !== "undefined" ? createPortal(content, document.body) : null;
};

export default SleepLogModal;
