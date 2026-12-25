import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Clock,
  Check,
  CheckCheck,
  Ban,
  Info,
  Sparkles,
  Sun,
  Moon,
  Droplets,
} from "lucide-react";
import { GlassCard } from "../ui/GlassCard";
import { haptics } from "../../motion/Haptics";
import confetti from "canvas-confetti";

const TYPE_META = {
  am: {
    label: "Morning Routine (AM)",
    icon: Sun,
    badgeBg: "bg-amber-100 text-amber-800 border-amber-200",
  },
  pm: {
    label: "Night Routine (PM)",
    icon: Moon,
    badgeBg: "bg-indigo-100 text-indigo-800 border-indigo-200",
  },
  wash_day: {
    label: "Wash Day Routine",
    icon: Droplets,
    badgeBg: "bg-teal-100 text-teal-800 border-teal-200",
  },
  weekly: {
    label: "Weekly Care",
    icon: Sparkles,
    badgeBg: "bg-purple-100 text-purple-800 border-purple-200",
  },
  custom: {
    label: "Custom Routine",
    icon: Sparkles,
    badgeBg: "bg-emerald-100 text-emerald-800 border-emerald-200",
  },
};

const formatTimestamp = (iso) => {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
};

export const InteractiveCareRoutineCard = ({
  domain = "skin",
  routineType = "am",
  steps = [],
  routineIndex = 0,
  isFuture = false,
  pendingKeys = {},
  isMutatingRoutine = false,
  onToggleStep,
  onSkipStep,
  onToggleRoutineGroup,
}) => {
  const [expandedKey, setExpandedKey] = useState(null);
  const [skipPromptKey, setSkipPromptKey] = useState(null);
  const [skipReasonInput, setSkipReasonInput] = useState("");
  const [floaters, setFloaters] = useState([]);

  const meta = TYPE_META[routineType] || TYPE_META.custom;
  const TypeIcon = meta.icon;

  const completedCount = steps.filter((s) => s.status === "completed").length;
  const skippedCount = steps.filter((s) => s.status === "skipped").length;
  const isAllDone = steps.length > 0 && completedCount === steps.length;
  const isAllSkipped = steps.length > 0 && skippedCount === steps.length;
  const isPartial = completedCount > 0 && !isAllDone;
  const totalMins = steps.reduce((acc, s) => acc + (Number(s.estimatedMinutes) || 2), 0);
  const headerTitle = steps[0]?.routineName || meta.label;
  const scheduledTime = steps[0]?.scheduledTime || "";

  const isSkin = domain === "skin";

  const spawnFloater = (stepKey, text, positive) => {
    const id = Date.now() + Math.random();
    setFloaters((p) => [...p, { id, stepKey, text, positive }]);
    setTimeout(() => {
      setFloaters((p) => p.filter((f) => f.id !== id));
    }, 1050);
  };

  const handleToggle = (step) => {
    if (isFuture || pendingKeys[step.stepKey]) return;
    const nextStatus = step.status === "completed" ? "pending" : "completed";

    if (nextStatus === "completed") {
      haptics.eaten();
      spawnFloater(step.stepKey, "Done ✨", true);
      if (steps.length > 1 && completedCount + 1 === steps.length) {
        try {
          confetti({
            particleCount: 28,
            spread: 55,
            origin: { y: 0.7 },
            colors: isSkin
              ? ["#8b5cf6", "#ec4899", "#10b981"]
              : ["#0d9488", "#10b981", "#84cc16"],
          });
        } catch (_) {}
      }
    } else {
      haptics.tick();
      spawnFloater(step.stepKey, "Undone", false);
    }

    onToggleStep?.(step.stepKey, nextStatus);
  };

  const doneBorder = isSkin
    ? "bg-purple-50/70 border-purple-300 shadow-md shadow-purple-500/10 ring-1 ring-purple-300/40"
    : "bg-teal-50/70 border-teal-300 shadow-md shadow-teal-500/10 ring-1 ring-teal-300/40";
  const partialBorder = isSkin
    ? "bg-white border-purple-200 shadow-xs"
    : "bg-white border-teal-200 shadow-xs";

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: routineIndex * 0.04 }}
    >
      <GlassCard
        className={`relative overflow-hidden p-4 sm:p-5 rounded-3xl border transition-all duration-300 ${
          isAllDone
            ? doneBorder
            : isAllSkipped
            ? "bg-slate-50/90 border-slate-200 opacity-75"
            : isPartial
            ? partialBorder
            : "bg-white/95 border-slate-200/90 shadow-xs hover:border-slate-300"
        }`}
      >
        {/* Header Bar mirroring InteractiveMealCard */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-slate-100">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={`w-7 h-7 rounded-xl border flex items-center justify-center shrink-0 ${meta.badgeBg}`}
              >
                <TypeIcon className="w-3.5 h-3.5" />
              </span>
              <h3 className="text-base font-black text-slate-900 leading-tight truncate">
                {headerTitle}
              </h3>

              {scheduledTime && (
                <span className="text-[11px] font-semibold text-slate-500 inline-flex items-center gap-1 bg-slate-100 px-2 py-0.5 rounded-full">
                  <Clock className="w-3 h-3 text-slate-400" />
                  {scheduledTime}
                </span>
              )}

              {isAllDone && (
                <span
                  className={`text-[10px] font-black px-2.5 py-0.5 rounded-full text-white inline-flex items-center gap-1 shadow-xs ${
                    isSkin ? "bg-purple-600" : "bg-teal-600"
                  }`}
                >
                  <Sparkles className="w-3 h-3" /> ALL DONE
                </span>
              )}

              {isAllSkipped && (
                <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">
                  SKIPPED
                </span>
              )}
            </div>

            <div className="text-xs font-semibold text-slate-500 tabular-nums flex items-center gap-2 pl-0.5">
              <span
                className={
                  completedCount > 0
                    ? isSkin
                      ? "text-purple-700 font-bold"
                      : "text-teal-700 font-bold"
                    : ""
                }
              >
                {completedCount}/{steps.length} steps logged
              </span>
              <span>·</span>
              <span>~{totalMins} min</span>
            </div>
          </div>

          {/* Card-Level Bulk Actions: Tick All / Skip / Undo */}
          <div className="flex items-center gap-2 shrink-0">
            {!isAllSkipped && !isAllDone && (
              <motion.button
                whileTap={{ scale: 0.94 }}
                type="button"
                disabled={isFuture || isMutatingRoutine}
                onClick={() => {
                  haptics.eaten();
                  onToggleRoutineGroup?.(routineType, "completed");
                }}
                className={`min-h-[38px] px-3 text-xs font-black rounded-xl border transition-colors disabled:opacity-40 cursor-pointer inline-flex items-center gap-1.5 shadow-2xs ${
                  isSkin
                    ? "bg-purple-100 hover:bg-purple-200 text-purple-950 border-purple-300/80"
                    : "bg-teal-100 hover:bg-teal-200 text-teal-950 border-teal-300/80"
                }`}
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>Tick All</span>
              </motion.button>
            )}

            {!isAllSkipped && !isAllDone && (
              <motion.button
                whileTap={{ scale: 0.94 }}
                type="button"
                disabled={isFuture || isMutatingRoutine}
                onClick={() => {
                  haptics.tick();
                  onToggleRoutineGroup?.(routineType, "skipped");
                }}
                className="min-h-[38px] px-3 text-xs font-bold rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors cursor-pointer disabled:opacity-40 inline-flex items-center gap-1"
              >
                <Ban className="w-3.5 h-3.5 text-slate-400" />
                <span>Skip</span>
              </motion.button>
            )}

            {(isAllSkipped || isAllDone) && (
              <motion.button
                whileTap={{ scale: 0.94 }}
                type="button"
                disabled={isFuture || isMutatingRoutine}
                onClick={() => {
                  haptics.tick();
                  onToggleRoutineGroup?.(routineType, "pending");
                }}
                className="min-h-[38px] px-3 text-xs font-bold rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 cursor-pointer disabled:opacity-40"
              >
                Reset
              </motion.button>
            )}
          </div>
        </div>

        {/* Clean Divide-Y Checkable Rows (Diet Tracker List Feel) */}
        <div className="divide-y divide-slate-100 pt-1">
          {steps.map((step) => {
            const isCompleted = step.status === "completed";
            const isSkipped = step.status === "skipped";
            const isExpanded = expandedKey === step.stepKey;
            const isSkippingHere = skipPromptKey === step.stepKey;
            const isMutating = Boolean(pendingKeys[step.stepKey]);

            return (
              <div
                key={step.stepKey}
                className="relative py-2.5 transition-colors rounded-2xl px-1 hover:bg-slate-50/70"
              >
                {/* Floating Burst */}
                <AnimatePresence>
                  {floaters
                    .filter((f) => f.stepKey === step.stepKey)
                    .map((f) => (
                      <motion.div
                        key={f.id}
                        initial={{ opacity: 1, y: 0, scale: 0.85 }}
                        animate={{ opacity: 0, y: -24, scale: 1.1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.9, ease: "easeOut" }}
                        className={`absolute left-10 -top-1 pointer-events-none z-30 font-black text-[11px] px-2 py-0.5 rounded-full shadow-sm ${
                          f.positive
                            ? isSkin
                              ? "bg-purple-600 text-white"
                              : "bg-teal-600 text-white"
                            : "bg-slate-800 text-slate-100"
                        }`}
                      >
                        {f.text}
                      </motion.div>
                    ))}
                </AnimatePresence>

                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0 flex-1">
                    {/* 44px Thumb Hit Target Checkmark */}
                    <motion.button
                      whileTap={{ scale: 0.82 }}
                      type="button"
                      disabled={isFuture || isMutating}
                      aria-label={
                        isCompleted
                          ? `Uncheck ${step.name}`
                          : `Mark ${step.name} completed`
                      }
                      onClick={() => handleToggle(step)}
                      className="w-10 h-10 -ml-1 flex items-center justify-center shrink-0 rounded-2xl cursor-pointer disabled:opacity-40"
                    >
                      <span
                        className={`w-7 h-7 rounded-xl flex items-center justify-center transition-all ${
                          isCompleted
                            ? isSkin
                              ? "bg-purple-600 text-white shadow-sm shadow-purple-500/30 ring-2 ring-purple-300/60"
                              : "bg-teal-600 text-white shadow-sm shadow-teal-500/30 ring-2 ring-teal-300/60"
                            : "bg-slate-100 border-2 border-slate-300 text-transparent hover:border-slate-400"
                        }`}
                      >
                        <Check className="w-4 h-4 stroke-[3]" />
                      </span>
                    </motion.button>

                    {/* Step Title & Inline Metadata */}
                    <div
                      onClick={() => setExpandedKey(isExpanded ? null : step.stepKey)}
                      className="min-w-0 flex-1 cursor-pointer pt-0.5"
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`text-sm font-black leading-snug ${
                            isCompleted
                              ? "text-slate-500 line-through decoration-slate-400"
                              : isSkipped
                              ? "text-slate-400 line-through"
                              : "text-slate-900"
                          }`}
                        >
                          {step.name}
                        </span>
                        {step.isOptional && (
                          <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 border border-slate-200">
                            Optional
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-slate-500 mt-0.5">
                        {step.productName && (
                          <span className="text-slate-700 truncate max-w-[180px]">
                            {step.productName}
                          </span>
                        )}
                        {step.productName && <span>·</span>}
                        <span>{step.estimatedMinutes || 2} min</span>
                        {isCompleted && step.completedAt && (
                          <span
                            className={`font-bold ${
                              isSkin ? "text-purple-700" : "text-teal-700"
                            }`}
                          >
                            · Done at {formatTimestamp(step.completedAt)}
                          </span>
                        )}
                        {isSkipped && (
                          <span className="text-amber-700 font-bold">
                            · Skipped{step.skipReason ? `: ${step.skipReason}` : ""}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Row Actions: Restore / Skip / Info */}
                  <div className="flex items-center gap-1 shrink-0 pt-0.5">
                    {isSkipped ? (
                      <button
                        type="button"
                        disabled={isFuture || isMutating}
                        onClick={() => onToggleStep?.(step.stepKey, "pending")}
                        className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[10px] font-black text-slate-700 cursor-pointer"
                      >
                        Restore
                      </button>
                    ) : (
                      !isCompleted &&
                      !isFuture && (
                        <button
                          type="button"
                          title="Skip step today"
                          onClick={() => {
                            setSkipPromptKey(isSkippingHere ? null : step.stepKey);
                            setSkipReasonInput("");
                          }}
                          className="w-8 h-8 rounded-xl text-slate-400 hover:text-amber-700 hover:bg-amber-50 flex items-center justify-center cursor-pointer"
                        >
                          <Ban className="w-3.5 h-3.5" />
                        </button>
                      )
                    )}
                    <button
                      type="button"
                      aria-label="Toggle step details"
                      onClick={() => setExpandedKey(isExpanded ? null : step.stepKey)}
                      className={`w-8 h-8 rounded-xl flex items-center justify-center cursor-pointer ${
                        isExpanded
                          ? "bg-slate-200 text-slate-900"
                          : "text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      <Info className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Inline Skip Reason Box */}
                {isSkippingHere && !isCompleted && (
                  <div className="mt-2 ml-10 flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      placeholder="Optional skip reason (e.g. out of product)"
                      value={skipReasonInput}
                      onChange={(e) => setSkipReasonInput(e.target.value)}
                      className="flex-1 min-w-[150px] h-8 px-2.5 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-800"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        onSkipStep?.(step.stepKey, skipReasonInput);
                        setSkipPromptKey(null);
                      }}
                      className="px-2.5 h-8 rounded-xl bg-amber-600 text-white text-[11px] font-black cursor-pointer"
                    >
                      Confirm Skip
                    </button>
                  </div>
                )}

                {/* Expandable Usage / Why Included */}
                {isExpanded && (
                  <div className="mt-2 ml-10 p-2.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1 text-[11px] text-slate-600">
                    {step.description && (
                      <p className="font-semibold text-slate-800">{step.description}</p>
                    )}
                    {step.whyIncluded && (
                      <p>
                        <strong className="text-slate-800">Why included:</strong> {step.whyIncluded}
                      </p>
                    )}
                    {step.usageGuidance && (
                      <p>
                        <strong className="text-slate-800">How to use:</strong> {step.usageGuidance}
                      </p>
                    )}
                    {step.notes && (
                      <p>
                        <strong className="text-slate-800">Notes:</strong> {step.notes}
                      </p>
                    )}
                    {!step.description &&
                      !step.whyIncluded &&
                      !step.usageGuidance &&
                      !step.notes && <p>Part of your scheduled {headerTitle}.</p>}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </GlassCard>
    </motion.div>
  );
};

export default InteractiveCareRoutineCard;
