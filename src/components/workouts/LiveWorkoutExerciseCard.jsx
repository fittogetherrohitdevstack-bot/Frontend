import React, { useState, useMemo } from "react";
import { GlassCard } from "../ui/GlassCard";
import { ExerciseMedia } from "./ExerciseMedia";
import {
  Plus,
  Trash2,
  Copy,
  ChevronDown,
  ChevronUp,
  Dumbbell,
  History,
  Check,
  Info,
  Repeat,
  Lightbulb,
  Play,
  Film,
  SlidersHorizontal,
  ArrowUpRight,
  HelpCircle,
  AlertCircle,
  Flame,
  Users,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { haptics } from "../../motion/Haptics";
import {
  DEFAULT_PROGRESSION_RULE,
  RIR_OPTIONS,
  computeUnassistedReps,
  evaluateDoubleProgression,
  formatRirLabel,
  normalizeExerciseKey,
  validateSetForUI,
} from "../../utils/progression";

export const LiveWorkoutExerciseCard = ({
  exercise,
  exIdx,
  exerciseMeta = null,
  plannedChange = null,
  onChangePlannedWeight,
  onResolveIntention,
  onApplyPendingWeight,
  onSaveProgressionRule,
  readOnlyHistoryActions = false,
  onToggleSet,
  onUpdateSet,
  onStepValue,
  onAddSet,
  onRemoveSet,
  onCopyPreviousSet,
  onCopyAllPreviousSets,
  onRemoveExercise,
  onReplaceExercise,
  onInspectExercise,
  onViewHistory,
}) => {
  const [isExpanded, setIsExpanded] = useState(true);
  const [showDemo, setShowDemo] = useState(false);
  const [showNotes, setShowNotes] = useState(Boolean(exercise.notes));
  const [dismissSuggestion, setDismissSuggestion] = useState(false);
  const [showRirTooltip, setShowRirTooltip] = useState(false);
  const [showAssistedTooltip, setShowAssistedTooltip] = useState(false);
  const [showRuleEditor, setShowRuleEditor] = useState(false);
  const [editingPendingWeight, setEditingPendingWeight] = useState(false);
  const [customPendingInput, setCustomPendingInput] = useState("");

  const prevPerf = exercise.previousPerformance;
  const prevSets = prevPerf?.sets || [];
  const hasPrevious = Boolean(prevPerf && prevSets.length > 0);

  const completedSetsCount = (exercise.sets || []).filter((s) => s.completed).length;
  const totalSetsCount = (exercise.sets || []).length;

  const activeRule = exerciseMeta?.rule || DEFAULT_PROGRESSION_RULE;
  const [ruleDraft, setRuleDraft] = useState({
    minReps: activeRule.minReps || 8,
    maxReps: activeRule.maxReps || 12,
    incrementKg: activeRule.incrementKg || 2.5,
    targetRirMin: activeRule.targetRirMin ?? 1,
  });

  const progression = useMemo(
    () =>
      evaluateDoubleProgression({
        previousSets: prevSets,
        currentSets: (exercise.sets || []).filter((s) => s.completed),
        rule: activeRule,
      }),
    [prevSets, exercise.sets, activeRule]
  );

  const pendingIntention = exerciseMeta?.pendingIntention || null;

  const topCurrentWeight = useMemo(() => {
    const weights = (exercise.sets || [])
      .filter((s) => s.setType !== "warmup")
      .map((s) => Number(s.weight) || 0);
    if (weights.length > 0) return Math.max(...weights);
    return Number(prevPerf?.bestWeight) || 0;
  }, [exercise.sets, prevPerf]);

  const hasMedia = Boolean(
    exercise.videoUrl ||
      exercise.videoUrlFemale ||
      exercise.gifUrl ||
      (exercise.images && exercise.images.length > 0)
  );

  const isNextWeightChecked = Boolean(plannedChange?.applyNextSession);

  const handleToggleNextWeightCheckbox = (checked) => {
    haptics.selection();
    const defaultSuggested =
      progression?.suggestedNextWeight && progression.suggestedNextWeight > topCurrentWeight
        ? progression.suggestedNextWeight
        : Math.round((topCurrentWeight + (activeRule.incrementKg || 2.5)) * 4) / 4;

    onChangePlannedWeight?.({
      exerciseId: exercise.exerciseId || null,
      exerciseKey: normalizeExerciseKey(exercise.name, exercise.exerciseId),
      exerciseName: exercise.name,
      currentWeight: topCurrentWeight,
      applyNextSession: checked,
      proposedWeight: checked
        ? plannedChange?.proposedWeight ?? defaultSuggested
        : plannedChange?.proposedWeight ?? null,
      note: plannedChange?.note || "",
    });
  };

  const progressionBadgeStyle =
    progression.status === "ready_to_increase"
      ? "bg-emerald-50 border-emerald-200 text-emerald-900"
      : progression.status === "consolidate"
      ? "bg-amber-50 border-amber-200 text-amber-900"
      : progression.status === "rebuild"
      ? "bg-rose-50 border-rose-200 text-rose-900"
      : "bg-purple-50/80 border-purple-200/80 text-purple-900";

  return (
    <GlassCard className="p-3 sm:p-5 border-slate-200/90 shadow-sm space-y-3 rounded-3xl overflow-hidden">
      {/* Exercise Header */}
      <div className="flex items-start justify-between gap-2">
        <div
          onClick={() => {
            if (hasMedia) {
              haptics.tick();
              setShowDemo(!showDemo);
            }
          }}
          className="flex items-center gap-2.5 min-w-0 cursor-pointer group"
        >
          {/* Media Thumbnail with Play Overlay */}
          <div className="w-11 h-11 sm:w-14 sm:h-14 rounded-2xl bg-purple-50 border border-purple-200/80 overflow-hidden shrink-0 flex items-center justify-center relative shadow-2xs group-hover:border-purple-400 transition-colors">
            {hasMedia ? (
              <>
                {exercise.thumbnailUrl || exercise.gifUrl || exercise.images?.[0] ? (
                  <img
                    src={exercise.thumbnailUrl || exercise.gifUrl || exercise.images?.[0]}
                    alt={exercise.name}
                    loading="lazy"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      if (exercise.gifUrl && e.target.src !== exercise.gifUrl) {
                        e.target.src = exercise.gifUrl;
                      } else {
                        e.target.style.display = "none";
                      }
                    }}
                  />
                ) : (
                  <Dumbbell className="w-5 h-5 text-purple-600" />
                )}
                <div className="absolute inset-0 bg-black/25 flex items-center justify-center group-hover:bg-black/10 transition-colors">
                  <div className="w-5 h-5 rounded-full bg-white/90 text-purple-700 flex items-center justify-center shadow-xs">
                    <Play className="w-2.5 h-2.5 fill-purple-700 ml-0.5" />
                  </div>
                </div>
              </>
            ) : (
              <Dumbbell className="w-5 h-5 text-purple-600" />
            )}
          </div>

          <div className="min-w-0">
            <h3 className="font-black text-slate-900 text-sm sm:text-base leading-tight truncate group-hover:text-purple-700 transition-colors">
              {exercise.name}
            </h3>
            <div className="flex flex-wrap items-center gap-1.5 mt-1">
              <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-purple-100 text-purple-700">
                {exercise.primaryMuscle || "Full Body"}
              </span>
              <span className="text-[10px] font-bold text-slate-500">
                • {completedSetsCount}/{totalSetsCount} Done
              </span>
              {pendingIntention && (
                <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 border border-amber-200 flex items-center gap-0.5">
                  <ArrowUpRight className="w-3 h-3" /> Planned{" "}
                  {pendingIntention.proposedWeight != null
                    ? `${pendingIntention.proposedWeight} kg`
                    : "Bump"}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Top Exercise Action Controls */}
        <div className="flex items-center gap-1 shrink-0">
          {!readOnlyHistoryActions && (
            <button
              type="button"
              title="Form & Instructions"
              onClick={() => onInspectExercise?.(exercise)}
              className="w-8 h-8 rounded-xl bg-slate-100 text-slate-600 hover:text-purple-600 hover:bg-purple-100 flex items-center justify-center transition-colors cursor-pointer"
            >
              <Info className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            title="Replace Exercise"
            onClick={() => onReplaceExercise?.(exIdx)}
            className="w-8 h-8 rounded-xl bg-slate-100 text-slate-600 hover:text-indigo-600 hover:bg-indigo-100 flex items-center justify-center transition-colors cursor-pointer"
          >
            <Repeat className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Remove Exercise"
            onClick={() => onRemoveExercise?.(exIdx)}
            className="w-8 h-8 rounded-xl bg-slate-100 text-slate-400 hover:text-rose-600 hover:bg-rose-100 flex items-center justify-center transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            aria-label={isExpanded ? "Collapse exercise" : "Expand exercise"}
            className="w-8 h-8 rounded-xl bg-slate-100 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-colors cursor-pointer"
          >
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Form Demo Video/GIF Toggle Button */}
      {hasMedia && (
        <div className="pt-0.5">
          <button
            type="button"
            onClick={() => {
              haptics.tick();
              setShowDemo(!showDemo);
            }}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-2xl text-xs font-black transition-all cursor-pointer border ${
              showDemo
                ? "bg-purple-600 text-white border-purple-600 shadow-sm shadow-purple-600/25"
                : "bg-purple-50/90 text-purple-800 hover:bg-purple-100 border-purple-200/90"
            }`}
          >
            <div className="flex items-center gap-2">
              <Film className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>{showDemo ? "Hide Form Demonstration" : "Watch Video / GIF Demo"}</span>
            </div>
            <div className="flex items-center gap-1.5">
              {exercise.videoUrl ? (
                <span
                  className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${
                    showDemo ? "bg-white/20 text-white" : "bg-purple-200 text-purple-900"
                  }`}
                >
                  HD Video
                </span>
              ) : exercise.gifUrl ? (
                <span
                  className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${
                    showDemo ? "bg-white/20 text-white" : "bg-purple-200 text-purple-900"
                  }`}
                >
                  Animated GIF
                </span>
              ) : null}
              {showDemo ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </div>
          </button>

          <AnimatePresence>
            {showDemo && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-2.5 rounded-2xl overflow-hidden border border-purple-200 shadow-md bg-slate-950"
              >
                <ExerciseMedia
                  exercise={exercise}
                  autoPlay={true}
                  showControls={true}
                  aspectRatio="aspect-video"
                  className="w-full max-h-[320px]"
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {isExpanded && (
        <div className="space-y-3 pt-1">
          {/* Pending Next-Workout Weight Intention Prompt */}
          {pendingIntention && (
            <div className="p-3 rounded-2xl bg-amber-50/90 border border-amber-300/80 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] font-black uppercase tracking-wider text-amber-800 flex items-center gap-1">
                    <ArrowUpRight className="w-3.5 h-3.5 shrink-0" /> Planned Weight Update
                  </p>
                  <p className="text-xs font-bold text-slate-800 mt-0.5 leading-snug">
                    Last session:{" "}
                    <strong>{pendingIntention.currentWeight || prevPerf?.bestWeight || 0} kg</strong>
                    {pendingIntention.proposedWeight != null && (
                      <>
                        {" "}
                        • Planned next session:{" "}
                        <strong className="text-amber-900">
                          {pendingIntention.proposedWeight} kg
                        </strong>
                      </>
                    )}
                  </p>
                </div>
              </div>

              {editingPendingWeight ? (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    inputMode="decimal"
                    placeholder="Weight (kg)"
                    value={customPendingInput}
                    onChange={(e) => setCustomPendingInput(e.target.value)}
                    className="w-28 h-9 px-2.5 rounded-xl bg-white border border-amber-300 text-xs font-black text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const val = Number(customPendingInput);
                      if (Number.isFinite(val) && val >= 0) {
                        onApplyPendingWeight?.(exIdx, val, pendingIntention._id);
                        setEditingPendingWeight(false);
                      }
                    }}
                    className="px-3 h-9 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-black cursor-pointer"
                  >
                    Apply {customPendingInput || 0} kg
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingPendingWeight(false)}
                    className="px-2.5 h-9 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-1.5">
                  {pendingIntention.proposedWeight != null && (
                    <button
                      type="button"
                      onClick={() => {
                        haptics.selection();
                        onApplyPendingWeight?.(
                          exIdx,
                          pendingIntention.proposedWeight,
                          pendingIntention._id
                        );
                      }}
                      className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-black cursor-pointer shadow-2xs"
                    >
                      Use {pendingIntention.proposedWeight} kg
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setCustomPendingInput(
                        String(
                          pendingIntention.proposedWeight ??
                            Math.round((topCurrentWeight + (activeRule.incrementKg || 2.5)) * 4) / 4
                        )
                      );
                      setEditingPendingWeight(true);
                    }}
                    className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-amber-100 border border-amber-300 text-amber-900 text-xs font-extrabold cursor-pointer"
                  >
                    Edit weight
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      haptics.tick();
                      onResolveIntention?.(pendingIntention._id, "dismiss", exercise.name);
                    }}
                    className="px-2.5 py-1.5 rounded-xl bg-white/80 hover:bg-slate-100 border border-slate-200 text-slate-600 text-xs font-bold cursor-pointer"
                  >
                    Skip
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Previous Performance & Double-Progression Panel */}
          <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <History className="w-3.5 h-3.5 text-purple-600" /> Previous &amp; Overload
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setRuleDraft({
                      minReps: activeRule.minReps || 8,
                      maxReps: activeRule.maxReps || 12,
                      incrementKg: activeRule.incrementKg || 2.5,
                      targetRirMin: activeRule.targetRirMin ?? 1,
                    });
                    setShowRuleEditor(!showRuleEditor);
                  }}
                  className="text-[10px] font-extrabold text-slate-700 bg-white border border-slate-200 hover:border-purple-300 px-2 py-0.5 rounded-lg flex items-center gap-1 cursor-pointer"
                >
                  <SlidersHorizontal className="w-3 h-3 text-purple-600" />
                  {activeRule.minReps || 8}–{activeRule.maxReps || 12} reps
                </button>
                {!readOnlyHistoryActions && (
                  <button
                    type="button"
                    onClick={() => onViewHistory?.(exercise.name, exercise.exerciseId)}
                    className="text-[11px] font-bold text-purple-700 hover:text-purple-900 flex items-center gap-1 cursor-pointer"
                  >
                    History →
                  </button>
                )}
              </div>
            </div>

            {/* Configurable Target Rep Range & Progression Rule Popover */}
            {showRuleEditor && (
              <div className="p-2.5 rounded-xl bg-white border border-purple-200 space-y-2 shadow-xs">
                <p className="text-[11px] font-black text-slate-800">
                  Exercise Progression Rule ({exercise.name})
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 block">Min Reps</label>
                    <input
                      type="number"
                      min="1"
                      max="50"
                      value={ruleDraft.minReps}
                      onChange={(e) =>
                        setRuleDraft((d) => ({ ...d, minReps: Number(e.target.value) || 1 }))
                      }
                      className="w-full h-8 px-2 rounded-lg border border-slate-200 text-xs font-black text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 block">Max Reps</label>
                    <input
                      type="number"
                      min="1"
                      max="100"
                      value={ruleDraft.maxReps}
                      onChange={(e) =>
                        setRuleDraft((d) => ({ ...d, maxReps: Number(e.target.value) || 1 }))
                      }
                      className="w-full h-8 px-2 rounded-lg border border-slate-200 text-xs font-black text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 block">Step (kg)</label>
                    <input
                      type="number"
                      step="0.25"
                      min="0.25"
                      max="50"
                      value={ruleDraft.incrementKg}
                      onChange={(e) =>
                        setRuleDraft((d) => ({ ...d, incrementKg: Number(e.target.value) || 2.5 }))
                      }
                      className="w-full h-8 px-2 rounded-lg border border-slate-200 text-xs font-black text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 block">Min RIR</label>
                    <input
                      type="number"
                      min="0"
                      max="5"
                      value={ruleDraft.targetRirMin}
                      onChange={(e) =>
                        setRuleDraft((d) => ({
                          ...d,
                          targetRirMin: Math.min(5, Math.max(0, Number(e.target.value) || 0)),
                        }))
                      }
                      className="w-full h-8 px-2 rounded-lg border border-slate-200 text-xs font-black text-slate-900"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowRuleEditor(false)}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 text-[11px] font-bold cursor-pointer"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSaveProgressionRule?.(exercise, ruleDraft);
                      setShowRuleEditor(false);
                    }}
                    className="px-3 py-1 rounded-lg bg-purple-600 text-white text-[11px] font-black cursor-pointer"
                  >
                    Save Rule
                  </button>
                </div>
              </div>
            )}

            {hasPrevious ? (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-1 text-xs">
                  <span className="font-extrabold text-slate-800">
                    {prevPerf.lastDate}{" "}
                    <span className="text-slate-400 font-normal">
                      • {prevPerf.workoutName || "Workout"}
                    </span>
                  </span>
                  <span className="text-[11px] font-black text-amber-700 bg-amber-50 border border-amber-200/80 px-2 py-0.5 rounded-md">
                    Top: {prevPerf.bestWeight} kg ({prevPerf.totalVolumeKg} kg vol)
                  </span>
                </div>

                {/* Previous Sets Breakdown Pills with RIR & Assisted */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {prevSets.map((ps, psIdx) => (
                    <span
                      key={psIdx}
                      className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-white border border-slate-200 text-slate-700 flex items-center gap-1 flex-wrap"
                    >
                      <span className="text-[9px] text-slate-400">#{ps.setNumber || psIdx + 1}:</span>
                      {ps.setType === "warmup" && (
                        <span className="text-[9px] font-black uppercase text-amber-700 bg-amber-100 px-1 rounded">
                          W
                        </span>
                      )}
                      <span>
                        {ps.weight} kg × {ps.reps}
                      </span>
                      {ps.assistedReps != null && ps.assistedReps > 0 && (
                        <span className="text-[9px] font-extrabold text-indigo-700 bg-indigo-50 px-1 rounded">
                          ({ps.assistedReps} asst)
                        </span>
                      )}
                      {ps.rir !== null && ps.rir !== undefined && (
                        <span className="text-[9px] font-extrabold text-purple-700 bg-purple-50 px-1 rounded">
                          {formatRirLabel(ps.rir)}
                        </span>
                      )}
                    </span>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500 font-medium">
                First time performing this exercise. Your progress starts today!
              </p>
            )}

            {/* Live Double-Progression Recommendation */}
            {!dismissSuggestion && progression?.recommendation && progression.status !== "no_data" && (
              <div className={`p-2.5 rounded-xl border flex items-start justify-between gap-2 text-xs ${progressionBadgeStyle}`}>
                <div className="flex items-start gap-2 min-w-0">
                  <Lightbulb className="w-4 h-4 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <span className="text-[10px] font-black uppercase tracking-wider block opacity-80">
                      {progression.badge}
                    </span>
                    <p className="font-bold leading-snug">{progression.recommendation}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDismissSuggestion(true)}
                  className="opacity-50 hover:opacity-100 text-xs font-bold shrink-0 p-0.5 cursor-pointer"
                >
                  ✕
                </button>
              </div>
            )}
          </div>

          {/* Quick Actions & Helper Tooltips Row */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {hasPrevious && (
                <button
                  type="button"
                  onClick={() => {
                    haptics.selection();
                    onCopyAllPreviousSets?.(exIdx);
                  }}
                  className="px-2.5 py-1.5 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-700 font-extrabold text-xs flex items-center gap-1 border border-purple-200/80 transition-colors cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" /> Use Previous
                </button>
              )}
              <button
                type="button"
                onClick={() => onAddSet?.(exIdx)}
                className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-xs flex items-center gap-1 border border-slate-200 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 stroke-[3]" /> Add Set
              </button>
              <button
                type="button"
                onClick={() => setShowNotes(!showNotes)}
                className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-xs border border-slate-200 transition-colors cursor-pointer"
              >
                {showNotes ? "Hide Notes" : "+ Note"}
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setShowRirTooltip(!showRirTooltip);
                  setShowAssistedTooltip(false);
                }}
                className={`px-2 py-1 rounded-lg text-[10px] font-extrabold flex items-center gap-1 border transition-colors cursor-pointer ${
                  showRirTooltip
                    ? "bg-purple-600 text-white border-purple-600"
                    : "bg-slate-100 text-slate-600 border-slate-200 hover:text-purple-700"
                }`}
              >
                <HelpCircle className="w-3 h-3" /> RIR?
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowAssistedTooltip(!showAssistedTooltip);
                  setShowRirTooltip(false);
                }}
                className={`px-2 py-1 rounded-lg text-[10px] font-extrabold flex items-center gap-1 border transition-colors cursor-pointer ${
                  showAssistedTooltip
                    ? "bg-indigo-600 text-white border-indigo-600"
                    : "bg-slate-100 text-slate-600 border-slate-200 hover:text-indigo-700"
                }`}
              >
                <HelpCircle className="w-3 h-3" /> Assisted?
              </button>
            </div>
          </div>

          {/* Info Tooltips (Touch-friendly collapsible callouts) */}
          {showRirTooltip && (
            <div className="p-2.5 rounded-2xl bg-purple-50 border border-purple-200 text-[11px] text-purple-950 space-y-1">
              <p className="font-black">RIR = Reps in Reserve (how many clean reps were left):</p>
              <p className="leading-relaxed">
                <strong>0</strong> = failure (0 left) • <strong>1</strong> = 1 rep left •{" "}
                <strong>2</strong> = 2 left • <strong>3</strong> = 3 left • <strong>4</strong> = 4
                left • <strong>5+</strong> = 5 or more left. Tap a selected RIR button again to leave
                it <em>Not recorded</em>.
              </p>
            </div>
          )}

          {showAssistedTooltip && (
            <div className="p-2.5 rounded-2xl bg-indigo-50 border border-indigo-200 text-[11px] text-indigo-950 space-y-1">
              <p className="font-black">Total Reps vs Assisted Reps:</p>
              <p className="leading-relaxed">
                <strong>Total Reps</strong> = all completed reps (including partner/spotter help).{" "}
                <strong>Assisted Reps</strong> = reps where your partner/spotter helped lift.{" "}
                <strong>Unassisted</strong> = Total minus Assisted (used for progression &amp; PRs).
              </p>
            </div>
          )}

          {/* Optional Notes Input */}
          {showNotes && (
            <input
              type="text"
              placeholder="Exercise notes (e.g. paused at chest, 2nd pin on rack)..."
              value={exercise.notes || ""}
              onChange={(e) => onUpdateSet?.(exIdx, null, "exerciseNotes", e.target.value)}
              className="w-full px-3 py-1.5 text-xs rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-purple-400 font-medium text-slate-800"
            />
          )}

          {/* Mobile-First Sets List */}
          <div className="space-y-2.5 pt-1">
            {(exercise.sets || []).map((set, setIdx) => {
              const matchedPrevSet = prevSets[setIdx];
              const prevDisplay = matchedPrevSet
                ? `${matchedPrevSet.weight} kg × ${matchedPrevSet.reps}${
                    matchedPrevSet.rir !== null && matchedPrevSet.rir !== undefined
                      ? ` (${formatRirLabel(matchedPrevSet.rir)})`
                      : ""
                  }`
                : set.previousWeight > 0
                ? `${set.previousWeight} kg × ${set.previousReps}`
                : "—";

              const setError = validateSetForUI(set);
              const isWarmup = set.setType === "warmup";
              const unassistedReps = computeUnassistedReps(set);
              const hasAssisted =
                set.assistedReps !== null && set.assistedReps !== undefined && set.assistedReps !== "";

              return (
                <div
                  key={set.setNumber || setIdx}
                  className={`p-2.5 rounded-2xl border transition-all space-y-2 ${
                    setError
                      ? "bg-rose-50/80 border-rose-300"
                      : set.completed
                      ? "bg-emerald-50/80 border-emerald-300 shadow-2xs"
                      : isWarmup
                      ? "bg-amber-50/40 border-amber-200/80"
                      : "bg-white border-slate-200/90 shadow-2xs hover:border-slate-300"
                  }`}
                >
                  {/* Primary Row: Set #, Weight, Total Reps, Done */}
                  <div className="flex items-center gap-1.5 sm:gap-2">
                    {/* Set Number & Warmup Toggle */}
                    <button
                      type="button"
                      disabled={set.completed}
                      title={
                        isWarmup
                          ? "Warm-up set (tap to make working set)"
                          : "Working set (tap to mark as warm-up)"
                      }
                      onClick={() =>
                        onUpdateSet?.(
                          exIdx,
                          setIdx,
                          "setType",
                          isWarmup ? "working" : "warmup"
                        )
                      }
                      className="w-8 sm:w-10 text-center shrink-0 cursor-pointer disabled:cursor-default"
                    >
                      <span
                        className={`text-[11px] font-black px-1 py-1 rounded-xl block ${
                          set.completed
                            ? "bg-emerald-100 text-emerald-800"
                            : isWarmup
                            ? "bg-amber-100 text-amber-800 border border-amber-300"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {isWarmup ? "W" : `#${set.setNumber || setIdx + 1}`}
                      </span>
                    </button>

                    {/* Weight Input with Steppers */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center border border-slate-200 rounded-xl bg-slate-50/80 overflow-hidden focus-within:border-purple-400 focus-within:ring-1 focus-within:ring-purple-400">
                        <button
                          type="button"
                          disabled={set.completed}
                          onClick={() => onStepValue?.(exIdx, setIdx, "weight", -2.5)}
                          className="w-6 sm:w-8 h-10 flex items-center justify-center font-black text-xs sm:text-sm text-slate-600 hover:bg-slate-200 active:bg-slate-300 disabled:opacity-40 shrink-0 cursor-pointer"
                        >
                          -
                        </button>
                        <div className="flex-1 min-w-0 text-center">
                          <input
                            type="number"
                            step="0.5"
                            min="0"
                            inputMode="decimal"
                            disabled={set.completed}
                            aria-label={`Set ${setIdx + 1} weight kg`}
                            value={set.weight}
                            onChange={(e) => onUpdateSet?.(exIdx, setIdx, "weight", e.target.value)}
                            className="w-full text-center bg-transparent font-black text-xs sm:text-sm focus:outline-none disabled:text-slate-500 py-1"
                          />
                          <span className="text-[9px] font-bold uppercase text-slate-400 block -mt-1">
                            kg
                          </span>
                        </div>
                        <button
                          type="button"
                          disabled={set.completed}
                          onClick={() => onStepValue?.(exIdx, setIdx, "weight", 2.5)}
                          className="w-6 sm:w-8 h-10 flex items-center justify-center font-black text-xs sm:text-sm text-slate-600 hover:bg-slate-200 active:bg-slate-300 disabled:opacity-40 shrink-0 cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    {/* Total Reps Input with Steppers */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center border border-slate-200 rounded-xl bg-slate-50/80 overflow-hidden focus-within:border-purple-400 focus-within:ring-1 focus-within:ring-purple-400">
                        <button
                          type="button"
                          disabled={set.completed}
                          onClick={() => onStepValue?.(exIdx, setIdx, "reps", -1)}
                          className="w-6 sm:w-8 h-10 flex items-center justify-center font-black text-xs sm:text-sm text-slate-600 hover:bg-slate-200 active:bg-slate-300 disabled:opacity-40 shrink-0 cursor-pointer"
                        >
                          -
                        </button>
                        <div className="flex-1 min-w-0 text-center">
                          <input
                            type="number"
                            min="0"
                            inputMode="numeric"
                            disabled={set.completed}
                            aria-label={`Set ${setIdx + 1} total reps`}
                            value={set.reps}
                            onChange={(e) => onUpdateSet?.(exIdx, setIdx, "reps", e.target.value)}
                            className="w-full text-center bg-transparent font-black text-xs sm:text-sm focus:outline-none disabled:text-slate-500 py-1"
                          />
                          <span className="text-[9px] font-bold uppercase text-slate-400 block -mt-1">
                            reps
                          </span>
                        </div>
                        <button
                          type="button"
                          disabled={set.completed}
                          onClick={() => onStepValue?.(exIdx, setIdx, "reps", 1)}
                          className="w-6 sm:w-8 h-10 flex items-center justify-center font-black text-xs sm:text-sm text-slate-600 hover:bg-slate-200 active:bg-slate-300 disabled:opacity-40 shrink-0 cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    {/* Touch-Friendly Completion Button */}
                    <div className="shrink-0 flex items-center">
                      <motion.button
                        whileTap={{ scale: 0.9 }}
                        type="button"
                        aria-label={`Complete set ${set.setNumber || setIdx + 1}`}
                        onClick={() => onToggleSet?.(exIdx, setIdx)}
                        className={`w-10 h-10 sm:w-11 sm:h-10 rounded-xl flex items-center justify-center transition-all cursor-pointer ${
                          set.completed
                            ? "bg-gradient-to-tr from-emerald-500 to-lime-500 text-white shadow-md shadow-emerald-500/25"
                            : "bg-slate-100 hover:bg-purple-50 text-slate-400 hover:text-purple-600 border border-slate-200"
                        }`}
                      >
                        <Check
                          className={`w-5 h-5 stroke-[3] ${set.completed ? "text-white" : ""}`}
                        />
                      </motion.button>
                    </div>
                  </div>

                  {/* Secondary Row: Compact Per-Set RIR Selector + Optional Assisted Reps */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100/90">
                    {/* Compact Segmented RIR Selector */}
                    <div className="flex items-center gap-1 flex-wrap min-w-0">
                      <span className="text-[10px] font-black uppercase text-slate-400 mr-0.5">
                        RIR:
                      </span>
                      <div className="inline-flex items-center rounded-xl bg-slate-100 p-0.5 border border-slate-200/80">
                        {RIR_OPTIONS.map((opt) => {
                          const isSelected =
                            set.rir !== null &&
                            set.rir !== undefined &&
                            set.rir !== "" &&
                            Number(set.rir) === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              disabled={set.completed}
                              title={opt.title}
                              onClick={() => {
                                haptics.tick();
                                onUpdateSet?.(
                                  exIdx,
                                  setIdx,
                                  "rir",
                                  isSelected ? null : opt.value
                                );
                              }}
                              className={`min-w-[24px] h-6 px-1 rounded-lg text-[10px] font-black transition-all cursor-pointer disabled:opacity-60 ${
                                isSelected
                                  ? "bg-purple-600 text-white shadow-2xs"
                                  : "text-slate-600 hover:text-slate-900 hover:bg-white"
                              }`}
                            >
                              {opt.shortLabel}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Optional Assisted Reps Compact Input */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      <label className="text-[10px] font-black uppercase text-slate-400 flex items-center gap-1">
                        <Users className="w-3 h-3 text-indigo-500" /> Asst:
                      </label>
                      <input
                        type="number"
                        min="0"
                        max={Number(set.reps) || undefined}
                        inputMode="numeric"
                        placeholder="—"
                        disabled={set.completed}
                        aria-label={`Set ${setIdx + 1} assisted reps`}
                        value={
                          set.assistedReps === null || set.assistedReps === undefined
                            ? ""
                            : set.assistedReps
                        }
                        onChange={(e) =>
                          onUpdateSet?.(
                            exIdx,
                            setIdx,
                            "assistedReps",
                            e.target.value === "" ? null : e.target.value
                          )
                        }
                        className="w-12 h-7 text-center rounded-lg bg-slate-50 border border-slate-200 text-xs font-black text-slate-800 focus:outline-none focus:border-indigo-400 disabled:opacity-60"
                      />
                      {hasAssisted && Number(set.assistedReps) > 0 && !setError && (
                        <span className="text-[10px] font-extrabold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded-md border border-indigo-200/70">
                          {unassistedReps} solo
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Validation Alert */}
                  {setError && (
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-rose-700 px-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{setError}</span>
                    </div>
                  )}

                  {/* Sub-row: Previous target & Set actions */}
                  <div className="flex items-center justify-between text-[11px] text-slate-500 px-0.5 pt-0.5">
                    {prevDisplay !== "—" ? (
                      <span className="flex items-center gap-1 text-[10px] text-slate-500 font-medium truncate">
                        <History className="w-3 h-3 text-purple-600 shrink-0" />
                        Prev: <strong className="text-slate-700 truncate">{prevDisplay}</strong>
                      </span>
                    ) : (
                      <span className="text-[10px] text-slate-400">
                        {set.rir !== null && set.rir !== undefined
                          ? formatRirLabel(set.rir)
                          : "RIR not recorded"}
                      </span>
                    )}

                    <div className="flex items-center gap-2 shrink-0">
                      {setIdx > 0 && !set.completed && (
                        <button
                          type="button"
                          onClick={() => onCopyPreviousSet?.(exIdx, setIdx)}
                          className="text-[10px] font-bold text-purple-700 hover:underline flex items-center gap-0.5 cursor-pointer"
                        >
                          <Copy className="w-3 h-3" /> Copy prev
                        </button>
                      )}
                      {(exercise.sets || []).length > 1 && !set.completed && (
                        <button
                          type="button"
                          onClick={() => onRemoveSet?.(exIdx, setIdx)}
                          className="text-[10px] font-bold text-slate-400 hover:text-rose-600 flex items-center gap-0.5 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" /> Remove
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Exercise-Level Next-Workout Weight Update Checkbox (Phase 3) */}
          <div className="p-2.5 sm:p-3 rounded-2xl bg-slate-50/90 border border-slate-200/80 space-y-2">
            <label className="flex items-start gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={isNextWeightChecked}
                onChange={(e) => handleToggleNextWeightCheckbox(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded border-slate-300 text-purple-600 focus:ring-purple-500 shrink-0 cursor-pointer"
              />
              <div className="min-w-0 flex-1">
                <span className="text-xs font-extrabold text-slate-800 block leading-snug">
                  Increase / update weight next session
                </span>
                <span className="text-[10px] font-medium text-slate-500 block">
                  Saves a reminder for your next session without changing today&apos;s weights or plan.
                </span>
              </div>
            </label>

            {isNextWeightChecked && (
              <div className="flex flex-wrap items-center gap-2 pl-6 pt-0.5">
                <div className="flex items-center gap-1.5">
                  <label className="text-[11px] font-bold text-slate-600">
                    Proposed next weight (kg):
                  </label>
                  <input
                    type="number"
                    step="0.25"
                    min="0"
                    inputMode="decimal"
                    value={
                      plannedChange?.proposedWeight === null ||
                      plannedChange?.proposedWeight === undefined
                        ? ""
                        : plannedChange.proposedWeight
                    }
                    onChange={(e) =>
                      onChangePlannedWeight?.({
                        exerciseId: exercise.exerciseId || null,
                        exerciseKey: normalizeExerciseKey(exercise.name, exercise.exerciseId),
                        exerciseName: exercise.name,
                        currentWeight: topCurrentWeight,
                        applyNextSession: true,
                        proposedWeight:
                          e.target.value === "" ? null : Math.max(0, Number(e.target.value)),
                        note: plannedChange?.note || "",
                      })
                    }
                    className="w-24 h-8 px-2.5 rounded-xl bg-white border border-purple-300 text-xs font-black text-purple-900 focus:outline-none focus:ring-2 focus:ring-purple-400"
                  />
                </div>
                {topCurrentWeight > 0 && (
                  <span className="text-[10px] font-bold text-slate-500">
                    Today top: {topCurrentWeight} kg
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </GlassCard>
  );
};

export default LiveWorkoutExerciseCard;
