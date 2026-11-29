import React, { useState, useEffect, useMemo } from "react";
import { Sheet } from "../ui/Sheet";
import { Button } from "../ui/Button";
import {
  Sparkles,
  Check,
  ChevronDown,
  ChevronUp,
  Dumbbell,
  History,
  RotateCcw,
  Video,
  Zap,
  Flame,
  Calendar,
} from "lucide-react";
import { haptics } from "../../motion/Haptics";
import { motion, AnimatePresence } from "motion/react";

export const ReusePreviousExercisesModal = ({
  open,
  onOpenChange,
  workoutName = "Workout",
  previousSession = null,
  isLoading = false,
  onConfirmReuse,
  onStartFresh,
}) => {
  const exercises = previousSession?.exercises || [];

  // Track selection state by index
  const [selectedIndices, setSelectedIndices] = useState([]);
  const [expandedIndices, setExpandedIndices] = useState({});

  // Reset/initialize selection whenever previousSession changes or modal opens
  useEffect(() => {
    if (open && exercises.length > 0) {
      setSelectedIndices(exercises.map((_, i) => i));
      setExpandedIndices({});
    }
  }, [open, exercises]);

  const toggleSelect = (index) => {
    haptics.tick();
    setSelectedIndices((prev) =>
      prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index]
    );
  };

  const handleSelectAll = () => {
    haptics.tick();
    if (selectedIndices.length === exercises.length) {
      setSelectedIndices([]);
    } else {
      setSelectedIndices(exercises.map((_, i) => i));
    }
  };

  const toggleExpand = (index, e) => {
    e.stopPropagation();
    haptics.tick();
    setExpandedIndices((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };

  const selectedCount = selectedIndices.length;
  const isAllSelected = selectedCount === exercises.length && exercises.length > 0;

  const handleApply = () => {
    haptics.goal();
    const chosenExercises = selectedIndices
      .map((i) => exercises[i])
      .filter(Boolean);

    onConfirmReuse?.({
      exercises: chosenExercises,
      mode: isAllSelected ? "all" : "selected",
      previousSessionId: previousSession?._id,
      previousDate: previousSession?.date,
    });
  };

  const handleFresh = () => {
    haptics.selection();
    onStartFresh?.();
  };

  const displayName = previousSession?.workoutName || workoutName || "Workout";

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={`Your Previous ${displayName}`}
      description={
        previousSession
          ? `Last performed on ${previousSession.date} • ${exercises.length} exercises • ${previousSession.totalVolumeKg || 0} kg volume`
          : "Previous workout session detected"
      }
    >
      <div className="space-y-4 pb-6">
        {/* Hero Context Banner */}
        <div className="p-4 rounded-2xl bg-gradient-to-br from-purple-500/10 via-purple-500/5 to-transparent border border-purple-200/80 space-y-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-purple-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <Sparkles className="w-4 h-4 fill-white" />
            </div>
            <div>
              <h4 className="font-black text-slate-900 text-sm">
                Recurring {displayName} Detected
              </h4>
              <p className="text-xs text-slate-500 font-medium">
                Choose to reuse your previous exercises with their starting weights and reps, or start fresh.
              </p>
            </div>
          </div>

          {/* Quick Selection Toggle */}
          {exercises.length > 0 && (
            <div className="flex items-center justify-between pt-2 border-t border-purple-100 text-xs">
              <span className="font-extrabold text-slate-700">
                Selected {selectedCount} of {exercises.length} exercises
              </span>
              <button
                type="button"
                onClick={handleSelectAll}
                className="text-purple-700 hover:text-purple-900 font-bold underline cursor-pointer"
              >
                {isAllSelected ? "Deselect All" : "Select All"}
              </button>
            </div>
          )}
        </div>

        {/* Exercises Checklist */}
        <div className="space-y-2.5 pb-24 sm:pb-2">
          {isLoading ? (
            <div className="space-y-2 py-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-16 rounded-2xl bg-slate-100 animate-pulse" />
              ))}
            </div>
          ) : exercises.length === 0 ? (
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-1.5">
              <Dumbbell className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="font-extrabold text-slate-700 text-xs">No previous exercises recorded</p>
              <p className="text-[11px] text-slate-400">
                Start fresh and your new exercises will be saved for your next recurring session!
              </p>
            </div>
          ) : (
            exercises.map((ex, idx) => {
              const isChecked = selectedIndices.includes(idx);
              const isExpanded = Boolean(expandedIndices[idx]);
              const sets = ex.sets || [];

              return (
                <div
                  key={idx}
                  onClick={() => toggleSelect(idx)}
                  className={`p-3 sm:p-3.5 rounded-2xl border transition-all cursor-pointer select-none space-y-2 active:scale-[0.99] ${
                    isChecked
                      ? "bg-purple-50/70 border-purple-300 shadow-2xs"
                      : "bg-white border-slate-200 opacity-60 hover:opacity-90"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-start gap-3 min-w-0">
                      {/* Mobile-Friendly Checkbox */}
                      <div
                        className={`w-6 h-6 rounded-xl flex items-center justify-center font-bold text-xs mt-0.5 shrink-0 transition-colors ${
                          isChecked
                            ? "bg-purple-600 text-white shadow-xs"
                            : "border-2 border-slate-300 bg-white"
                        }`}
                      >
                        {isChecked && <Check className="w-4 h-4 stroke-[3]" />}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h4 className="font-black text-sm text-slate-900 truncate">
                            {ex.name}
                          </h4>
                          {ex.primaryMuscle && (
                            <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-purple-100 text-purple-800">
                              {ex.primaryMuscle}
                            </span>
                          )}
                          {ex.videoUrl ? (
                            <span className="inline-flex items-center gap-0.5 text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-slate-900 text-white">
                              <Video className="w-2.5 h-2.5" /> Video
                            </span>
                          ) : ex.gifUrl ? (
                            <span className="inline-flex items-center gap-0.5 text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-amber-500 text-white">
                              <Zap className="w-2.5 h-2.5 fill-current" /> GIF
                            </span>
                          ) : null}
                        </div>

                        {/* Last Performed Summary */}
                        <div className="text-xs text-slate-600 font-semibold mt-0.5">
                          Last performed:{" "}
                          <strong className="text-purple-800 font-black">
                            {ex.lastPerformedText || `${sets.length} sets`}
                          </strong>
                        </div>
                      </div>
                    </div>

                    {/* Touch-Friendly Expand/Collapse Sets Toggle (min 36x36) */}
                    {sets.length > 0 && (
                      <button
                        type="button"
                        onClick={(e) => toggleExpand(idx, e)}
                        className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                        title={isExpanded ? "Hide sets" : "Show sets"}
                      >
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </button>
                    )}
                  </div>

                  {/* Sets Breakdown Details */}
                  {isExpanded && sets.length > 0 && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      className="pt-2 border-t border-purple-100/80 flex flex-wrap gap-1.5"
                    >
                      {sets.map((s, sIdx) => (
                        <span
                          key={sIdx}
                          className="text-[11px] font-bold px-2 py-1 rounded-lg bg-white border border-purple-200 text-slate-800 flex items-center gap-1 shadow-2xs"
                        >
                          <span className="text-[9px] text-slate-400">#{s.setNumber || sIdx + 1}:</span>
                          {s.weight} kg × {s.reps} reps
                        </span>
                      ))}
                    </motion.div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Sticky Mobile Bottom Bar (Thumb Ergonomics) */}
        <div className="sticky bottom-0 -mx-4 sm:-mx-6 -mb-6 px-4 sm:px-6 py-3 bg-white/95 backdrop-blur-md border-t border-slate-200/90 shadow-[0_-8px_24px_rgba(0,0,0,0.06)] space-y-2 z-20">
          <Button
            type="button"
            variant="primary"
            disabled={selectedCount === 0 || isLoading}
            onClick={handleApply}
            className="w-full min-h-[48px] justify-center font-black text-xs sm:text-sm shadow-lg shadow-purple-600/20 active:scale-[0.98]"
          >
            <Sparkles className="w-4 h-4 mr-2 fill-current" />
            <span className="truncate">
              {isAllSelected
                ? `Reuse All Previous Exercises (${exercises.length})`
                : `Start Workout with Selected (${selectedCount})`}
            </span>
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={handleFresh}
            className="w-full min-h-[44px] justify-center text-xs font-bold text-slate-600 hover:text-slate-900 border-slate-200"
          >
            <RotateCcw className="w-3.5 h-3.5 mr-1.5" /> Start Fresh (Skip Suggestions)
          </Button>
        </div>
      </div>
    </Sheet>
  );
};

export default ReusePreviousExercisesModal;