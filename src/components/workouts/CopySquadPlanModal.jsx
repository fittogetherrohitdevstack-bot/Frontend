import React, { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Sheet } from "../ui/Sheet";
import { Button } from "../ui/Button";
import { Avatar } from "../ui/Avatar";
import { workoutApi } from "../../api/endpoints";
import { useGroup } from "../../context/GroupContext";
import { haptics } from "../../motion/Haptics";
import { motion, AnimatePresence } from "motion/react";
import {
  Users,
  Dumbbell,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Plus,
  Coffee,
  Calendar,
  Sparkles,
  ArrowRight,
  RefreshCw,
} from "lucide-react";

const STATUS_BADGE = {
  live_session: {
    label: "Live Now",
    className: "bg-emerald-100 text-emerald-800 border-emerald-200",
  },
  completed_session: {
    label: "Crushed Today",
    className: "bg-lime-100 text-lime-800 border-lime-300",
  },
  active_plan: {
    label: "Today's Plan",
    className: "bg-purple-100 text-purple-800 border-purple-200",
  },
  rest: {
    label: "Rest Day",
    className: "bg-sky-100 text-sky-800 border-sky-200",
  },
  none: {
    label: "No Plan",
    className: "bg-slate-100 text-slate-600 border-slate-200",
  },
};

export const CopySquadPlanModal = ({
  open,
  onOpenChange,
  hasExistingExercises = false,
  onCopyPlan,
}) => {
  const { activeGroup } = useGroup();
  const [selectedMateId, setSelectedMateId] = useState(null);
  const [selectedIndices, setSelectedIndices] = useState([]);

  const {
    data,
    isLoading,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ["squad-today-plans", activeGroup?._id || "all"],
    queryFn: async () => {
      const res = await workoutApi.getSquadTodayPlans(
        activeGroup?._id ? { groupId: activeGroup._id } : undefined
      );
      return res.data?.data;
    },
    enabled: open,
    staleTime: 15000,
  });

  const hasSquad = data?.hasSquad ?? true;
  const teammates = useMemo(() => data?.teammates || [], [data]);

  // Reset selection when closed
  useEffect(() => {
    if (!open) {
      setSelectedMateId(null);
      setSelectedIndices([]);
    }
  }, [open]);

  // Auto-select the first teammate who has copyable exercises when loaded
  useEffect(() => {
    if (!open || teammates.length === 0) return;
    setSelectedMateId((prev) => {
      if (prev) return prev;
      const firstReady = teammates.find((t) => t.exercisesCount > 0);
      if (firstReady) {
        setSelectedIndices(firstReady.exercises.map((_, idx) => idx));
        return firstReady.userId;
      }
      return prev;
    });
  }, [open, teammates]);

  const handleSelectTeammate = (mate) => {
    if (mate.exercisesCount === 0) return;
    haptics.tick();
    if (selectedMateId === mate.userId) {
      setSelectedMateId(null);
      setSelectedIndices([]);
    } else {
      setSelectedMateId(mate.userId);
      setSelectedIndices(mate.exercises.map((_, idx) => idx));
    }
  };

  const toggleExerciseIndex = (idx) => {
    haptics.tick();
    setSelectedIndices((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    );
  };

  const activeMate = teammates.find((t) => t.userId === selectedMateId) || null;
  const activeExercises = activeMate?.exercises || [];
  const allSelected =
    activeExercises.length > 0 && selectedIndices.length === activeExercises.length;

  const handleToggleAll = () => {
    haptics.tick();
    if (allSelected) {
      setSelectedIndices([]);
    } else {
      setSelectedIndices(activeExercises.map((_, idx) => idx));
    }
  };

  const handleConfirmCopy = (mode = "replace") => {
    if (!activeMate || selectedIndices.length === 0) return;
    haptics.goal();
    const chosenExercises = selectedIndices
      .sort((a, b) => a - b)
      .map((i) => activeExercises[i])
      .filter(Boolean);

    onCopyPlan?.({
      teammate: activeMate,
      workoutName: activeMate.workoutName || `${activeMate.name}'s Workout`,
      targetMuscles: activeMate.targetMuscles || [],
      exercises: chosenExercises,
      mode, // "replace" | "append"
    });
    onOpenChange?.(false);
  };

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title="Copy Squad Mate's Today Plan"
      description="Train alongside your squad by copying a teammate's routine into your session"
    >
      <div className="space-y-4 pb-8 sm:pb-4">
        {/* Top Context Banner + Refresh */}
        <div className="p-3.5 rounded-2xl bg-gradient-to-br from-purple-50 via-indigo-50/70 to-white border border-purple-200/80 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-purple-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <Users className="w-4 h-4 stroke-[2.5]" />
            </div>
            <div className="min-w-0">
              <h4 className="text-xs sm:text-sm font-black text-slate-900 truncate">
                {activeGroup?.name ? `${activeGroup.name} Routines` : "Squad Today's Routines"}
              </h4>
              <p className="text-[11px] text-slate-500 font-medium truncate">
                Your own previous weights &amp; PRs stay synced automatically
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              haptics.tick();
              refetch();
            }}
            disabled={isFetching}
            className="w-8 h-8 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-purple-700 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
            title="Refresh squad plans"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? "animate-spin" : ""}`} />
          </button>
        </div>

        {/* Loading State */}
        {isLoading ? (
          <div className="space-y-2.5 py-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-20 rounded-2xl bg-slate-100 animate-pulse" />
            ))}
          </div>
        ) : !hasSquad ? (
          <div className="p-6 rounded-3xl bg-slate-50 border border-slate-200 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-purple-100 text-purple-600 flex items-center justify-center mx-auto">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-black text-slate-900">Join a Squad First</h4>
              <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                Join or create a fitness squad to see and copy your teammates' daily workout plans.
              </p>
            </div>
            <Link
              to="/group"
              onClick={() => onOpenChange?.(false)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 text-white text-xs font-black hover:bg-purple-700 transition-colors"
            >
              <span>Open Squad Hub</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : teammates.length === 0 ? (
          <div className="p-6 rounded-3xl bg-slate-50 border border-slate-200 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-200/70 text-slate-500 flex items-center justify-center mx-auto">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-black text-slate-900">No Teammates in Squad Yet</h4>
              <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                Invite friends to your squad so you can copy each other's workout plans in one tap.
              </p>
            </div>
            <Link
              to="/group"
              onClick={() => onOpenChange?.(false)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-black hover:bg-slate-800 transition-colors"
            >
              <span>Invite Teammates</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : (
          <div className="space-y-2.5">
            {teammates.map((mate) => {
              const isSelected = selectedMateId === mate.userId;
              const badge = STATUS_BADGE[mate.source] || STATUS_BADGE[mate.status] || STATUS_BADGE.none;
              const canCopy = mate.exercisesCount > 0;

              return (
                <div
                  key={mate.userId}
                  className={`rounded-2xl border transition-all overflow-hidden ${
                    isSelected
                      ? "bg-white border-purple-400 ring-2 ring-purple-500/20 shadow-md"
                      : canCopy
                      ? "bg-white border-slate-200/90 hover:border-purple-200 shadow-2xs"
                      : "bg-slate-50/80 border-slate-200/70 opacity-75"
                  }`}
                >
                  {/* Teammate Card Header */}
                  <button
                    type="button"
                    disabled={!canCopy}
                    onClick={() => handleSelectTeammate(mate)}
                    className={`w-full p-3.5 flex items-center justify-between gap-3 text-left ${
                      canCopy ? "cursor-pointer" : "cursor-not-allowed"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar
                        src={mate.profileImage}
                        name={mate.name}
                        size="md"
                        ringColor={mate.source === "live_session" ? "lime" : "purple"}
                      />
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-sm font-black text-slate-900 truncate">
                            {mate.name}
                          </span>
                          <span
                            className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                        </div>

                        {canCopy ? (
                          <p className="text-xs font-bold text-purple-700 truncate">
                            {mate.workoutName} · {mate.exercisesCount} exercises
                          </p>
                        ) : mate.status === "rest" ? (
                          <p className="text-xs font-medium text-sky-700 flex items-center gap-1">
                            <Coffee className="w-3 h-3" /> Rest &amp; Recovery Day
                          </p>
                        ) : (
                          <p className="text-xs font-medium text-slate-400">
                            No workout planned for today
                          </p>
                        )}

                        {mate.targetMuscles?.length > 0 && (
                          <div className="flex flex-wrap gap-1 pt-0.5">
                            {mate.targetMuscles.slice(0, 4).map((m) => (
                              <span
                                key={m}
                                className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-600"
                              >
                                {m}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {canCopy && (
                      <div className="shrink-0 w-8 h-8 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
                        {isSelected ? (
                          <ChevronUp className="w-4 h-4 text-purple-700" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </div>
                    )}
                  </button>

                  {/* Expanded Exercises Checklist */}
                  <AnimatePresence>
                    {isSelected && canCopy && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden border-t border-slate-100 bg-slate-50/70"
                      >
                        <div className="p-3.5 space-y-2.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-extrabold text-slate-700">
                              Selected {selectedIndices.length} of {mate.exercises.length} exercises
                            </span>
                            <button
                              type="button"
                              onClick={handleToggleAll}
                              className="text-purple-700 hover:text-purple-900 font-bold underline cursor-pointer"
                            >
                              {allSelected ? "Deselect All" : "Select All"}
                            </button>
                          </div>

                          <div className="space-y-1.5 max-h-56 overflow-y-auto pr-0.5">
                            {mate.exercises.map((ex, idx) => {
                              const checked = selectedIndices.includes(idx);
                              return (
                                <button
                                  key={`${ex.name}_${idx}`}
                                  type="button"
                                  onClick={() => toggleExerciseIndex(idx)}
                                  className={`w-full p-2.5 rounded-xl border text-left flex items-center justify-between gap-2.5 transition-all cursor-pointer ${
                                    checked
                                      ? "bg-white border-purple-300 shadow-2xs"
                                      : "bg-slate-100/60 border-slate-200/70 opacity-60"
                                  }`}
                                >
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <div
                                      className={`w-5 h-5 rounded-md flex items-center justify-center border shrink-0 transition-colors ${
                                        checked
                                          ? "bg-purple-600 border-purple-600 text-white"
                                          : "bg-white border-slate-300"
                                      }`}
                                    >
                                      {checked && <Check className="w-3 h-3 stroke-[3]" />}
                                    </div>
                                    <div className="min-w-0">
                                      <p className="text-xs font-black text-slate-900 truncate">
                                        {ex.name}
                                      </p>
                                      <p className="text-[10px] text-slate-500 font-medium">
                                        {ex.targetSets || ex.sets?.length || 3} sets ×{" "}
                                        {ex.targetReps || ex.sets?.[0]?.reps || 10} reps
                                        {ex.primaryMuscle ? ` · ${ex.primaryMuscle}` : ""}
                                      </p>
                                    </div>
                                  </div>
                                  {ex.previousPerformance?.bestWeight > 0 && (
                                    <span className="text-[9px] font-black text-lime-800 bg-lime-100 px-1.5 py-0.5 rounded-md shrink-0">
                                      Your PR: {ex.previousPerformance.bestWeight}kg
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                          </div>

                          {/* Action Buttons */}
                          <div className="flex flex-col sm:flex-row gap-2 pt-1.5">
                            <Button
                              size="md"
                              variant="primary"
                              disabled={selectedIndices.length === 0}
                              onClick={() => handleConfirmCopy("replace")}
                              className="flex-1 min-h-[44px] font-black text-xs justify-center shadow-md shadow-purple-600/20"
                            >
                              <Copy className="w-3.5 h-3.5 mr-1.5" />
                              <span>
                                {hasExistingExercises
                                  ? `Replace Session (${selectedIndices.length})`
                                  : `Copy & Use Plan (${selectedIndices.length})`}
                              </span>
                            </Button>

                            {hasExistingExercises && (
                              <Button
                                size="md"
                                variant="secondary"
                                disabled={selectedIndices.length === 0}
                                onClick={() => handleConfirmCopy("append")}
                                className="sm:w-auto min-h-[44px] font-black text-xs justify-center"
                              >
                                <Plus className="w-3.5 h-3.5 mr-1 stroke-[3]" />
                                <span>Add to Current</span>
                              </Button>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Sheet>
  );
};

export default CopySquadPlanModal;
