import React, { useState, useEffect, useRef, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { GlassCard } from "../ui/GlassCard";
import { Button } from "../ui/Button";
import { workoutApi, squadWorkoutApi } from "../../api/endpoints";
import { useAuth } from "../../context/AuthContext";
import { LiveWorkoutExerciseCard } from "./LiveWorkoutExerciseCard";
import { ExercisePickerModal } from "./ExercisePickerModal";
import { ExerciseHistoryModal } from "./ExerciseHistoryModal";
import { ExerciseDetailSheet } from "./ExerciseDetailSheet";
import { ReusePreviousExercisesModal } from "./ReusePreviousExercisesModal";
import { CopySquadPlanModal } from "./CopySquadPlanModal";
import {
  Play,
  Pause,
  Timer,
  Check,
  Plus,
  Sparkles,
  Dumbbell,
  ArrowLeft,
  Mic,
  Users,
  UserCheck,
  ShieldAlert,
  Copy,
  Send,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useVoiceAssistant } from "../../context/VoiceAssistantContext";
import { haptics } from "../../motion/Haptics";
import { toast } from "sonner";
import { normalizeExerciseKey, validateSetForUI } from "../../utils/progression";

const playRestChime = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(587.33, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.15);
    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.6);
  } catch (e) {}
};

const createEmptySet = (setNumber = 1, base = {}) => ({
  setNumber,
  weight: base.weight ?? 0,
  reps: base.reps ?? 10,
  completed: false,
  previousWeight: base.previousWeight ?? 0,
  previousReps: base.previousReps ?? 0,
  rpe: base.rpe ?? 8,
  rir: base.rir !== undefined ? base.rir : null,
  assistedReps: base.assistedReps !== undefined ? base.assistedReps : null,
  setType: base.setType || "working",
  notes: "",
});

const sanitizeExercisesForApi = (exList) =>
  (exList || []).map((ex) => ({
    ...ex,
    sets: (ex.sets || []).map((s, idx) => ({
      ...s,
      setNumber: s.setNumber || idx + 1,
      weight: s.weight === "" ? 0 : Math.max(0, Number(s.weight) || 0),
      reps: s.reps === "" ? 0 : Math.max(0, Math.round(Number(s.reps) || 0)),
      rir:
        s.rir === null || s.rir === undefined || s.rir === ""
          ? null
          : Math.min(5, Math.max(0, Math.round(Number(s.rir)))),
      assistedReps:
        s.assistedReps === null || s.assistedReps === undefined || s.assistedReps === ""
          ? null
          : Math.max(0, Math.round(Number(s.assistedReps))),
      setType: s.setType === "warmup" ? "warmup" : "working",
    })),
  }));

export const LiveWorkoutTracker = ({
  session,
  initialExerciseMeta = {},
  onMinimize,
  onLiveSave,
  onFinishWorkout,
  onFinishFriendsOnly,
  onCancelWorkout,
  isFinishing,
}) => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const selfId = String(user?._id || session?.userId || "self");
  const draftStorageKey = `ft_collab_drafts_${session?._id || "active"}`;

  // Fetch active squad mates eligible for collaborative logging
  const { data: eligibleSquadData } = useQuery({
    queryKey: ["squad-eligible-members"],
    queryFn: async () => {
      const res = await squadWorkoutApi.getEligibleMembers();
      return res.data?.data || { hasSquad: false, groups: [], members: [] };
    },
    staleTime: 60000,
  });

  const eligibleMembers = useMemo(
    () => eligibleSquadData?.members || [],
    [eligibleSquadData]
  );

  // Restore collaborative multi-member drafts from localStorage cleanly
  const loadSavedCollabState = () => {
    try {
      const raw = localStorage.getItem(draftStorageKey);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return null;
  };

  const savedCollab = useMemo(() => loadSavedCollabState(), [draftStorageKey]);

  const [selectedMemberIds, setSelectedMemberIds] = useState(() => {
    const savedIds = savedCollab?.selectedMemberIds;
    if (Array.isArray(savedIds) && savedIds.length > 0) return savedIds;
    return [selfId];
  });
  const [activeMemberId, setActiveMemberId] = useState(
    savedCollab?.activeMemberId || selfId
  );
  const [memberDrafts, setMemberDrafts] = useState(() => {
    const initial = {
      ...(savedCollab?.memberDrafts || {}),
      [selfId]: {
        exercises: session?.exercises || [],
        workoutTitle: session?.workoutName || "Live Workout",
        sessionNotes: session?.notes || "",
        plannedWeightChanges: savedCollab?.memberDrafts?.[selfId]?.plannedWeightChanges || {},
      },
    };
    return initial;
  });

  const [exerciseMeta, setExerciseMeta] = useState(initialExerciseMeta || {});
  useEffect(() => {
    if (initialExerciseMeta && Object.keys(initialExerciseMeta).length > 0) {
      setExerciseMeta((prev) => ({ ...prev, ...initialExerciseMeta }));
    }
  }, [initialExerciseMeta]);

  const [isSubmittingAll, setIsSubmittingAll] = useState(false);

  // Persist collaborative drafts in localStorage for offline/reload safety
  useEffect(() => {
    try {
      localStorage.setItem(
        draftStorageKey,
        JSON.stringify({
          selectedMemberIds,
          activeMemberId,
          memberDrafts,
        })
      );
    } catch (e) {}
  }, [draftStorageKey, selectedMemberIds, activeMemberId, memberDrafts]);

  // Derived active member draft
  const activeDraft = memberDrafts[activeMemberId] || {
    exercises: [],
    workoutTitle: session?.workoutName || "Live Workout",
    sessionNotes: "",
    plannedWeightChanges: {},
  };

  const exercises = activeDraft.exercises || [];
  const workoutTitle = activeDraft.workoutTitle || "Live Workout";
  const sessionNotes = activeDraft.sessionNotes || "";
  const plannedChangesMap = activeDraft.plannedWeightChanges || {};
  const isEditingSelf = activeMemberId === selfId;

  const activeMemberInfo = useMemo(() => {
    if (activeMemberId === selfId) {
      return { userId: selfId, name: user?.name || "Myself", isSelf: true };
    }
    const found = eligibleMembers.find((m) => String(m.userId) === String(activeMemberId));
    return {
      userId: activeMemberId,
      name: found?.name || "Squad Mate",
      groupId: found?.groupId,
      groupName: found?.groupName || "Squad",
      isSelf: false,
    };
  }, [activeMemberId, selfId, user?.name, eligibleMembers]);

  // Helper to update the currently active member's draft cleanly
  const updateActiveDraft = (updaterFn, skipAutosave = false) => {
    setMemberDrafts((prev) => {
      const current = prev[activeMemberId] || {
        exercises: [],
        workoutTitle: session?.workoutName || "Live Workout",
        sessionNotes: "",
        plannedWeightChanges: {},
      };
      const updatedDraft =
        typeof updaterFn === "function" ? updaterFn(current) : { ...current, ...updaterFn };
      const next = {
        ...prev,
        [activeMemberId]: updatedDraft,
      };
      if (!skipAutosave && activeMemberId === selfId) {
        triggerAutosave(
          updatedDraft.exercises,
          updatedDraft.sessionNotes,
          updatedDraft.workoutTitle
        );
      }
      return next;
    });
  };

  const setExercisesForSelfIdx = (mutator) => {
    setMemberDrafts((prev) => {
      const current = prev[selfId] || {
        exercises: [],
        workoutTitle: session?.workoutName || "Live Workout",
        sessionNotes: "",
        plannedWeightChanges: {},
      };
      return {
        ...prev,
        [selfId]: {
          ...current,
          exercises: mutator(current.exercises || []),
        },
      };
    });
  };

  // Toggle member participation in "Who are you recording this workout for?"
  const handleToggleMember = (targetId, memberObj = null) => {
    haptics.selection();
    const idStr = String(targetId);
    const currentlySelected = selectedMemberIds.includes(idStr);

    if (currentlySelected) {
      if (selectedMemberIds.length === 1) {
        toast.info("Select at least one person for this workout.");
        return;
      }
      const nextSelected = selectedMemberIds.filter((id) => id !== idStr);
      setSelectedMemberIds(nextSelected);
      if (activeMemberId === idStr) {
        setActiveMemberId(nextSelected[0]);
      }
      return;
    }

    setSelectedMemberIds((prev) => [...prev, idStr]);
    setMemberDrafts((prev) => {
      if (prev[idStr]) return prev;
      return {
        ...prev,
        [idStr]: {
          exercises: [],
          workoutTitle:
            memberDrafts[selfId]?.workoutTitle || session?.workoutName || "Squad Workout",
          sessionNotes: "",
          plannedWeightChanges: {},
          groupId: memberObj?.groupId || null,
        },
      };
    });
    setActiveMemberId(idStr);
  };

  const handleSelectAllSquad = () => {
    haptics.selection();
    const allIds = [selfId, ...eligibleMembers.map((m) => String(m.userId))];
    setSelectedMemberIds(allIds);
    setMemberDrafts((prev) => {
      const next = { ...prev };
      eligibleMembers.forEach((m) => {
        const uid = String(m.userId);
        if (!next[uid]) {
          next[uid] = {
            exercises: [],
            workoutTitle:
              prev[selfId]?.workoutTitle || session?.workoutName || "Squad Workout",
            sessionNotes: "",
            plannedWeightChanges: {},
            groupId: m.groupId || null,
          };
        }
      });
      return next;
    });
    toast.success("All squad members added! Switch tabs to customize each member's sets.");
  };

  // Pre-fill empty exercise structure from self workout without sharing weights/reps
  const handlePrefillStructureFromSelf = () => {
    const selfExercises = memberDrafts[selfId]?.exercises || [];
    if (selfExercises.length === 0) {
      toast.info("Add exercises to your own workout first, or browse the exercise library.");
      return;
    }
    haptics.selection();
    const blankTemplates = selfExercises.map((ex) => ({
      exerciseId: ex.exerciseId || null,
      name: ex.name,
      primaryMuscle: ex.primaryMuscle || "",
      videoUrl: ex.videoUrl || "",
      videoUrlFemale: ex.videoUrlFemale || "",
      gifUrl: ex.gifUrl || "",
      thumbnailUrl: ex.thumbnailUrl || "",
      images: ex.images || [],
      mediaType: ex.mediaType || "text_only",
      instructions: ex.instructions || [],
      equipment: ex.equipment || "",
      difficulty: ex.difficulty || "",
      category: ex.category || "",
      notes: "",
      previousPerformance: null,
      sets: (ex.sets || []).map((_, idx) =>
        createEmptySet(idx + 1, { weight: 0, reps: 10 })
      ),
    }));
    updateActiveDraft((curr) => ({
      ...curr,
      exercises: blankTemplates,
    }));
    toast.success(`Copied exercise template for ${activeMemberInfo.name} — enter their own weights & reps.`);
  };

  // Timer & Rest Timer state
  const [isPaused, setIsPaused] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(session?.durationSeconds || 0);
  const [restSeconds, setRestSeconds] = useState(0);
  const [restTotal, setRestTotal] = useState(60);
  const [isRestActive, setIsRestActive] = useState(false);

  // Modals state
  const [showPickerModal, setShowPickerModal] = useState(false);
  const [replaceIndex, setReplaceIndex] = useState(null);
  const [inspectExercise, setInspectExercise] = useState(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [historyTarget, setHistoryTarget] = useState({ name: "", id: null });
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isReuseModalOpen, setIsReuseModalOpen] = useState(false);
  const [previousSessionData, setPreviousSessionData] = useState(null);
  const [isLoadingPrevious, setIsLoadingPrevious] = useState(false);
  const [isSquadPlanModalOpen, setIsSquadPlanModalOpen] = useState(false);

  const saveTimeoutRef = useRef(null);
  const { registerWorkoutHandler, unregisterWorkoutHandler, isListening, toggleListening } =
    useVoiceAssistant();

  const startTimeRef = useRef(
    Date.now() - (session?.durationSeconds || 0) * 1000
  );
  const totalPausedMsRef = useRef(0);
  const pausedAtRef = useRef(null);

  useEffect(() => {
    if (isPaused) return;
    const interval = setInterval(() => {
      const now = Date.now();
      const elapsedMs = now - startTimeRef.current - totalPausedMsRef.current;
      setElapsedSeconds(Math.max(0, Math.floor(elapsedMs / 1000)));
    }, 1000);
    return () => clearInterval(interval);
  }, [isPaused]);

  // Background hydration of previous performance, progression meta, & media for self exercises
  useEffect(() => {
    const selfExercises = memberDrafts[selfId]?.exercises || [];
    selfExercises.forEach((ex, idx) => {
      if (!ex.previousPerformance) {
        workoutApi
          .getExercisePreviousPerformance(ex.exerciseId || ex.name)
          .then((res) => {
            const data = res.data?.data;
            const key = normalizeExerciseKey(ex.name, ex.exerciseId);
            if (data) {
              setExerciseMeta((prev) => ({
                ...prev,
                [key]: {
                  exerciseKey: key,
                  rule: data.progressionRule || prev[key]?.rule,
                  pendingIntention: data.pendingIntention || prev[key]?.pendingIntention || null,
                  progression: data.progression || prev[key]?.progression,
                },
              }));
            }
            if (data?.hasPreviousPerformance && data?.previousSession) {
              setExercisesForSelfIdx((prev) => {
                const next = JSON.parse(JSON.stringify(prev));
                if (next[idx]) {
                  next[idx].previousPerformance = data.previousSession;
                  (data.previousSession.sets || []).forEach((ps, sIdx) => {
                    if (next[idx].sets[sIdx] && !next[idx].sets[sIdx].previousWeight) {
                      next[idx].sets[sIdx].previousWeight = ps.weight;
                      next[idx].sets[sIdx].previousReps = ps.reps;
                    }
                  });
                }
                return next;
              });
            }
          })
          .catch(() => {});
      }

      if (!ex.videoUrl && !ex.gifUrl && (!ex.images || ex.images.length === 0)) {
        workoutApi
          .getExercises({ search: ex.name, limit: 1 })
          .then((res) => {
            const found = res.data?.data?.exercises?.[0];
            if (found) {
              setExercisesForSelfIdx((prev) => {
                const next = JSON.parse(JSON.stringify(prev));
                if (next[idx]) {
                  next[idx].exerciseId = next[idx].exerciseId || found._id;
                  next[idx].videoUrl = found.videoUrl || "";
                  next[idx].videoUrlFemale = found.videoUrlFemale || "";
                  next[idx].gifUrl = found.gifUrl || "";
                  next[idx].thumbnailUrl = found.thumbnailUrl || "";
                  next[idx].images = found.images || [];
                  next[idx].mediaType =
                    found.mediaType ||
                    (found.videoUrl ? "video" : found.gifUrl ? "gif" : "text_only");
                  next[idx].instructions = found.instructions || [];
                  next[idx].equipment = found.equipment || "";
                  next[idx].difficulty = found.difficulty || "";
                  next[idx].category = found.category || "";
                }
                return next;
              });
            }
          })
          .catch(() => {});
      }
    });
  }, []);

  // Rest Timer Countdown
  useEffect(() => {
    let interval = null;
    if (isRestActive && restSeconds > 0) {
      interval = setInterval(() => setRestSeconds((sec) => sec - 1), 1000);
    } else if (restSeconds === 0 && isRestActive) {
      setIsRestActive(false);
      haptics.goal();
      playRestChime();
      if (typeof navigator !== "undefined" && navigator.vibrate) {
        navigator.vibrate([200, 100, 200]);
      }
      toast.info("Rest finished! Ready for your next set 💪");
    }
    return () => clearInterval(interval);
  }, [isRestActive, restSeconds]);

  // Debounced Live Autosave (only saves user's own session to backend)
  const triggerAutosave = (
    newExercises,
    notesVal = memberDrafts[selfId]?.sessionNotes || "",
    titleVal = memberDrafts[selfId]?.workoutTitle || "Live Workout"
  ) => {
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(() => {
      onLiveSave?.({
        exercises: sanitizeExercisesForApi(newExercises),
        durationSeconds: elapsedSeconds,
        notes: notesVal,
        workoutName: titleVal,
      });
    }, 1200);
  };

  useEffect(() => {
    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = "You have an active workout in progress. Are you sure you want to exit?";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, []);

  // Set Operations on active draft
  const handleToggleSet = (exIdx, setIdx) => {
    const targetSet = exercises[exIdx]?.sets?.[setIdx];
    const err = targetSet ? validateSetForUI(targetSet) : null;
    if (err && !targetSet.completed) {
      toast.error(err);
      return;
    }

    const updated = JSON.parse(JSON.stringify(exercises));
    const currentCompleted = updated[exIdx].sets[setIdx].completed;
    const nextCompleted = !currentCompleted;
    updated[exIdx].sets[setIdx].completed = nextCompleted;

    updateActiveDraft((curr) => ({ ...curr, exercises: updated }));

    if (nextCompleted) {
      haptics.eaten();
      const targetRest = updated[exIdx].restSeconds || 60;
      setRestTotal(targetRest);
      setRestSeconds(targetRest);
      setIsRestActive(true);
    } else {
      haptics.tick();
    }
  };

  // Voice Controller Registration
  useEffect(() => {
    registerWorkoutHandler({
      onStartRestTimer: (secs) => {
        const s = Number(secs) || 60;
        setRestTotal(s);
        setRestSeconds(s);
        setIsRestActive(true);
        toast.info(`Rest timer started: ${s}s ⏱️`);
      },
      onStopRestTimer: () => {
        setIsRestActive(false);
        setRestSeconds(0);
        toast.info("Rest timer stopped");
      },
      onPauseWorkout: () => {
        if (!isPaused) {
          pausedAtRef.current = Date.now();
          setIsPaused(true);
          toast.info("Workout paused");
        }
      },
      onResumeWorkout: () => {
        if (isPaused) {
          if (pausedAtRef.current) {
            totalPausedMsRef.current += Date.now() - pausedAtRef.current;
            pausedAtRef.current = null;
          }
          setIsPaused(false);
          toast.info("Workout resumed");
        }
      },
      onCompleteSet: () => {
        for (let eIdx = 0; eIdx < exercises.length; eIdx++) {
          const sIdx = exercises[eIdx].sets?.findIndex((s) => !s.completed);
          if (sIdx !== -1 && sIdx !== undefined) {
            handleToggleSet(eIdx, sIdx);
            return;
          }
        }
      },
      onLogSet: ({ weight, reps, exercise: exName }) => {
        const updated = JSON.parse(JSON.stringify(exercises));
        let targetIdx = 0;
        if (exName) {
          const matchIdx = updated.findIndex((e) =>
            e.name.toLowerCase().includes(exName.toLowerCase())
          );
          if (matchIdx !== -1) targetIdx = matchIdx;
        } else {
          const activeIdx = updated.findIndex((e) => e.sets?.some((s) => !s.completed));
          if (activeIdx !== -1) targetIdx = activeIdx;
        }
        if (updated[targetIdx]) {
          const incSetIdx = updated[targetIdx].sets?.findIndex((s) => !s.completed);
          if (incSetIdx !== -1 && incSetIdx !== undefined) {
            updated[targetIdx].sets[incSetIdx].weight = Number(weight) || 0;
            updated[targetIdx].sets[incSetIdx].reps = Number(reps) || 10;
            updated[targetIdx].sets[incSetIdx].completed = true;
          } else {
            const nextNum = (updated[targetIdx].sets?.length || 0) + 1;
            updated[targetIdx].sets.push({
              ...createEmptySet(nextNum, {
                weight: Number(weight) || 0,
                reps: Number(reps) || 10,
              }),
              completed: true,
            });
          }
          updateActiveDraft((curr) => ({ ...curr, exercises: updated }));
          const targetRest = updated[targetIdx].restSeconds || 60;
          setRestTotal(targetRest);
          setRestSeconds(targetRest);
          setIsRestActive(true);
        }
      },
      getLiveWorkoutState: () => ({
        workoutName: workoutTitle,
        durationSeconds: elapsedSeconds,
        exercises: exercises.map((e) => ({
          name: e.name,
          setsCount: e.sets?.length || 0,
          completedCount: (e.sets || []).filter((s) => s.completed).length,
        })),
      }),
    });

    return () => unregisterWorkoutHandler();
  }, [
    exercises,
    isPaused,
    elapsedSeconds,
    workoutTitle,
    activeMemberId,
    registerWorkoutHandler,
    unregisterWorkoutHandler,
  ]);

  const handleUpdateSet = (exIdx, setIdx, field, val) => {
    const updated = JSON.parse(JSON.stringify(exercises));
    if (field === "exerciseNotes") {
      updated[exIdx].notes = val;
    } else if (setIdx !== null) {
      if (field === "setType") {
        updated[exIdx].sets[setIdx].setType = val === "warmup" ? "warmup" : "working";
      } else if (field === "rir" || field === "assistedReps") {
        updated[exIdx].sets[setIdx][field] =
          val === null || val === "" ? null : Number(val);
      } else {
        updated[exIdx].sets[setIdx][field] = val === "" ? "" : Number(val);
      }
    }
    updateActiveDraft((curr) => ({ ...curr, exercises: updated }));
  };

  const handleStepValue = (exIdx, setIdx, field, delta) => {
    haptics.tick();
    const updated = JSON.parse(JSON.stringify(exercises));
    const current = Number(updated[exIdx].sets[setIdx][field]) || 0;
    updated[exIdx].sets[setIdx][field] = Math.max(0, current + delta);
    updateActiveDraft((curr) => ({ ...curr, exercises: updated }));
  };

  const handleAddSet = (exIdx) => {
    haptics.tick();
    const updated = JSON.parse(JSON.stringify(exercises));
    const sets = updated[exIdx].sets || [];
    const lastSet = sets[sets.length - 1] || { weight: 20, reps: 10 };
    sets.push(
      createEmptySet(sets.length + 1, {
        weight: lastSet.weight,
        reps: lastSet.reps,
        previousWeight: lastSet.weight,
        previousReps: lastSet.reps,
        rir: null,
        assistedReps: null,
        setType: "working",
      })
    );
    updated[exIdx].sets = sets;
    updateActiveDraft((curr) => ({ ...curr, exercises: updated }));
  };

  const handleRemoveSet = (exIdx, setIdx) => {
    haptics.tick();
    const updated = JSON.parse(JSON.stringify(exercises));
    updated[exIdx].sets = updated[exIdx].sets.filter((_, i) => i !== setIdx);
    updated[exIdx].sets.forEach((s, idx) => {
      s.setNumber = idx + 1;
    });
    updateActiveDraft((curr) => ({ ...curr, exercises: updated }));
  };

  const handleCopyPreviousSet = (exIdx, setIdx) => {
    if (setIdx === 0) return;
    haptics.selection();
    const updated = JSON.parse(JSON.stringify(exercises));
    const prev = updated[exIdx].sets[setIdx - 1];
    updated[exIdx].sets[setIdx].weight = prev.weight;
    updated[exIdx].sets[setIdx].reps = prev.reps;
    updateActiveDraft((curr) => ({ ...curr, exercises: updated }));
    toast.success("Copied weight & reps from set #" + prev.setNumber);
  };

  const handleCopyAllPreviousSets = (exIdx) => {
    const updated = JSON.parse(JSON.stringify(exercises));
    const ex = updated[exIdx];
    const prevSets = ex.previousPerformance?.sets || [];
    if (prevSets.length === 0) return;

    ex.sets.forEach((set, sIdx) => {
      if (prevSets[sIdx]) {
        set.weight = prevSets[sIdx].weight;
        set.reps = prevSets[sIdx].reps;
      }
    });
    updateActiveDraft((curr) => ({ ...curr, exercises: updated }));
    toast.success(`Copied previous set values for ${ex.name}!`);
  };

  const handleRemoveExercise = (exIdx) => {
    if (window.confirm(`Remove this exercise from ${activeMemberInfo.name}'s workout?`)) {
      haptics.tick();
      const updated = exercises.filter((_, i) => i !== exIdx);
      updateActiveDraft((curr) => ({ ...curr, exercises: updated }));
    }
  };

  // Next-Workout Weight Change & Progression Rules handlers
  const handleChangePlannedWeight = (plannedObj) => {
    const key = plannedObj.exerciseKey;
    updateActiveDraft(
      (curr) => ({
        ...curr,
        plannedWeightChanges: {
          ...(curr.plannedWeightChanges || {}),
          [key]: plannedObj,
        },
      }),
      true
    );
  };

  const handleResolveIntention = async (intentionId, action, exerciseName) => {
    try {
      await workoutApi.resolveIntention(intentionId, { action });
      const key = normalizeExerciseKey(exerciseName);
      setExerciseMeta((prev) => ({
        ...prev,
        [key]: {
          ...(prev[key] || {}),
          pendingIntention: null,
        },
      }));
      toast.info(action === "dismiss" ? `Skipped planned weight change for ${exerciseName}` : "Updated");
    } catch (e) {
      toast.error("Failed to update weight intention");
    }
  };

  const handleApplyPendingWeight = async (exIdx, newWeightKg, intentionId) => {
    const updated = JSON.parse(JSON.stringify(exercises));
    const targetEx = updated[exIdx];
    if (!targetEx) return;
    targetEx.sets = (targetEx.sets || []).map((s) =>
      s.completed || s.setType === "warmup" ? s : { ...s, weight: Number(newWeightKg) }
    );
    updateActiveDraft((curr) => ({ ...curr, exercises: updated }));
    toast.success(`Set working weight to ${newWeightKg} kg for ${targetEx.name}!`);

    if (intentionId && isEditingSelf) {
      try {
        await workoutApi.resolveIntention(intentionId, {
          action: "complete",
          appliedWeight: Number(newWeightKg),
          resolvedSessionId: session?._id,
        });
        const key = normalizeExerciseKey(targetEx.name, targetEx.exerciseId);
        setExerciseMeta((prev) => ({
          ...prev,
          [key]: {
            ...(prev[key] || {}),
            pendingIntention: null,
          },
        }));
      } catch (e) {}
    }
  };

  const handleSaveProgressionRule = async (ex, ruleDraft) => {
    try {
      const identifier = ex.exerciseId || ex.name;
      const res = await workoutApi.upsertProgressionRule(identifier, {
        ...ruleDraft,
        exerciseName: ex.name,
      });
      const savedRule = res.data?.data?.rule;
      const key = normalizeExerciseKey(ex.name, ex.exerciseId);
      setExerciseMeta((prev) => ({
        ...prev,
        [key]: {
          ...(prev[key] || {}),
          rule: savedRule,
        },
      }));
      toast.success(`Saved ${ruleDraft.minReps}-${ruleDraft.maxReps} rep target for ${ex.name}`);
    } catch (err) {
      toast.error(err.response?.data?.message || "Invalid progression rule values");
    }
  };

  // Exercise Picker Selection
  const handleSelectFromPicker = async (selectedEx) => {
    const exName = selectedEx.name.trim();
    const targetMemberSnapshot = activeMemberId;

    if (replaceIndex !== null) {
      const updated = JSON.parse(JSON.stringify(exercises));
      const targetIdx = replaceIndex;
      updated[targetIdx] = {
        ...updated[targetIdx],
        exerciseId: selectedEx._id || null,
        name: exName,
        primaryMuscle: selectedEx.primaryMuscle || "Full Body",
        videoUrl: selectedEx.videoUrl || "",
        videoUrlFemale: selectedEx.videoUrlFemale || "",
        gifUrl: selectedEx.gifUrl || "",
        thumbnailUrl: selectedEx.thumbnailUrl || "",
        images: selectedEx.images || [],
        mediaType:
          selectedEx.mediaType ||
          (selectedEx.videoUrl ? "video" : selectedEx.gifUrl ? "gif" : "text_only"),
        instructions: selectedEx.instructions || [],
        equipment: selectedEx.equipment || "",
        difficulty: selectedEx.difficulty || "",
        category: selectedEx.category || "",
        previousPerformance: null,
      };
      setReplaceIndex(null);
      updateActiveDraft((curr) => ({ ...curr, exercises: updated }));
      toast.success(`Replaced with ${exName}`);

      if (targetMemberSnapshot === selfId) {
        try {
          const res = await workoutApi.getExercisePreviousPerformance(selectedEx._id || exName);
          const data = res.data?.data;
          const key = normalizeExerciseKey(exName, selectedEx._id);
          if (data) {
            setExerciseMeta((prev) => ({
              ...prev,
              [key]: {
                exerciseKey: key,
                rule: data.progressionRule,
                pendingIntention: data.pendingIntention || null,
                progression: data.progression,
              },
            }));
          }
          if (data?.hasPreviousPerformance && data?.previousSession) {
            setExercisesForSelfIdx((prev) => {
              const next = JSON.parse(JSON.stringify(prev));
              if (next[targetIdx]) {
                next[targetIdx].previousPerformance = data.previousSession;
                (data.previousSession.sets || []).forEach((ps, sIdx) => {
                  if (next[targetIdx].sets[sIdx]) {
                    next[targetIdx].sets[sIdx].previousWeight = ps.weight;
                    next[targetIdx].sets[sIdx].previousReps = ps.reps;
                  }
                });
              }
              return next;
            });
          }
        } catch (e) {}
      }
      return;
    }

    const newEx = {
      exerciseId: selectedEx._id || null,
      name: exName,
      primaryMuscle: selectedEx.primaryMuscle || "Full Body",
      videoUrl: selectedEx.videoUrl || "",
      videoUrlFemale: selectedEx.videoUrlFemale || "",
      gifUrl: selectedEx.gifUrl || "",
      thumbnailUrl: selectedEx.thumbnailUrl || "",
      images: selectedEx.images || [],
      mediaType:
        selectedEx.mediaType ||
        (selectedEx.videoUrl ? "video" : selectedEx.gifUrl ? "gif" : "text_only"),
      instructions: selectedEx.instructions || [],
      equipment: selectedEx.equipment || "",
      difficulty: selectedEx.difficulty || "",
      category: selectedEx.category || "",
      sets: [
        createEmptySet(1, { weight: isEditingSelf ? 20 : 0, reps: 10 }),
        createEmptySet(2, { weight: isEditingSelf ? 20 : 0, reps: 10 }),
        createEmptySet(3, { weight: isEditingSelf ? 20 : 0, reps: 10 }),
      ],
      previousPerformance: null,
    };

    const newIndex = exercises.length;
    const updated = [...exercises, newEx];
    updateActiveDraft((curr) => ({ ...curr, exercises: updated }));
    toast.success(`Added ${exName} for ${activeMemberInfo.name}!`);

    if (targetMemberSnapshot === selfId) {
      try {
        const res = await workoutApi.getExercisePreviousPerformance(selectedEx._id || exName);
        const data = res.data?.data;
        const key = normalizeExerciseKey(exName, selectedEx._id);
        if (data) {
          setExerciseMeta((prev) => ({
            ...prev,
            [key]: {
              exerciseKey: key,
              rule: data.progressionRule,
              pendingIntention: data.pendingIntention || null,
              progression: data.progression,
            },
          }));
        }
        if (data?.hasPreviousPerformance && data?.previousSession) {
          setExercisesForSelfIdx((prev) => {
            const next = JSON.parse(JSON.stringify(prev));
            if (next[newIndex]) {
              next[newIndex].previousPerformance = data.previousSession;
              (data.previousSession.sets || []).forEach((ps, sIdx) => {
                if (next[newIndex].sets[sIdx]) {
                  next[newIndex].sets[sIdx].previousWeight = ps.weight;
                  next[newIndex].sets[sIdx].previousReps = ps.reps;
                }
              });
            }
            return next;
          });
        }
      } catch (e) {}
    }
  };

  // Reuse Previous & Copy Squad Plan Handlers
  const handleOpenReuseModal = async () => {
    setIsLoadingPrevious(true);
    setIsReuseModalOpen(true);
    try {
      const res = await workoutApi.getPreviousDayExercises({
        planId: session?.workoutPlanId,
        dayOfWeek: session?.dayOfWeek,
        workoutName: session?.workoutName,
        planDayName: session?.planDayName,
        excludeSessionId: session?._id,
      });
      const data = res.data?.data;
      setPreviousSessionData(
        data?.hasPreviousWorkout && data?.previousSession ? data.previousSession : null
      );
    } catch (err) {
      console.warn("Failed to fetch previous exercises:", err);
    } finally {
      setIsLoadingPrevious(false);
    }
  };

  const handleConfirmReuseExercises = ({ exercises: chosenExercises }) => {
    setIsReuseModalOpen(false);
    if (!chosenExercises || chosenExercises.length === 0) return;

    const existingNames = new Set(exercises.map((e) => (e.name || "").toLowerCase()));
    const toAdd = chosenExercises.filter(
      (ce) => !existingNames.has((ce.name || "").toLowerCase())
    );
    if (toAdd.length === 0) {
      toast.info("All selected exercises are already in this workout!");
      return;
    }

    const updated = [...exercises, ...toAdd];
    updateActiveDraft((curr) => ({ ...curr, exercises: updated }));
    haptics.goal();
    toast.success(`Added ${toAdd.length} previous exercises!`);
  };

  const handleCopySquadPlan = ({
    teammate,
    workoutName: mateWorkoutName,
    exercises: copiedExercises,
    mode = "replace",
  }) => {
    if (!copiedExercises || copiedExercises.length === 0) return;
    let updatedExercises;
    let nextTitle = workoutTitle;

    if (mode === "replace") {
      updatedExercises = JSON.parse(JSON.stringify(copiedExercises));
      nextTitle = mateWorkoutName || `${teammate?.name || "Squad"}'s Workout`;
      toast.success(`Loaded "${nextTitle}" (${updatedExercises.length} exercises)!`);
    } else {
      const existingNames = new Set(
        exercises.map((e) => (e.name || "").toLowerCase().trim())
      );
      const toAdd = copiedExercises.filter(
        (ce) => !existingNames.has((ce.name || "").toLowerCase().trim())
      );
      if (toAdd.length === 0) {
        toast.info("All selected exercises are already in this workout!");
        return;
      }
      updatedExercises = [...exercises, ...JSON.parse(JSON.stringify(toAdd))];
      toast.success(`Added ${toAdd.length} exercise(s) from ${teammate?.name || "teammate"}'s plan!`);
    }

    updateActiveDraft((curr) => ({
      ...curr,
      workoutTitle: nextTitle,
      exercises: updatedExercises,
    }));
  };

  // Validate and finish/submit selected member workouts
  const handleFinishAllSelected = async () => {
    const includeSelf = selectedMemberIds.includes(selfId);
    const friendIds = selectedMemberIds.filter((id) => id !== selfId);

    // 1. Validate all selected drafts
    for (const memberId of selectedMemberIds) {
      const draft = memberDrafts[memberId];
      const memberName =
        memberId === selfId
          ? "your workout"
          : eligibleMembers.find((m) => String(m.userId) === memberId)?.name || "squad mate";

      if (memberId !== selfId && (!draft?.exercises || draft.exercises.length === 0)) {
        toast.error(
          `${memberName} has 0 exercises. Add exercises for ${memberName} or uncheck them first.`
        );
        setActiveMemberId(memberId);
        return;
      }

      for (const ex of draft?.exercises || []) {
        for (const s of ex.sets || []) {
          const err = validateSetForUI(s);
          if (err) {
            toast.error(`${memberName} — ${ex.name}: ${err}`);
            setActiveMemberId(memberId);
            return;
          }
        }
      }
    }

    haptics.goal();
    setIsSubmittingAll(true);
    let selfSuccess = !includeSelf;
    let friendSuccessCount = 0;

    try {
      // 2. Finish self session if selected
      if (includeSelf) {
        const selfDraft = memberDrafts[selfId] || {};
        const plannedArr = Object.values(selfDraft.plannedWeightChanges || {}).filter(
          (p) => p && p.applyNextSession
        );
        await onFinishWorkout({
          exercises: sanitizeExercisesForApi(selfDraft.exercises || []),
          durationSeconds: elapsedSeconds,
          notes: selfDraft.sessionNotes || "",
          plannedWeightChanges: plannedArr,
        });
        selfSuccess = true;
      }

      // 3. Submit pending friend logs via Squad Approval Workflow
      if (friendIds.length > 0) {
        const submissionsPayload = friendIds.map((fid) => {
          const fDraft = memberDrafts[fid] || {};
          const mateMeta = eligibleMembers.find((m) => String(m.userId) === fid);
          const plannedArr = Object.values(fDraft.plannedWeightChanges || {}).filter(
            (p) => p && p.applyNextSession
          );
          return {
            recipientId: fid,
            groupId: fDraft.groupId || mateMeta?.groupId || eligibleSquadData?.groups?.[0]?._id,
            workoutName: fDraft.workoutTitle || workoutTitle || "Squad Workout",
            date: session?.date,
            durationSeconds: elapsedSeconds,
            durationMinutes: Math.max(1, Math.round(elapsedSeconds / 60)),
            notes: fDraft.sessionNotes || "",
            exercises: sanitizeExercisesForApi(fDraft.exercises || []).map((ex) => ({
              ...ex,
              sets: ex.sets.map((s) => ({ ...s, completed: s.completed !== false })),
            })),
            plannedWeightChanges: plannedArr,
          };
        });

        const clientRequestId = `${session?._id || Date.now()}_${Date.now()}`;
        const submitRes = await squadWorkoutApi.submitBatch({
          clientRequestId,
          submissions: submissionsPayload,
        });

        const data = submitRes.data?.data;
        friendSuccessCount = data?.submittedCount || friendIds.length;
        queryClient.invalidateQueries({ queryKey: ["squad-workouts-sent"] });
        queryClient.invalidateQueries({ queryKey: ["squad-workouts-activity"] });
      }

      if (selfSuccess && friendSuccessCount === friendIds.length) {
        try {
          localStorage.removeItem(draftStorageKey);
        } catch (e) {}

        if (friendSuccessCount > 0) {
          toast.success(
            includeSelf
              ? `Saved your workout & sent ${friendSuccessCount} squad mate log${
                  friendSuccessCount === 1 ? "" : "s"
                } for approval!`
              : `Submitted ${friendSuccessCount} workout log${
                  friendSuccessCount === 1 ? "" : "s"
                } for squad approval!`
          );
        }
        if (!includeSelf) {
          onFinishFriendsOnly?.();
        }
      }
    } catch (err) {
      toast.error(
        err?.response?.data?.message || "Failed while saving workout. Your drafts are preserved."
      );
    } finally {
      setIsSubmittingAll(false);
    }
  };

  const formatTimer = (totalSeconds) => {
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    if (hrs > 0) {
      return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(
        secs
      ).padStart(2, "0")}`;
    }
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };

  const completedSets = useMemo(
    () => exercises.reduce((acc, ex) => acc + (ex.sets?.filter((s) => s.completed).length || 0), 0),
    [exercises]
  );
  const totalSets = useMemo(
    () => exercises.reduce((acc, ex) => acc + (ex.sets?.length || 0), 0),
    [exercises]
  );
  const totalVolume = useMemo(
    () =>
      exercises.reduce(
        (acc, ex) =>
          acc +
          (ex.sets || []).reduce(
            (sAcc, s) => sAcc + (s.completed ? (Number(s.weight) || 0) * (Number(s.reps) || 0) : 0),
            0
          ),
        0
      ),
    [exercises]
  );

  const selectedFriendsCount = selectedMemberIds.filter((id) => id !== selfId).length;
  const finishCtaLabel = selectedMemberIds.includes(selfId)
    ? selectedFriendsCount > 0
      ? `Finish & Send (${selectedFriendsCount})`
      : "Finish Workout"
    : `Send to ${selectedFriendsCount} Mate${selectedFriendsCount === 1 ? "" : "s"}`;

  return (
    <div className="space-y-4 pb-36 sm:pb-28">
      {/* Top Floating Sticky HUD Bar */}
      <div className="sticky top-0 sm:top-2 z-30 bg-white/95 backdrop-blur-md border border-purple-200/90 rounded-2xl sm:rounded-3xl p-3 sm:p-4 shadow-md space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {onMinimize && (
              <button
                type="button"
                onClick={() => {
                  haptics.tick();
                  onMinimize();
                }}
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                title="Minimize workout to dashboard"
              >
                <ArrowLeft className="w-4 h-4 stroke-[2.5]" />
              </button>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                <span className="text-[10px] font-black uppercase tracking-wider text-purple-700 truncate">
                  {isEditingSelf ? "Live Session" : `Draft: ${activeMemberInfo.name}`}
                </span>
              </div>
              <h2 className="text-sm sm:text-base font-black text-slate-900 truncate leading-tight">
                {workoutTitle}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                haptics.tick();
                toggleListening();
              }}
              className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center border font-bold text-xs transition-all cursor-pointer ${
                isListening
                  ? "bg-rose-500 border-rose-600 text-white shadow-md animate-pulse"
                  : "bg-lime-100 hover:bg-lime-200 border-lime-300 text-lime-950 shadow-2xs"
              }`}
              title="Hands-free Voice Workout Controller"
            >
              <Mic className="w-4 h-4 stroke-[2.5]" />
            </button>

            <button
              type="button"
              onClick={() => {
                haptics.tick();
                if (!isPaused) {
                  pausedAtRef.current = Date.now();
                  setIsPaused(true);
                } else {
                  if (pausedAtRef.current) {
                    totalPausedMsRef.current += Date.now() - pausedAtRef.current;
                    pausedAtRef.current = null;
                  }
                  setIsPaused(false);
                }
              }}
              className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center border font-bold text-xs transition-all cursor-pointer ${
                isPaused
                  ? "bg-amber-100 border-amber-300 text-amber-800"
                  : "bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200"
              }`}
              title={isPaused ? "Resume workout" : "Pause workout"}
            >
              {isPaused ? <Play className="w-4 h-4 fill-amber-700" /> : <Pause className="w-4 h-4" />}
            </button>

            <Button
              size="md"
              variant="primary"
              isLoading={isFinishing || isSubmittingAll}
              onClick={handleFinishAllSelected}
              className="font-black text-xs sm:text-sm min-h-[38px] sm:min-h-[42px] px-3 sm:px-4 shadow-md shadow-purple-600/25 bg-purple-600 hover:bg-purple-700 text-white rounded-xl shrink-0"
            >
              <Check className="w-4 h-4 mr-1 stroke-[3]" />{" "}
              {selectedFriendsCount > 0 ? "Submit All" : "Finish"}
            </Button>
          </div>
        </div>

        {/* Tier 2: 3-Pillar Mobile Metrics Strip */}
        <div className="grid grid-cols-3 gap-1.5 sm:gap-2 pt-1 border-t border-slate-100">
          <div className="p-1.5 sm:p-2 rounded-xl bg-slate-50 border border-slate-200/80 text-center">
            <span className="text-[9px] font-black uppercase text-slate-400 block">Duration</span>
            <span className="text-xs sm:text-sm font-black font-mono text-slate-900 block truncate">
              {formatTimer(elapsedSeconds)}
            </span>
          </div>
          <div className="p-1.5 sm:p-2 rounded-xl bg-slate-50 border border-slate-200/80 text-center">
            <span className="text-[9px] font-black uppercase text-slate-400 block">
              {isEditingSelf ? "Sets Done" : `${activeMemberInfo.name.split(" ")[0]}'s Sets`}
            </span>
            <span className="text-xs sm:text-sm font-black text-slate-900 block truncate">
              {completedSets} / {totalSets}
            </span>
          </div>
          <div className="p-1.5 sm:p-2 rounded-xl bg-slate-50 border border-slate-200/80 text-center">
            <span className="text-[9px] font-black uppercase text-slate-400 block">Volume</span>
            <span className="text-xs sm:text-sm font-black text-purple-700 block truncate">
              {totalVolume} kg
            </span>
          </div>
        </div>
      </div>

      {/* Squad Collaborative Selector & Independent Member Switcher (Phase 4) */}
      {eligibleMembers.length > 0 && (
        <div className="p-3 sm:p-4 rounded-3xl bg-white/95 border border-slate-200/90 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-black uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-purple-600" /> Who are you recording this workout for?
              </p>
              <p className="text-[11px] font-medium text-slate-500">
                Each member keeps completely separate weights, reps, RIR &amp; sets. Friend logs require their approval.
              </p>
            </div>
            <button
              type="button"
              onClick={handleSelectAllSquad}
              className="px-2.5 py-1 rounded-xl bg-purple-50 hover:bg-purple-100 border border-purple-200 text-purple-800 text-[11px] font-black cursor-pointer shrink-0"
            >
              + All Squad
            </button>
          </div>

          {/* Toggle Pills: Myself + Squad Mates */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleToggleMember(selfId)}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border transition-all flex items-center gap-1.5 cursor-pointer ${
                selectedMemberIds.includes(selfId)
                  ? "bg-purple-600 text-white border-purple-600 shadow-xs"
                  : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              Myself
            </button>

            {eligibleMembers.map((mate) => {
              const uid = String(mate.userId);
              const isSelected = selectedMemberIds.includes(uid);
              return (
                <button
                  key={uid}
                  type="button"
                  onClick={() => handleToggleMember(uid, mate)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border transition-all flex items-center gap-1.5 cursor-pointer ${
                    isSelected
                      ? "bg-indigo-600 text-white border-indigo-600 shadow-xs"
                      : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {isSelected ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : <Plus className="w-3.5 h-3.5" />}
                  {mate.name}
                </button>
              );
            })}
          </div>

          {/* Independent Member Draft Switcher Bar (shown whenever >=2 people selected OR friend active) */}
          {(selectedMemberIds.length > 1 || !isEditingSelf) && (
            <div className="pt-2 border-t border-slate-100 space-y-2">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                {selectedMemberIds.map((id) => {
                  const isSelf = id === selfId;
                  const label = isSelf
                    ? "Myself"
                    : eligibleMembers.find((m) => String(m.userId) === id)?.name || "Mate";
                  const isTabActive = activeMemberId === id;
                  const exCount = (memberDrafts[id]?.exercises || []).length;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        haptics.tick();
                        setActiveMemberId(id);
                      }}
                      className={`px-3 py-2 rounded-2xl text-xs font-black whitespace-nowrap border transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                        isTabActive
                          ? isSelf
                            ? "bg-purple-100 text-purple-950 border-purple-400 shadow-2xs"
                            : "bg-amber-100 text-amber-950 border-amber-400 shadow-2xs"
                          : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      <span>{label}</span>
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded-md ${
                          isTabActive ? "bg-white/80 text-slate-900" : "bg-slate-200 text-slate-600"
                        }`}
                      >
                        {exCount}
                      </span>
                    </button>
                  );
                })}
              </div>

              {!isEditingSelf && (
                <div className="p-2.5 rounded-2xl bg-amber-50/90 border border-amber-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 text-amber-950 font-bold">
                    <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>
                      Recording for <strong>{activeMemberInfo.name}</strong> — they will review &amp;
                      approve before this saves to their profile.
                    </span>
                  </div>
                  {exercises.length === 0 &&
                    (memberDrafts[selfId]?.exercises || []).length > 0 && (
                      <button
                        type="button"
                        onClick={handlePrefillStructureFromSelf}
                        className="px-2.5 py-1 rounded-xl bg-white border border-amber-300 text-amber-900 text-[11px] font-black flex items-center gap-1 hover:bg-amber-100 cursor-pointer"
                      >
                        <Copy className="w-3 h-3" /> Copy Exercise Names Only
                      </button>
                    )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Active Rest Timer Dock */}
      <AnimatePresence>
        {isRestActive && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="p-3.5 rounded-2xl bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-700 text-white shadow-lg flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center font-bold">
                <Timer className="w-4 h-4 animate-spin" />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-purple-200 block">
                  Rest Countdown
                </span>
                <span className="text-lg font-black font-mono">{formatTimer(restSeconds)}</span>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setRestSeconds((s) => Math.max(0, s - 15))}
                className="px-2 py-1 rounded-lg bg-white/20 hover:bg-white/30 text-xs font-bold transition-colors cursor-pointer"
              >
                -15s
              </button>
              <button
                type="button"
                onClick={() => setRestSeconds((s) => s + 15)}
                className="px-2 py-1 rounded-lg bg-white/20 hover:bg-white/30 text-xs font-bold transition-colors cursor-pointer"
              >
                +15s
              </button>
              <button
                type="button"
                onClick={() => setIsRestActive(false)}
                className="px-2 py-1 rounded-lg bg-white/20 hover:bg-white/30 text-xs font-bold transition-colors cursor-pointer ml-1"
              >
                Skip
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Workout Metadata Header */}
      <div className="bg-slate-50/80 border border-slate-200/90 rounded-2xl p-3.5 sm:p-4 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <input
            type="text"
            value={workoutTitle}
            onChange={(e) =>
              updateActiveDraft((curr) => ({ ...curr, workoutTitle: e.target.value }))
            }
            className="text-xs font-black uppercase tracking-wider text-purple-700 bg-transparent focus:outline-none focus:bg-white focus:px-2 rounded-lg flex-1 min-w-0"
          />
          <span className="text-xs text-slate-500 font-bold shrink-0">{session?.date}</span>
        </div>
        <input
          type="text"
          placeholder={`Notes for ${activeMemberInfo.name}'s workout...`}
          value={sessionNotes}
          onChange={(e) =>
            updateActiveDraft((curr) => ({ ...curr, sessionNotes: e.target.value }))
          }
          className="w-full text-xs font-medium text-slate-800 bg-white border border-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:border-purple-400"
        />
      </div>

      {/* Exercises Section */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1">
          <div>
            <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
              {isEditingSelf ? "Workout Exercises" : `${activeMemberInfo.name}'s Exercises`} (
              {exercises.length})
            </h2>
            <p className="text-xs text-slate-500 font-medium">
              Log weight, reps, optional assisted reps, RIR, and next-session targets
            </p>
          </div>
          <div className="grid grid-cols-3 gap-1.5 sm:gap-2 w-full sm:w-auto pt-1 sm:pt-0">
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                haptics.tick();
                setIsSquadPlanModalOpen(true);
              }}
              className="text-[11px] sm:text-xs font-bold min-h-[42px] px-2 sm:px-3 shadow-2xs text-lime-800 bg-lime-50/70 border-lime-300 hover:bg-lime-100 justify-center"
              title="Copy a squad mate's today's workout plan"
            >
              <Users className="w-3.5 h-3.5 mr-1 text-lime-700 shrink-0" />
              <span className="truncate">Squad Plan</span>
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={handleOpenReuseModal}
              className="text-[11px] sm:text-xs font-bold min-h-[42px] px-2 sm:px-3 shadow-2xs text-purple-700 border-purple-200 hover:bg-purple-50 justify-center"
            >
              <Sparkles className="w-3.5 h-3.5 mr-1 fill-purple-600 text-purple-600 shrink-0" />
              <span className="truncate">Prev Day</span>
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setReplaceIndex(null);
                setShowPickerModal(true);
              }}
              className="text-[11px] sm:text-xs font-bold min-h-[42px] px-2 sm:px-3 shadow-xs justify-center"
            >
              <Plus className="w-3.5 h-3.5 mr-1 stroke-[3] shrink-0" />
              <span className="truncate">Add</span>
            </Button>
          </div>
        </div>

        {/* Empty state */}
        {exercises.length === 0 && (
          <div className="p-5 sm:p-8 rounded-3xl bg-slate-50 border border-dashed border-slate-300 text-center space-y-3.5">
            <div className="w-12 h-12 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center mx-auto">
              <Dumbbell className="w-6 h-6 stroke-[2.5]" />
            </div>
            <div className="space-y-1">
              <h4 className="font-black text-slate-900 text-sm">
                No exercises added for {activeMemberInfo.name} yet
              </h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                {!isEditingSelf && (memberDrafts[selfId]?.exercises || []).length > 0
                  ? `Pre-fill exercise names from your own workout (with clean empty sets for ${activeMemberInfo.name}), or browse the exercise library.`
                  : "Copy a squad mate's today's plan, pull in exercises from your previous session, or browse our exercise library."}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2 pt-1">
              {!isEditingSelf && (memberDrafts[selfId]?.exercises || []).length > 0 && (
                <Button
                  size="md"
                  variant="primary"
                  onClick={handlePrefillStructureFromSelf}
                  className="font-black text-xs min-h-[46px] justify-center"
                >
                  <Copy className="w-4 h-4 mr-1.5 shrink-0" />
                  <span>Use My Exercise List</span>
                </Button>
              )}
              <Button
                size="md"
                variant="outline"
                onClick={() => {
                  haptics.tick();
                  setIsSquadPlanModalOpen(true);
                }}
                className="font-black text-xs min-h-[46px] border-lime-300 bg-lime-50 text-lime-900 justify-center"
              >
                <Users className="w-4 h-4 mr-1.5 shrink-0" />
                <span>Copy Squad Mate&apos;s Today Plan</span>
              </Button>
              <Button
                size="md"
                variant="secondary"
                onClick={() => {
                  setReplaceIndex(null);
                  setShowPickerModal(true);
                }}
                className="font-black text-xs min-h-[46px] justify-center"
              >
                <Plus className="w-4 h-4 mr-1.5 stroke-[3] shrink-0" />
                <span>Browse Library</span>
              </Button>
            </div>
          </div>
        )}

        {/* Exercises Cards */}
        {exercises.map((exercise, exIdx) => {
          const exKey = normalizeExerciseKey(exercise.name, exercise.exerciseId);
          return (
            <LiveWorkoutExerciseCard
              key={`${activeMemberId}-${exercise.exerciseId || exercise.name}-${exIdx}`}
              exercise={exercise}
              exIdx={exIdx}
              exerciseMeta={isEditingSelf ? exerciseMeta[exKey] || null : null}
              plannedChange={plannedChangesMap[exKey] || null}
              onChangePlannedWeight={handleChangePlannedWeight}
              onResolveIntention={handleResolveIntention}
              onApplyPendingWeight={handleApplyPendingWeight}
              onSaveProgressionRule={handleSaveProgressionRule}
              readOnlyHistoryActions={!isEditingSelf}
              onToggleSet={handleToggleSet}
              onUpdateSet={handleUpdateSet}
              onStepValue={handleStepValue}
              onAddSet={handleAddSet}
              onRemoveSet={handleRemoveSet}
              onCopyPreviousSet={handleCopyPreviousSet}
              onCopyAllPreviousSets={handleCopyAllPreviousSets}
              onRemoveExercise={handleRemoveExercise}
              onReplaceExercise={(idx) => {
                setReplaceIndex(idx);
                setShowPickerModal(true);
              }}
              onInspectExercise={(ex) => {
                setInspectExercise(ex);
                setIsDetailOpen(true);
              }}
              onViewHistory={(name, id) => {
                setHistoryTarget({ name, id });
                setIsHistoryOpen(true);
              }}
            />
          );
        })}
      </div>

      {/* Sticky Mobile Bottom Bar */}
      <div className="sticky bottom-20 sm:bottom-6 z-20 flex items-center justify-between gap-2 p-2.5 sm:p-3 rounded-2xl bg-white/95 backdrop-blur-md border border-purple-200/90 shadow-xl max-w-xl mx-auto">
        <Button
          size="md"
          variant="secondary"
          onClick={() => {
            haptics.selection();
            setReplaceIndex(null);
            setShowPickerModal(true);
          }}
          className="flex-1 font-black text-xs min-h-[44px] shadow-2xs"
        >
          <Plus className="w-4 h-4 mr-1 stroke-[3]" /> Add Exercise
        </Button>

        <Button
          size="md"
          variant="primary"
          isLoading={isFinishing || isSubmittingAll}
          onClick={handleFinishAllSelected}
          className="flex-1 font-black text-xs min-h-[44px] shadow-lg shadow-purple-600/25"
        >
          {selectedFriendsCount > 0 ? (
            <Send className="w-3.5 h-3.5 mr-1.5 stroke-[2.5]" />
          ) : (
            <Check className="w-4 h-4 mr-1.5 stroke-[3]" />
          )}
          {finishCtaLabel}
        </Button>
      </div>

      {/* Discard Workout Button */}
      <div className="pt-2 flex justify-center">
        <button
          type="button"
          onClick={() => {
            if (
              window.confirm(
                "Are you sure you want to cancel this workout? Current unsaved session progress will be discarded."
              )
            ) {
              try {
                localStorage.removeItem(draftStorageKey);
              } catch (e) {}
              onCancelWorkout();
            }
          }}
          className="text-xs font-bold text-rose-600 hover:text-rose-800 hover:underline min-h-[44px] flex items-center cursor-pointer"
        >
          Cancel Workout Session
        </button>
      </div>

      <ExercisePickerModal
        open={showPickerModal}
        onClose={() => {
          setShowPickerModal(false);
          setReplaceIndex(null);
        }}
        onSelectExercise={handleSelectFromPicker}
        replaceMode={replaceIndex !== null}
        replacingExerciseName={
          replaceIndex !== null && exercises[replaceIndex] ? exercises[replaceIndex].name : ""
        }
      />

      {isHistoryOpen && (
        <ExerciseHistoryModal
          open={isHistoryOpen}
          onClose={() => setIsHistoryOpen(false)}
          exerciseName={historyTarget.name}
          exerciseId={historyTarget.id}
        />
      )}

      {inspectExercise && (
        <ExerciseDetailSheet
          exercise={inspectExercise}
          open={isDetailOpen}
          onOpenChange={setIsDetailOpen}
        />
      )}

      <ReusePreviousExercisesModal
        open={isReuseModalOpen}
        onOpenChange={setIsReuseModalOpen}
        workoutName={workoutTitle}
        previousSession={previousSessionData}
        isLoading={isLoadingPrevious}
        onConfirmReuse={handleConfirmReuseExercises}
        onStartFresh={() => setIsReuseModalOpen(false)}
      />

      <CopySquadPlanModal
        open={isSquadPlanModalOpen}
        onOpenChange={setIsSquadPlanModalOpen}
        hasExistingExercises={exercises.length > 0}
        onCopyPlan={handleCopySquadPlan}
      />
    </div>
  );
};

export default LiveWorkoutTracker;
