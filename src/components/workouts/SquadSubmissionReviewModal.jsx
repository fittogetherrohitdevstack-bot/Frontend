import React, { useState, useEffect } from "react";
import { Sheet } from "../ui/Sheet";
import { Button } from "../ui/Button";
import { Avatar } from "../ui/Avatar";
import {
  Check,
  X,
  Edit3,
  Clock,
  Calendar,
  Dumbbell,
  AlertCircle,
  ArrowUpRight,
  Ban,
  ShieldCheck,
} from "lucide-react";
import { haptics } from "../../motion/Haptics";
import { toast } from "sonner";
import { RIR_OPTIONS, formatRirLabel, validateSetForUI } from "../../utils/progression";

export const SquadSubmissionReviewModal = ({
  submission,
  open,
  onOpenChange,
  currentUserId,
  onAccept,
  onReject,
  onCancel,
  isAccepting = false,
  isRejecting = false,
  isCancelling = false,
}) => {
  const [editMode, setEditMode] = useState(false);
  const [showRejectBox, setShowRejectBox] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [workoutName, setWorkoutName] = useState("");
  const [date, setDate] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(45);
  const [notes, setNotes] = useState("");
  const [exercises, setExercises] = useState([]);
  const [plannedWeightChanges, setPlannedWeightChanges] = useState([]);

  useEffect(() => {
    if (submission && open) {
      setEditMode(false);
      setShowRejectBox(false);
      setRejectionReason("");
      setWorkoutName(submission.workoutName || "Squad Workout");
      setDate(submission.date || "");
      setDurationMinutes(submission.durationMinutes || 45);
      setNotes(submission.notes || "");
      setExercises(
        JSON.parse(
          JSON.stringify(
            (submission.exercises || []).map((ex) => ({
              exerciseId: ex.exerciseId || null,
              name: ex.name || "Exercise",
              primaryMuscle: ex.primaryMuscle || "",
              notes: ex.notes || "",
              sets: (ex.sets || []).map((s, idx) => ({
                setNumber: s.setNumber || idx + 1,
                weight: s.weight ?? 0,
                reps: s.reps ?? 0,
                completed: s.completed !== false,
                rir: s.rir !== undefined ? s.rir : null,
                assistedReps: s.assistedReps !== undefined ? s.assistedReps : null,
                setType: s.setType || "working",
                notes: s.notes || "",
              })),
            }))
          )
        )
      );
      setPlannedWeightChanges(
        JSON.parse(JSON.stringify(submission.plannedWeightChanges || []))
      );
    }
  }, [submission, open]);

  if (!submission) return null;

  const recipientId = String(submission.recipientId?._id || submission.recipientId || "");
  const submitterId = String(submission.submitterId?._id || submission.submitterId || "");
  const isRecipient = String(currentUserId || "") === recipientId;
  const isSubmitter = String(currentUserId || "") === submitterId;
  const isPending = submission.status === "pending";

  const handleSetFieldChange = (exIdx, setIdx, field, val) => {
    setExercises((prev) => {
      const next = JSON.parse(JSON.stringify(prev));
      if (field === "completed") {
        next[exIdx].sets[setIdx].completed = !next[exIdx].sets[setIdx].completed;
      } else if (field === "rir" || field === "assistedReps") {
        next[exIdx].sets[setIdx][field] =
          val === null || val === "" ? null : Number(val);
      } else if (field === "setType") {
        next[exIdx].sets[setIdx].setType = val === "warmup" ? "warmup" : "working";
      } else {
        next[exIdx].sets[setIdx][field] = val === "" ? 0 : Math.max(0, Number(val));
      }
      return next;
    });
  };

  const handleConfirmAccept = () => {
    for (const ex of exercises) {
      for (const s of ex.sets || []) {
        const err = validateSetForUI(s);
        if (err) {
          toast.error(`${ex.name}: ${err}`);
          return;
        }
      }
    }
    haptics.goal();
    onAccept?.(submission._id, {
      workoutName: workoutName.trim() || "Squad Workout",
      date,
      durationMinutes: Math.max(1, Number(durationMinutes) || 45),
      notes,
      exercises,
      plannedWeightChanges,
    });
  };

  const handleConfirmReject = () => {
    haptics.tick();
    onReject?.(submission._id, rejectionReason.trim());
  };

  const statusPill =
    submission.status === "pending"
      ? "bg-amber-100 text-amber-800 border-amber-300"
      : submission.status === "accepted"
      ? "bg-emerald-100 text-emerald-800 border-emerald-300"
      : submission.status === "rejected"
      ? "bg-rose-100 text-rose-800 border-rose-300"
      : "bg-slate-100 text-slate-600 border-slate-200";

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={submission.workoutName || "Squad Workout Review"}
      description={
        isRecipient
          ? `Logged for you by ${submission.submitterId?.name || "Squad Mate"}`
          : `Sent to ${submission.recipientId?.name || "Squad Mate"}`
      }
    >
      <div className="space-y-4 pb-8">
        {/* Submitter / Recipient Summary Card */}
        <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <Avatar
                src={
                  isRecipient
                    ? submission.submitterId?.profileImage
                    : submission.recipientId?.profileImage
                }
                name={
                  isRecipient
                    ? submission.submitterId?.name
                    : submission.recipientId?.name
                }
                size="sm"
              />
              <div className="min-w-0">
                <p className="text-xs font-black text-slate-900 truncate">
                  {isRecipient
                    ? `From ${submission.submitterId?.name || "Squad Mate"}`
                    : `To ${submission.recipientId?.name || "Squad Mate"}`}
                </p>
                <p className="text-[11px] font-bold text-slate-500 flex items-center gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3 h-3" /> {submission.date}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {submission.durationMinutes || 45} min
                  </span>
                  {submission.groupId?.name && (
                    <span className="text-purple-700">• {submission.groupId.name}</span>
                  )}
                </p>
              </div>
            </div>
            <span
              className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-full border shrink-0 ${statusPill}`}
            >
              {submission.status}
            </span>
          </div>

          {submission.status === "rejected" && submission.rejectionReason && (
            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 font-semibold">
              Decline note: &ldquo;{submission.rejectionReason}&rdquo;
            </div>
          )}

          {isRecipient && isPending && (
            <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/70">
              <span className="text-[11px] font-semibold text-slate-600 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                Only saves to your workout history after you accept.
              </span>
              <button
                type="button"
                onClick={() => {
                  haptics.tick();
                  setEditMode(!editMode);
                }}
                className={`px-2.5 py-1 rounded-xl text-[11px] font-black border flex items-center gap-1 cursor-pointer shrink-0 ${
                  editMode
                    ? "bg-purple-600 text-white border-purple-600"
                    : "bg-white text-purple-700 border-purple-200 hover:bg-purple-50"
                }`}
              >
                <Edit3 className="w-3 h-3" />
                {editMode ? "Done Editing" : "Edit Details"}
              </button>
            </div>
          )}
        </div>

        {/* Editable Header Fields when Recipient enables Edit Mode */}
        {editMode && isRecipient && isPending && (
          <div className="p-3 rounded-2xl bg-purple-50/60 border border-purple-200 space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div className="sm:col-span-2">
                <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">
                  Workout Name
                </label>
                <input
                  type="text"
                  value={workoutName}
                  onChange={(e) => setWorkoutName(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-xl bg-white border border-slate-200 text-xs font-black text-slate-900"
                />
              </div>
              <div>
                <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">
                  Duration (min)
                </label>
                <input
                  type="number"
                  min="1"
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value) || 1)}
                  className="w-full h-9 px-2.5 rounded-xl bg-white border border-slate-200 text-xs font-black text-slate-900"
                />
              </div>
            </div>
            <div>
              <label className="text-[10px] font-black uppercase text-slate-500 block mb-1">
                Notes
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Workout notes..."
                className="w-full h-9 px-2.5 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-800"
              />
            </div>
          </div>
        )}

        {/* Exercises & Sets Inspection / Editing */}
        <div className="space-y-3">
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-500 px-1 flex items-center gap-1.5">
            <Dumbbell className="w-3.5 h-3.5 text-purple-600" />
            Exercises ({exercises.length})
          </h4>

          {exercises.map((ex, exIdx) => (
            <div
              key={exIdx}
              className="p-3 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-black text-slate-900 truncate">
                    {ex.name}
                  </p>
                  {ex.primaryMuscle && (
                    <span className="text-[10px] font-bold uppercase text-purple-700">
                      {ex.primaryMuscle}
                    </span>
                  )}
                </div>
                <span className="text-[10px] font-bold text-slate-500 shrink-0">
                  {(ex.sets || []).length} sets
                </span>
              </div>

              <div className="space-y-2">
                {(ex.sets || []).map((s, sIdx) => {
                  const err = editMode ? validateSetForUI(s) : null;
                  return (
                    <div
                      key={sIdx}
                      className={`p-2 rounded-xl border text-xs ${
                        err
                          ? "bg-rose-50 border-rose-300"
                          : "bg-slate-50/90 border-slate-200/80"
                      }`}
                    >
                      {editMode && isRecipient && isPending ? (
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                handleSetFieldChange(
                                  exIdx,
                                  sIdx,
                                  "setType",
                                  s.setType === "warmup" ? "working" : "warmup"
                                )
                              }
                              className={`px-2 h-8 rounded-lg text-[10px] font-black border cursor-pointer ${
                                s.setType === "warmup"
                                  ? "bg-amber-100 text-amber-800 border-amber-300"
                                  : "bg-white text-slate-700 border-slate-200"
                              }`}
                            >
                              {s.setType === "warmup" ? "W" : `#${s.setNumber || sIdx + 1}`}
                            </button>
                            <div className="flex-1 flex items-center gap-1">
                              <input
                                type="number"
                                step="0.5"
                                min="0"
                                value={s.weight}
                                onChange={(e) =>
                                  handleSetFieldChange(exIdx, sIdx, "weight", e.target.value)
                                }
                                className="w-full h-8 px-2 rounded-lg bg-white border border-slate-200 font-black text-center text-xs"
                              />
                              <span className="text-[10px] font-bold text-slate-400">kg</span>
                            </div>
                            <div className="flex-1 flex items-center gap-1">
                              <input
                                type="number"
                                min="0"
                                value={s.reps}
                                onChange={(e) =>
                                  handleSetFieldChange(exIdx, sIdx, "reps", e.target.value)
                                }
                                className="w-full h-8 px-2 rounded-lg bg-white border border-slate-200 font-black text-center text-xs"
                              />
                              <span className="text-[10px] font-bold text-slate-400">reps</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleSetFieldChange(exIdx, sIdx, "completed")}
                              className={`w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer ${
                                s.completed
                                  ? "bg-emerald-500 text-white"
                                  : "bg-slate-200 text-slate-500"
                              }`}
                            >
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                            </button>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-200/70">
                            <div className="flex items-center gap-1 flex-wrap">
                              <span className="text-[10px] font-black text-slate-400">RIR:</span>
                              {RIR_OPTIONS.map((opt) => {
                                const isSel =
                                  s.rir !== null &&
                                  s.rir !== undefined &&
                                  Number(s.rir) === opt.value;
                                return (
                                  <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() =>
                                      handleSetFieldChange(
                                        exIdx,
                                        sIdx,
                                        "rir",
                                        isSel ? null : opt.value
                                      )
                                    }
                                    className={`px-1.5 h-6 rounded text-[10px] font-black cursor-pointer ${
                                      isSel
                                        ? "bg-purple-600 text-white"
                                        : "bg-white border border-slate-200 text-slate-600"
                                    }`}
                                  >
                                    {opt.shortLabel}
                                  </button>
                                );
                              })}
                            </div>
                            <div className="flex items-center gap-1">
                              <span className="text-[10px] font-bold text-slate-400">Asst:</span>
                              <input
                                type="number"
                                min="0"
                                max={Number(s.reps) || undefined}
                                placeholder="—"
                                value={s.assistedReps ?? ""}
                                onChange={(e) =>
                                  handleSetFieldChange(
                                    exIdx,
                                    sIdx,
                                    "assistedReps",
                                    e.target.value === "" ? null : e.target.value
                                  )
                                }
                                className="w-12 h-6 px-1 text-center rounded bg-white border border-slate-200 text-[11px] font-black"
                              />
                            </div>
                          </div>
                          {err && (
                            <p className="text-[10px] font-bold text-rose-700 flex items-center gap-1">
                              <AlertCircle className="w-3 h-3" /> {err}
                            </p>
                          )}
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 font-bold text-slate-800">
                            <span className="text-[11px] font-mono text-slate-400">
                              {s.setType === "warmup" ? "W" : `#${s.setNumber || sIdx + 1}`}
                            </span>
                            <span className="font-black">
                              {s.weight} kg × {s.reps} reps
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-1">
                            {s.assistedReps != null && s.assistedReps > 0 && (
                              <span className="text-[10px] font-extrabold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-200">
                                {s.assistedReps} assisted
                              </span>
                            )}
                            <span className="text-[10px] font-extrabold text-purple-700 bg-purple-50 px-1.5 py-0.5 rounded border border-purple-200">
                              {formatRirLabel(s.rir)}
                            </span>
                            {!s.completed && (
                              <span className="text-[10px] font-bold text-slate-400">Skipped</span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {ex.notes && (
                <p className="text-[11px] font-medium text-slate-600 bg-slate-50 px-2.5 py-1.5 rounded-xl">
                  Note: {ex.notes}
                </p>
              )}
            </div>
          ))}
        </div>

        {/* Planned Next-Session Weight Updates Included */}
        {plannedWeightChanges.length > 0 && (
          <div className="p-3 rounded-2xl bg-amber-50/80 border border-amber-200 space-y-1.5">
            <p className="text-[11px] font-black uppercase tracking-wider text-amber-800 flex items-center gap-1">
              <ArrowUpRight className="w-3.5 h-3.5" /> Planned Next-Workout Weight Updates
            </p>
            {plannedWeightChanges.map((pw, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between text-xs font-bold text-slate-800 bg-white/80 px-2.5 py-1.5 rounded-xl border border-amber-200/70"
              >
                <span className="truncate">{pw.exerciseName}</span>
                <span className="text-amber-900 font-black shrink-0">
                  {pw.proposedWeight != null ? `${pw.proposedWeight} kg next` : "Update flagged"}
                </span>
              </div>
            ))}
          </div>
        )}

        {!editMode && submission.notes && (
          <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-700 font-medium">
            <strong className="text-slate-900">Session Notes:</strong> {submission.notes}
          </div>
        )}

        {/* Approval / Rejection Controls for Recipient */}
        {isRecipient && isPending && (
          <div className="space-y-3 pt-2 border-t border-slate-200">
            {showRejectBox ? (
              <div className="p-3 rounded-2xl bg-rose-50/90 border border-rose-200 space-y-2.5">
                <label className="text-xs font-black text-rose-900 block">
                  Optional reason for declining:
                </label>
                <input
                  type="text"
                  maxLength={250}
                  placeholder="e.g. Logged wrong weight on squats, I'll log my own"
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-white border border-rose-300 text-xs font-medium text-slate-900"
                />
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowRejectBox(false)}
                    className="flex-1 min-h-[42px] text-xs font-bold justify-center"
                  >
                    Back
                  </Button>
                  <Button
                    type="button"
                    variant="primary"
                    isLoading={isRejecting}
                    onClick={handleConfirmReject}
                    className="flex-1 min-h-[42px] text-xs font-black justify-center bg-rose-600 hover:bg-rose-700 text-white"
                  >
                    Confirm Decline
                  </Button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                <Button
                  type="button"
                  variant="outline"
                  disabled={isAccepting || isRejecting}
                  onClick={() => setShowRejectBox(true)}
                  className="w-full min-h-[46px] justify-center text-xs font-black text-rose-600 border-rose-200 hover:bg-rose-50"
                >
                  <X className="w-4 h-4 mr-1.5" /> Reject
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  isLoading={isAccepting}
                  disabled={isAccepting || isRejecting}
                  onClick={handleConfirmAccept}
                  className="w-full min-h-[46px] justify-center text-xs font-black shadow-md shadow-purple-600/20"
                >
                  <Check className="w-4 h-4 mr-1.5 stroke-[3]" /> Accept &amp; Save
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Cancel Option for Submitter */}
        {isSubmitter && isPending && (
          <div className="pt-2 border-t border-slate-200 flex justify-end">
            <Button
              type="button"
              variant="outline"
              isLoading={isCancelling}
              onClick={() => onCancel?.(submission._id)}
              className="w-full sm:w-auto min-h-[42px] text-xs font-black text-rose-600 border-rose-200 hover:bg-rose-50 justify-center"
            >
              <Ban className="w-3.5 h-3.5 mr-1.5" /> Cancel Pending Submission
            </Button>
          </div>
        )}
      </div>
    </Sheet>
  );
};

export default SquadSubmissionReviewModal;
