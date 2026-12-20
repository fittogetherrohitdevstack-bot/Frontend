import React, { useState, useEffect } from "react";
import { GlassCard } from "../ui/GlassCard";
import { Button } from "../ui/Button";
import { Skeleton } from "../ui/Skeleton";
import {
  Sun,
  Moon,
  Sparkles,
  Check,
  Clock,
  Ban,
  ChevronDown,
  ChevronUp,
  Plus,
  CheckCircle2,
  Save,
  Info,
} from "lucide-react";
import { motion } from "motion/react";
import { haptics } from "../../motion/Haptics";

const GROUP_META = {
  am: {
    label: "Morning Routine (AM)",
    icon: Sun,
    badgeBg: "bg-amber-100 text-amber-800 border-amber-200",
    accentBorder: "border-amber-200/80",
  },
  pm: {
    label: "Night Routine (PM)",
    icon: Moon,
    badgeBg: "bg-indigo-100 text-indigo-800 border-indigo-200",
    accentBorder: "border-indigo-200/80",
  },
  weekly: {
    label: "Weekly Care",
    icon: Sparkles,
    badgeBg: "bg-purple-100 text-purple-800 border-purple-200",
    accentBorder: "border-purple-200/80",
  },
  custom: {
    label: "Custom Routine",
    icon: Sparkles,
    badgeBg: "bg-emerald-100 text-emerald-800 border-emerald-200",
    accentBorder: "border-emerald-200/80",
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

export const SkinDailyTrackerTab = ({
  dayData,
  isLoading,
  pendingKeys = {},
  onToggleStep,
  onSkipStep,
  onSaveNotes,
  isSavingNotes,
  onOpenAiGenerator,
  onOpenCreateRoutine,
}) => {
  const [expandedKey, setExpandedKey] = useState(null);
  const [skipPromptKey, setSkipPromptKey] = useState(null);
  const [skipReasonInput, setSkipReasonInput] = useState("");
  const [notesDraft, setNotesDraft] = useState("");

  const log = dayData?.log;
  const summary = dayData?.summary || {
    totalScheduled: 0,
    totalCompleted: 0,
    totalSkipped: 0,
    amTotal: 0,
    amCompleted: 0,
    amPercent: 0,
    pmTotal: 0,
    pmCompleted: 0,
    pmPercent: 0,
    overallPercent: 0,
  };

  useEffect(() => {
    setNotesDraft(log?.notes || "");
  }, [log?.notes, dayData?.date]);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-36 w-full rounded-3xl" />
        <Skeleton className="h-52 w-full rounded-3xl" />
      </div>
    );
  }

  const steps = log?.steps || [];
  const remainingCount = Math.max(
    0,
    summary.totalScheduled - summary.totalCompleted - summary.totalSkipped
  );

  // Group steps cleanly preserving routine groups
  const groupedSections = ["am", "pm", "weekly", "custom"]
    .map((type) => ({
      type,
      meta: GROUP_META[type],
      items: steps.filter((s) => (s.routineType || "custom") === type),
    }))
    .filter((sec) => sec.items.length > 0);

  return (
    <div className="space-y-4">
      {/* Daily Overview Score Card */}
      <GlassCard className="p-4 sm:p-5 rounded-3xl bg-white/95 border-slate-200/90 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="text-[10px] font-black uppercase tracking-wider text-purple-700 block">
              Today&apos;s Skin Check-In • {dayData?.date || ""}
            </span>
            <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight mt-0.5">
              {summary.totalScheduled === 0
                ? "No routines scheduled today"
                : summary.overallPercent >= 100
                ? "All skincare complete! ✨"
                : `${summary.totalCompleted} of ${summary.totalScheduled} steps done`}
            </h2>
            {summary.totalScheduled > 0 && (
              <p className="text-xs font-semibold text-slate-500 mt-0.5">
                {remainingCount} remaining
                {summary.totalSkipped > 0 ? ` • ${summary.totalSkipped} skipped` : ""}
              </p>
            )}
          </div>

          <div className="w-16 h-16 sm:w-18 sm:h-18 rounded-2xl bg-gradient-to-br from-purple-600 to-indigo-600 text-white flex flex-col items-center justify-center shrink-0 shadow-md shadow-purple-600/20">
            <span className="text-lg sm:text-xl font-black tabular-nums leading-none">
              {summary.overallPercent}%
            </span>
            <span className="text-[9px] font-bold uppercase tracking-wider opacity-85 mt-0.5">
              Score
            </span>
          </div>
        </div>

        {/* Overall Progress Bar + AM / PM Split Pills */}
        {summary.totalScheduled > 0 && (
          <div className="space-y-2.5">
            <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${summary.overallPercent}%` }}
                transition={{ duration: 0.35 }}
                className="h-full bg-gradient-to-r from-purple-600 via-indigo-500 to-emerald-500 rounded-full"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="p-2.5 rounded-2xl bg-amber-50/80 border border-amber-200/80 space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-extrabold text-amber-900 flex items-center gap-1">
                    <Sun className="w-3.5 h-3.5 text-amber-600" /> Morning
                  </span>
                  <span className="font-black text-amber-950 tabular-nums">
                    {summary.amTotal > 0 ? `${summary.amPercent}%` : "—"}
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-amber-200/60 overflow-hidden">
                  <div
                    className="h-full bg-amber-500 rounded-full transition-all duration-300"
                    style={{ width: `${summary.amPercent}%` }}
                  />
                </div>
                <span className="text-[10px] font-bold text-amber-800/80 block">
                  {summary.amTotal > 0
                    ? `${summary.amCompleted}/${summary.amTotal} done`
                    : "Not scheduled"}
                </span>
              </div>

              <div className="p-2.5 rounded-2xl bg-indigo-50/80 border border-indigo-200/80 space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-extrabold text-indigo-900 flex items-center gap-1">
                    <Moon className="w-3.5 h-3.5 text-indigo-600" /> Night
                  </span>
                  <span className="font-black text-indigo-950 tabular-nums">
                    {summary.pmTotal > 0 ? `${summary.pmPercent}%` : "—"}
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-indigo-200/60 overflow-hidden">
                  <div
                    className="h-full bg-indigo-600 rounded-full transition-all duration-300"
                    style={{ width: `${summary.pmPercent}%` }}
                  />
                </div>
                <span className="text-[10px] font-bold text-indigo-800/80 block">
                  {summary.pmTotal > 0
                    ? `${summary.pmCompleted}/${summary.pmTotal} done`
                    : "Not scheduled"}
                </span>
              </div>
            </div>
          </div>
        )}
      </GlassCard>

      {/* Empty State when user has no active routines scheduled today */}
      {steps.length === 0 ? (
        <GlassCard className="p-6 sm:p-8 rounded-3xl bg-white/95 border-dashed border-slate-300 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center mx-auto">
            <Sparkles className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-black text-slate-900">
              Start Your Daily Skin Care Routine
            </h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Generate a simple morning &amp; night routine personalized by AI from your skin
              profile, or build your own step-by-step checklist.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 pt-1">
            <Button
              size="md"
              variant="primary"
              onClick={onOpenAiGenerator}
              className="justify-center text-xs font-black min-h-[44px]"
            >
              <Sparkles className="w-4 h-4 mr-1.5" /> Generate My Skin Routine with AI
            </Button>
            <Button
              size="md"
              variant="outline"
              onClick={onOpenCreateRoutine}
              className="justify-center text-xs font-black min-h-[44px]"
            >
              <Plus className="w-4 h-4 mr-1.5" /> Build Manually
            </Button>
          </div>
        </GlassCard>
      ) : (
        /* Interactive Routine Checklist Groups */
        <div className="space-y-4">
          {groupedSections.map((sec) => {
            const Icon = sec.meta.icon;
            const doneInSec = sec.items.filter((i) => i.status === "completed").length;
            return (
              <GlassCard
                key={sec.type}
                className={`p-3.5 sm:p-5 rounded-3xl bg-white/95 border ${sec.meta.accentBorder} shadow-2xs space-y-3`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 ${sec.meta.badgeBg}`}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-sm sm:text-base font-black text-slate-900 truncate">
                        {sec.meta.label}
                      </h3>
                      <span className="text-[11px] font-bold text-slate-500">
                        {doneInSec}/{sec.items.length} completed
                      </span>
                    </div>
                  </div>
                  {doneInSec === sec.items.length && sec.items.length > 0 && (
                    <span className="text-[10px] font-black uppercase px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1 shrink-0">
                      <CheckCircle2 className="w-3 h-3" /> Complete
                    </span>
                  )}
                </div>

                <div className="space-y-2">
                  {sec.items.map((step) => {
                    const isCompleted = step.status === "completed";
                    const isSkipped = step.status === "skipped";
                    const isMutating = Boolean(pendingKeys[step.stepKey]);
                    const isExpanded = expandedKey === step.stepKey;
                    const isSkippingHere = skipPromptKey === step.stepKey;

                    return (
                      <div
                        key={step.stepKey}
                        className={`p-2.5 sm:p-3 rounded-2xl border transition-all ${
                          isCompleted
                            ? "bg-emerald-50/75 border-emerald-300"
                            : isSkipped
                            ? "bg-slate-100/80 border-slate-200 opacity-75"
                            : "bg-slate-50/70 border-slate-200/90 hover:border-purple-300"
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          {/* Large one-hand comfortable checkbox button */}
                          <motion.button
                            whileTap={{ scale: 0.9 }}
                            type="button"
                            disabled={isMutating}
                            aria-label={
                              isCompleted
                                ? `Uncheck ${step.name}`
                                : `Mark ${step.name} completed`
                            }
                            onClick={() => {
                              haptics.tick();
                              onToggleStep?.(
                                step.stepKey,
                                isCompleted ? "pending" : "completed"
                              );
                            }}
                            className={`w-10 h-10 sm:w-11 sm:h-11 rounded-2xl flex items-center justify-center shrink-0 transition-all cursor-pointer disabled:opacity-60 ${
                              isCompleted
                                ? "bg-gradient-to-tr from-emerald-500 to-lime-500 text-white shadow-sm shadow-emerald-500/25"
                                : "bg-white border-2 border-slate-300 text-transparent hover:border-purple-500"
                            }`}
                          >
                            <Check className="w-5 h-5 stroke-[3]" />
                          </motion.button>

                          {/* Step Details */}
                          <div
                            onClick={() =>
                              setExpandedKey(isExpanded ? null : step.stepKey)
                            }
                            className="flex-1 min-w-0 cursor-pointer select-none"
                          >
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`text-sm font-black leading-snug ${
                                  isCompleted
                                    ? "text-emerald-950 line-through decoration-emerald-500/60"
                                    : isSkipped
                                    ? "text-slate-500 line-through"
                                    : "text-slate-900"
                                }`}
                              >
                                {step.name}
                              </span>
                              {step.isOptional && (
                                <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-slate-200/80 text-slate-600">
                                  Optional
                                </span>
                              )}
                              {step.category && step.category !== "other" && (
                                <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-purple-100/80 text-purple-700">
                                  {step.category.replace("_", " ")}
                                </span>
                              )}
                            </div>

                            {step.productName && (
                              <p className="text-xs font-bold text-slate-600 truncate mt-0.5">
                                {step.productName}
                              </p>
                            )}

                            <div className="flex flex-wrap items-center gap-2 mt-1 text-[10px] font-bold text-slate-500">
                              <span className="inline-flex items-center gap-0.5">
                                <Clock className="w-3 h-3" /> {step.estimatedMinutes || 2} min
                              </span>
                              {step.scheduledTime && <span>• {step.scheduledTime}</span>}
                              {isCompleted && step.completedAt && (
                                <span className="text-emerald-700 font-extrabold">
                                  • Done at {formatTimestamp(step.completedAt)}
                                </span>
                              )}
                              {isSkipped && (
                                <span className="text-amber-700 font-extrabold">
                                  • Skipped{step.skipReason ? `: ${step.skipReason}` : ""}
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Quick Actions (Expand / Skip / Restore) */}
                          <div className="flex items-center gap-1 shrink-0">
                            {isSkipped ? (
                              <button
                                type="button"
                                disabled={isMutating}
                                onClick={() => onToggleStep?.(step.stepKey, "pending")}
                                className="px-2 py-1.5 rounded-xl bg-white border border-slate-200 text-[10px] font-black text-slate-700 hover:bg-slate-50 cursor-pointer"
                              >
                                Restore
                              </button>
                            ) : (
                              !isCompleted && (
                                <button
                                  type="button"
                                  title="Skip today"
                                  onClick={() => {
                                    setSkipPromptKey(
                                      isSkippingHere ? null : step.stepKey
                                    );
                                    setSkipReasonInput("");
                                  }}
                                  className="w-8 h-8 rounded-xl bg-white border border-slate-200 text-slate-400 hover:text-amber-700 hover:border-amber-300 flex items-center justify-center cursor-pointer"
                                >
                                  <Ban className="w-3.5 h-3.5" />
                                </button>
                              )
                            )}
                            <button
                              type="button"
                              aria-label="Toggle step info"
                              onClick={() =>
                                setExpandedKey(isExpanded ? null : step.stepKey)
                              }
                              className="w-8 h-8 rounded-xl bg-white border border-slate-200 text-slate-400 hover:text-purple-700 flex items-center justify-center cursor-pointer"
                            >
                              {isExpanded ? (
                                <ChevronUp className="w-4 h-4" />
                              ) : (
                                <ChevronDown className="w-4 h-4" />
                              )}
                            </button>
                          </div>
                        </div>

                        {/* Optional Skip Input Row */}
                        {isSkippingHere && !isCompleted && (
                          <div className="mt-2.5 pt-2.5 border-t border-slate-200/80 flex flex-wrap items-center gap-2">
                            <input
                              type="text"
                              placeholder="Optional reason (e.g. out of serum, sensitive today)"
                              value={skipReasonInput}
                              onChange={(e) => setSkipReasonInput(e.target.value)}
                              className="flex-1 min-w-[160px] h-9 px-3 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-800"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                onSkipStep?.(step.stepKey, skipReasonInput);
                                setSkipPromptKey(null);
                              }}
                              className="px-3 h-9 rounded-xl bg-amber-600 text-white text-xs font-black cursor-pointer"
                            >
                              Confirm Skip
                            </button>
                          </div>
                        )}

                        {/* Expanded Guidance / Description / Why Included */}
                        {isExpanded && (
                          <div className="mt-2.5 pt-2.5 border-t border-slate-200/70 space-y-1.5 text-xs text-slate-600">
                            {step.description && (
                              <p className="font-medium text-slate-700">{step.description}</p>
                            )}
                            {step.whyIncluded && (
                              <p className="text-[11px] bg-purple-50/80 border border-purple-200/60 px-2.5 py-1.5 rounded-xl text-purple-950 font-medium flex items-start gap-1.5">
                                <Info className="w-3.5 h-3.5 text-purple-600 shrink-0 mt-0.5" />
                                <span>
                                  <strong>Why included:</strong> {step.whyIncluded}
                                </span>
                              </p>
                            )}
                            {step.usageGuidance && (
                              <p className="text-[11px] text-slate-500">
                                <strong>How to use:</strong> {step.usageGuidance}
                              </p>
                            )}
                            {step.notes && (
                              <p className="text-[11px] text-slate-500">
                                <strong>Notes:</strong> {step.notes}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}

      {/* Daily Skin Reflection Notes */}
      <GlassCard className="p-3.5 sm:p-4 rounded-3xl bg-white/95 border-slate-200/90 space-y-2">
        <label className="text-xs font-black text-slate-800 block">
          Daily Skin Notes (optional)
        </label>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            placeholder="e.g. Skin felt calmer today, remembered sunscreen..."
            value={notesDraft}
            onChange={(e) => setNotesDraft(e.target.value)}
            className="flex-1 h-10 px-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-900 focus:outline-none focus:border-purple-400"
          />
          <Button
            size="sm"
            variant="secondary"
            isLoading={isSavingNotes}
            onClick={() => onSaveNotes?.(notesDraft)}
            className="min-h-[40px] px-4 text-xs font-black justify-center shrink-0"
          >
            <Save className="w-3.5 h-3.5 mr-1.5" /> Save Note
          </Button>
        </div>
      </GlassCard>
    </div>
  );
};

export default SkinDailyTrackerTab;
