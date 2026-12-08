export const DEFAULT_PROGRESSION_RULE = {
  minReps: 8,
  maxReps: 12,
  incrementKg: 2.5,
  targetRirMin: 1,
};

export const RIR_OPTIONS = [
  { value: 0, shortLabel: "0", title: "RIR 0 — No more reps left (failure)" },
  { value: 1, shortLabel: "1", title: "RIR 1 — 1 rep remaining in reserve" },
  { value: 2, shortLabel: "2", title: "RIR 2 — 2 reps remaining in reserve" },
  { value: 3, shortLabel: "3", title: "RIR 3 — 3 reps remaining in reserve" },
  { value: 4, shortLabel: "4", title: "RIR 4 — 4 reps remaining in reserve" },
  { value: 5, shortLabel: "5+", title: "RIR 5+ — 5 or more reps remaining" },
];

export const formatRirLabel = (rir) => {
  if (rir === null || rir === undefined || rir === "") return "Not recorded";
  const num = Number(rir);
  if (!Number.isFinite(num)) return "Not recorded";
  return num >= 5 ? "RIR 5+" : `RIR ${num}`;
};

export const normalizeExerciseKey = (exerciseName = "", exerciseId = null) => {
  const clean = String(exerciseName || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
  if (clean) return clean;
  if (exerciseId) return String(exerciseId).trim().toLowerCase();
  return "exercise";
};

export const computeUnassistedReps = (set = {}) => {
  const total = Math.max(0, Number(set?.reps) || 0);
  const assisted =
    set?.assistedReps !== null && set?.assistedReps !== undefined && set?.assistedReps !== ""
      ? Math.max(0, Number(set.assistedReps) || 0)
      : 0;
  return Math.max(0, total - assisted);
};

export const validateSetForUI = (set = {}) => {
  const weight = Number(set.weight ?? 0);
  const reps = Number(set.reps ?? 0);
  const assisted =
    set.assistedReps === null || set.assistedReps === undefined || set.assistedReps === ""
      ? null
      : Number(set.assistedReps);

  if (Number.isFinite(weight) && weight < 0) {
    return "Weight cannot be negative.";
  }
  if (Number.isFinite(reps) && reps < 0) {
    return "Total reps cannot be negative.";
  }
  if (assisted !== null) {
    if (!Number.isFinite(assisted) || assisted < 0) {
      return "Assisted reps cannot be negative.";
    }
    if (Number.isFinite(reps) && assisted > reps) {
      return `Assisted reps (${assisted}) cannot exceed total reps (${reps}).`;
    }
  }
  return null;
};

const getWorkingSets = (sets = []) =>
  (sets || []).filter(
    (s) => s && s.completed !== false && s.setType !== "warmup" && (Number(s.reps) || 0) > 0
  );

const roundWeight = (kg) => Math.round((Number(kg) || 0) * 4) / 4;

export const evaluateDoubleProgression = ({
  previousSets = [],
  currentSets = [],
  rule = DEFAULT_PROGRESSION_RULE,
} = {}) => {
  const safeRule = {
    minReps: Math.max(1, Number(rule?.minReps) || DEFAULT_PROGRESSION_RULE.minReps),
    maxReps: Math.max(
      Math.max(1, Number(rule?.minReps) || DEFAULT_PROGRESSION_RULE.minReps),
      Number(rule?.maxReps) || DEFAULT_PROGRESSION_RULE.maxReps
    ),
    incrementKg: Math.max(0.25, Number(rule?.incrementKg) || DEFAULT_PROGRESSION_RULE.incrementKg),
    targetRirMin:
      rule?.targetRirMin !== undefined && rule?.targetRirMin !== null
        ? Math.min(5, Math.max(0, Number(rule.targetRirMin)))
        : DEFAULT_PROGRESSION_RULE.targetRirMin,
  };

  const currWorking = getWorkingSets(currentSets);
  const prevWorking = getWorkingSets(previousSets);

  if (currWorking.length === 0 && prevWorking.length === 0) {
    return {
      status: "no_data",
      badge: "New Exercise",
      recommendation: "Log working sets to get progressive overload guidance.",
      rule: safeRule,
      suggestedNextWeight: null,
      metrics: {
        workingSetsCount: 0,
        avgUnassistedReps: 0,
        avgTotalReps: 0,
        avgRir: null,
        totalAssistedReps: 0,
      },
    };
  }

  const activeSets = currWorking.length > 0 ? currWorking : prevWorking;
  const isEvaluatingCurrent = currWorking.length > 0;
  const workingWeights = activeSets.map((s) => Number(s.weight) || 0);
  const topWeight = workingWeights.length > 0 ? Math.max(...workingWeights) : 0;

  const avgUnassistedReps =
    activeSets.reduce((sum, s) => sum + computeUnassistedReps(s), 0) / activeSets.length;
  const avgTotalReps =
    activeSets.reduce((sum, s) => sum + (Number(s.reps) || 0), 0) / activeSets.length;
  const totalAssistedReps = activeSets.reduce(
    (sum, s) =>
      sum +
      (s.assistedReps !== null && s.assistedReps !== undefined && s.assistedReps !== ""
        ? Number(s.assistedReps) || 0
        : 0),
    0
  );

  const recordedRirs = activeSets
    .map((s) =>
      s.rir !== null && s.rir !== undefined && s.rir !== "" ? Number(s.rir) : null
    )
    .filter((v) => v !== null && Number.isFinite(v));
  const avgRir =
    recordedRirs.length > 0
      ? Number((recordedRirs.reduce((a, b) => a + b, 0) / recordedRirs.length).toFixed(1))
      : null;

  const allSetsHitTopTarget = activeSets.every(
    (s) => computeUnassistedReps(s) >= safeRule.maxReps
  );
  const allSetsControlledRir = activeSets.every(
    (s) =>
      s.rir === null ||
      s.rir === undefined ||
      s.rir === "" ||
      Number(s.rir) >= safeRule.targetRirMin
  );
  const anyAssistedUsed = activeSets.some((s) => (Number(s.assistedReps) || 0) > 0);

  let repsDecreased = false;
  if (isEvaluatingCurrent && prevWorking.length > 0) {
    const prevTopWeight = Math.max(...prevWorking.map((s) => Number(s.weight) || 0));
    const prevAvgUnassisted =
      prevWorking.reduce((sum, s) => sum + computeUnassistedReps(s), 0) / prevWorking.length;
    if (topWeight <= prevTopWeight * 1.01 && avgUnassistedReps < prevAvgUnassisted - 0.5) {
      repsDecreased = true;
    }
  }

  let status = "keep_building";
  let badge = "Build Reps";
  let recommendation = "Keep the same weight and aim for one more repetition.";
  let suggestedNextWeight = topWeight > 0 ? topWeight : null;

  if (allSetsHitTopTarget && allSetsControlledRir && !anyAssistedUsed && activeSets.length >= 2) {
    status = "ready_to_increase";
    badge = "Ready to Progress";
    recommendation = "Your target has been achieved. Consider increasing weight next session.";
    suggestedNextWeight = roundWeight(topWeight + safeRule.incrementKg);
  } else if (allSetsHitTopTarget && (!allSetsControlledRir || anyAssistedUsed)) {
    status = "consolidate";
    badge = "Consolidate Technique";
    recommendation =
      "You reached target reps, but with spotting or max exertion. Keep this weight until all working sets are completed cleanly unassisted.";
    suggestedNextWeight = topWeight > 0 ? topWeight : null;
  } else if (repsDecreased) {
    status = "rebuild";
    badge = "Rebuild Reps";
    recommendation =
      "Your reps decreased. Keep the current weight and focus on rebuilding repetitions.";
    suggestedNextWeight = topWeight > 0 ? topWeight : null;
  } else if (activeSets.length === 1 && allSetsHitTopTarget) {
    status = "keep_building";
    badge = "Verify Across Sets";
    recommendation =
      "Great set! Hit your target across all working sets with clean form before increasing weight.";
    suggestedNextWeight = topWeight > 0 ? topWeight : null;
  }

  return {
    status,
    badge,
    recommendation,
    rule: safeRule,
    suggestedNextWeight,
    metrics: {
      workingSetsCount: activeSets.length,
      avgUnassistedReps: Number(avgUnassistedReps.toFixed(1)),
      avgTotalReps: Number(avgTotalReps.toFixed(1)),
      avgRir,
      totalAssistedReps,
      topWeight,
    },
  };
};
