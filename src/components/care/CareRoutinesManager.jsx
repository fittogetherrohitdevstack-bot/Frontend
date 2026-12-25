import React, { useState } from "react";
import { GlassCard } from "../ui/GlassCard";
import { Button } from "../ui/Button";
import { Sheet } from "../ui/Sheet";
import { Switch } from "../ui/Switch";
import {
  Plus,
  Edit2,
  Trash2,
  GripVertical,
  ArrowUp,
  ArrowDown,
  Sun,
  Moon,
  Droplets,
  Sparkles,
  Clock,
  PauseCircle,
  PlayCircle,
  Save,
  FileJson,
} from "lucide-react";
import { haptics } from "../../motion/Haptics";
import { toast } from "sonner";

const SKIN_CATEGORIES = [
  "cleanser",
  "toner",
  "serum",
  "treatment",
  "moisturizer",
  "sunscreen",
  "exfoliant",
  "mask",
  "eye_care",
  "lip_care",
  "other",
];

const HAIR_CATEGORIES = [
  "oil_massage",
  "pre_wash",
  "shampoo",
  "conditioner",
  "hair_mask",
  "serum_tonic",
  "leave_in",
  "scalp_treatment",
  "heat_protectant",
  "supplement_habit",
  "other",
];

const WEEKDAY_LABELS = [
  { val: 0, label: "Sun" },
  { val: 1, label: "Mon" },
  { val: 2, label: "Tue" },
  { val: 3, label: "Wed" },
  { val: 4, label: "Thu" },
  { val: 5, label: "Fri" },
  { val: 6, label: "Sat" },
];

const createNewStep = (idx = 0, defaultCategory = "other") => ({
  stepId: `step_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
  order: idx,
  name: "",
  description: "",
  productName: "",
  category: defaultCategory,
  scheduledTime: "",
  frequency: "daily",
  weekdays: [0, 1, 2, 3, 4, 5, 6],
  estimatedMinutes: 2,
  notes: "",
  isOptional: false,
  isActive: true,
});

export const CareRoutinesManager = ({
  domain = "skin",
  routines = [],
  onCreateRoutine,
  onUpdateRoutine,
  onDeleteRoutine,
  onToggleActive,
  onReorderSteps,
  onOpenAiGenerator,
  onOpenJsonImport,
  isMutating = false,
}) => {
  const isSkin = domain === "skin";
  const categories = isSkin ? SKIN_CATEGORIES : HAIR_CATEGORIES;
  const routineTypes = isSkin
    ? [
        { id: "am", label: "Morning (AM)" },
        { id: "pm", label: "Night (PM)" },
        { id: "weekly", label: "Weekly" },
        { id: "custom", label: "Custom" },
      ]
    : [
        { id: "am", label: "Daily / Morning (AM)" },
        { id: "pm", label: "Night (PM)" },
        { id: "wash_day", label: "Wash Day" },
        { id: "weekly", label: "Weekly Oil / Mask" },
        { id: "custom", label: "Custom" },
      ];

  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingRoutine, setEditingRoutine] = useState(null);
  const [name, setName] = useState("");
  const [routineType, setRoutineType] = useState("am");
  const [timeOfDay, setTimeOfDay] = useState("08:00");
  const [description, setDescription] = useState("");
  const [steps, setSteps] = useState([]);
  const [dragStepIdx, setDragStepIdx] = useState(null);

  const openCreateModal = () => {
    setEditingRoutine(null);
    setName(isSkin ? "Morning Routine" : "Wash Day Routine");
    setRoutineType(isSkin ? "am" : "wash_day");
    setTimeOfDay("08:00");
    setDescription("");
    setSteps([createNewStep(0, isSkin ? "cleanser" : "shampoo")]);
    setIsEditorOpen(true);
  };

  const openEditModal = (routine) => {
    setEditingRoutine(routine);
    setName(routine.name || "");
    setRoutineType(routine.routineType || "am");
    setTimeOfDay(routine.timeOfDay || "08:00");
    setDescription(routine.description || "");
    setSteps(
      JSON.parse(JSON.stringify(routine.steps || [])).sort(
        (a, b) => (a.order || 0) - (b.order || 0)
      )
    );
    setIsEditorOpen(true);
  };

  const handleMoveStepInEditor = (idx, dir) => {
    haptics.tick();
    setSteps((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const temp = copy[idx];
      copy[idx] = copy[target];
      copy[target] = temp;
      return copy.map((s, i) => ({ ...s, order: i }));
    });
  };

  const handleSaveEditor = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Please enter a routine name");
      return;
    }

    const seen = new Set();
    for (let i = 0; i < steps.length; i++) {
      const st = steps[i];
      if (!st.name?.trim()) {
        toast.error(`Step #${i + 1} needs a step name`);
        return;
      }
      const lower = st.name.trim().toLowerCase();
      if (seen.has(lower)) {
        toast.error(`Duplicate step "${st.name.trim()}" in the same routine is not allowed.`);
        return;
      }
      seen.add(lower);
    }

    const payload = {
      name: name.trim(),
      routineType,
      timeOfDay,
      description: description.trim(),
      steps: steps.map((s, idx) => ({ ...s, order: idx })),
    };

    if (editingRoutine) {
      onUpdateRoutine?.(editingRoutine._id, payload, () => setIsEditorOpen(false));
    } else {
      onCreateRoutine?.(payload, () => setIsEditorOpen(false));
    }
  };

  const handleDragReorderSavedRoutine = (routine, fromIdx, toIdx) => {
    if (fromIdx === null || fromIdx === toIdx || toIdx < 0) return;
    const sorted = [...(routine.steps || [])].sort((a, b) => (a.order || 0) - (b.order || 0));
    const [moved] = sorted.splice(fromIdx, 1);
    sorted.splice(toIdx, 0, moved);
    onReorderSteps?.(
      routine._id,
      sorted.map((s) => s.stepId)
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base sm:text-lg font-black text-slate-900">
            My {isSkin ? "Skincare" : "Hair Care"} Routines ({routines.length})
          </h2>
          <p className="text-xs text-slate-500">
            Manage steps, reorder, pause, or adjust weekdays. Past completed days remain intact.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={onOpenJsonImport}
            className="text-xs font-black min-h-[40px]"
          >
            <FileJson className="w-3.5 h-3.5 mr-1 text-slate-700" /> Import JSON
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={onOpenAiGenerator}
            className="text-xs font-black min-h-[40px]"
          >
            <Sparkles className="w-3.5 h-3.5 mr-1 text-purple-600" /> AI Builder
          </Button>
          <Button
            size="sm"
            variant="primary"
            onClick={openCreateModal}
            className="text-xs font-black min-h-[40px]"
          >
            <Plus className="w-4 h-4 mr-1 stroke-[3]" /> New Routine
          </Button>
        </div>
      </div>

      {routines.length === 0 ? (
        <GlassCard className="p-7 rounded-3xl text-center space-y-3 border-dashed border-slate-300">
          <Sparkles className="w-9 h-9 text-purple-400 mx-auto" />
          <h3 className="text-sm font-black text-slate-900">
            No {isSkin ? "skincare" : "hair care"} routines created yet
          </h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Create a custom schedule or generate personalized routines with AI.
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-1">
            <Button size="sm" onClick={openCreateModal}>
              <Plus className="w-3.5 h-3.5 mr-1" /> Create Routine
            </Button>
            <Button size="sm" variant="outline" onClick={onOpenJsonImport}>
              <FileJson className="w-3.5 h-3.5 mr-1" /> Import JSON
            </Button>
            <Button size="sm" variant="outline" onClick={onOpenAiGenerator}>
              <Sparkles className="w-3.5 h-3.5 mr-1" /> Generate with AI
            </Button>
          </div>
        </GlassCard>
      ) : (
        <div className="space-y-3">
          {routines.map((routine) => {
            const TypeIcon =
              routine.routineType === "am"
                ? Sun
                : routine.routineType === "pm"
                ? Moon
                : routine.routineType === "wash_day"
                ? Droplets
                : Sparkles;
            const sortedSteps = [...(routine.steps || [])].sort(
              (a, b) => (a.order || 0) - (b.order || 0)
            );

            return (
              <GlassCard
                key={routine._id}
                className={`p-4 rounded-3xl bg-white/95 border space-y-3 transition-opacity ${
                  routine.isActive ? "border-slate-200/90" : "border-slate-200 opacity-70"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                        isSkin
                          ? "bg-purple-100 text-purple-700"
                          : "bg-teal-100 text-teal-700"
                      }`}
                    >
                      <TypeIcon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h3 className="text-sm sm:text-base font-black text-slate-900 truncate">
                          {routine.name}
                        </h3>
                        <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                          {String(routine.routineType).replace("_", " ")}
                        </span>
                        {!routine.isActive && (
                          <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                            Paused
                          </span>
                        )}
                        {routine.source === "ai" && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                            AI Assisted
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] font-bold text-slate-500 mt-0.5 flex items-center gap-2">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {routine.timeOfDay || "Anytime"}
                        </span>
                        <span>
                          • {sortedSteps.length} step{sortedSteps.length === 1 ? "" : "s"}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      title={routine.isActive ? "Pause routine" : "Reactivate routine"}
                      onClick={() => onToggleActive?.(routine._id)}
                      className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center cursor-pointer"
                    >
                      {routine.isActive ? (
                        <PauseCircle className="w-4 h-4 text-amber-600" />
                      ) : (
                        <PlayCircle className="w-4 h-4 text-emerald-600" />
                      )}
                    </button>
                    <button
                      type="button"
                      title="Edit routine"
                      onClick={() => openEditModal(routine)}
                      className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-purple-100 text-slate-700 hover:text-purple-700 flex items-center justify-center cursor-pointer"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      title="Delete routine"
                      onClick={() => {
                        if (
                          window.confirm(
                            `Delete "${routine.name}"? Past completed days remain safely saved.`
                          )
                        ) {
                          onDeleteRoutine?.(routine._id);
                        }
                      }}
                      className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-rose-100 text-slate-400 hover:text-rose-600 flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {routine.description && (
                  <p className="text-xs text-slate-600 font-medium">{routine.description}</p>
                )}

                {sortedSteps.length === 0 ? (
                  <p className="text-xs italic text-slate-400">
                    Empty routine — tap Edit to add steps.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {sortedSteps.map((step, sIdx) => (
                      <div
                        key={step.stepId}
                        draggable
                        onDragStart={() => setDragStepIdx(sIdx)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => {
                          handleDragReorderSavedRoutine(routine, dragStepIdx, sIdx);
                          setDragStepIdx(null);
                        }}
                        className="flex items-center justify-between gap-2 p-2.5 rounded-2xl bg-slate-50/90 border border-slate-200/80 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <GripVertical className="w-4 h-4 text-slate-300 shrink-0 cursor-grab hidden sm:block" />
                          <span className="w-5 h-5 rounded-lg bg-slate-200/80 text-slate-800 font-black text-[10px] flex items-center justify-center shrink-0">
                            {sIdx + 1}
                          </span>
                          <div className="min-w-0">
                            <p className="font-extrabold text-slate-900 truncate">
                              {step.name}{" "}
                              {step.isOptional && (
                                <span className="text-[10px] font-bold text-slate-400">
                                  (Optional)
                                </span>
                              )}
                            </p>
                            <p className="text-[11px] text-slate-500 truncate">
                              {[step.productName, step.category?.replace("_", " "), step.frequency]
                                .filter(Boolean)
                                .join(" • ")}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={sIdx === 0}
                            onClick={() =>
                              handleDragReorderSavedRoutine(routine, sIdx, sIdx - 1)
                            }
                            className="w-7 h-7 rounded-lg bg-white border border-slate-200 text-slate-500 disabled:opacity-30 flex items-center justify-center cursor-pointer"
                            title="Move up"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            disabled={sIdx === sortedSteps.length - 1}
                            onClick={() =>
                              handleDragReorderSavedRoutine(routine, sIdx, sIdx + 1)
                            }
                            className="w-7 h-7 rounded-lg bg-white border border-slate-200 text-slate-500 disabled:opacity-30 flex items-center justify-center cursor-pointer"
                            title="Move down"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </GlassCard>
            );
          })}
        </div>
      )}

      {/* Editor Bottom Sheet */}
      <Sheet
        open={isEditorOpen}
        onOpenChange={setIsEditorOpen}
        title={
          editingRoutine
            ? `Edit ${editingRoutine.name}`
            : `Create ${isSkin ? "Skincare" : "Hair Care"} Routine`
        }
        description="Configure schedule, frequency, product notes, and step order"
      >
        <form onSubmit={handleSaveEditor} className="space-y-4 pb-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-black uppercase text-slate-500 block mb-1">
                Routine Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={isSkin ? "e.g. Morning Routine" : "e.g. Wash Day Routine"}
                className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-900"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] font-black uppercase text-slate-500 block mb-1">
                  Type
                </label>
                <select
                  value={routineType}
                  onChange={(e) => setRoutineType(e.target.value)}
                  className="w-full h-10 px-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900"
                >
                  {routineTypes.map((rt) => (
                    <option key={rt.id} value={rt.id}>
                      {rt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] font-black uppercase text-slate-500 block mb-1">
                  Time
                </label>
                <input
                  type="time"
                  value={timeOfDay}
                  onChange={(e) => setTimeOfDay(e.target.value)}
                  className="w-full h-10 px-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="text-[11px] font-black uppercase text-slate-500 block mb-1">
              Description (Optional)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Routine focus or note"
              className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-900"
            />
          </div>

          <div className="space-y-3 pt-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider text-slate-600">
                Steps ({steps.length})
              </span>
              <button
                type="button"
                onClick={() =>
                  setSteps((s) => [...s, createNewStep(s.length, categories[0])])
                }
                className="px-3 py-1.5 rounded-xl bg-purple-50 border border-purple-200 text-purple-700 text-xs font-black flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 stroke-[3]" /> Add Step
              </button>
            </div>

            {steps.map((step, idx) => (
              <div
                key={step.stepId || idx}
                className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-purple-700">Step #{idx + 1}</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMoveStepInEditor(idx, -1)}
                      className="w-7 h-7 rounded-lg bg-white border border-slate-200 text-slate-500 disabled:opacity-30 flex items-center justify-center cursor-pointer"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === steps.length - 1}
                      onClick={() => handleMoveStepInEditor(idx, 1)}
                      className="w-7 h-7 rounded-lg bg-white border border-slate-200 text-slate-500 disabled:opacity-30 flex items-center justify-center cursor-pointer"
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSteps((s) => s.filter((_, i) => i !== idx))}
                      className="w-7 h-7 rounded-lg bg-white border border-slate-200 text-rose-500 flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    placeholder={isSkin ? "Step Name (e.g. Cleanser)" : "Step Name (e.g. Shampoo)"}
                    value={step.name}
                    onChange={(e) => {
                      const v = e.target.value;
                      setSteps((prev) =>
                        prev.map((p, i) => (i === idx ? { ...p, name: v } : p))
                      );
                    }}
                    className="h-9 px-2.5 rounded-xl bg-white border border-slate-200 text-xs font-black text-slate-900"
                  />
                  <input
                    type="text"
                    placeholder="Product Name (optional)"
                    value={step.productName || ""}
                    onChange={(e) => {
                      const v = e.target.value;
                      setSteps((prev) =>
                        prev.map((p, i) => (i === idx ? { ...p, productName: v } : p))
                      );
                    }}
                    className="h-9 px-2.5 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-800"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <select
                    value={step.category || "other"}
                    onChange={(e) => {
                      const v = e.target.value;
                      setSteps((prev) =>
                        prev.map((p, i) => (i === idx ? { ...p, category: v } : p))
                      );
                    }}
                    className="h-9 px-2 rounded-xl bg-white border border-slate-200 text-[11px] font-bold text-slate-800 capitalize"
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>
                        {c.replace(/_/g, " ")}
                      </option>
                    ))}
                  </select>

                  <select
                    value={step.frequency || "daily"}
                    onChange={(e) => {
                      const v = e.target.value;
                      setSteps((prev) =>
                        prev.map((p, i) =>
                          i === idx
                            ? {
                                ...p,
                                frequency: v,
                                weekdays:
                                  v === "weekdays"
                                    ? [1, 2, 3, 4, 5]
                                    : v === "daily"
                                    ? [0, 1, 2, 3, 4, 5, 6]
                                    : p.weekdays?.length
                                    ? p.weekdays
                                    : [2, 5],
                              }
                            : p
                        )
                      );
                    }}
                    className="h-9 px-2 rounded-xl bg-white border border-slate-200 text-[11px] font-bold text-slate-800"
                  >
                    <option value="daily">Daily</option>
                    <option value="weekdays">Weekdays</option>
                    <option value="custom">Custom Days</option>
                  </select>

                  <input
                    type="number"
                    min="1"
                    max="60"
                    placeholder="Mins"
                    value={step.estimatedMinutes || 2}
                    onChange={(e) => {
                      const v = Number(e.target.value) || 2;
                      setSteps((prev) =>
                        prev.map((p, i) =>
                          i === idx ? { ...p, estimatedMinutes: v } : p
                        )
                      );
                    }}
                    className="h-9 px-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-900 text-center"
                  />
                </div>

                {(step.frequency === "custom" || step.frequency === "weekdays") && (
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {WEEKDAY_LABELS.map((wd) => {
                      const selected = (step.weekdays || []).includes(wd.val);
                      return (
                        <button
                          key={wd.val}
                          type="button"
                          onClick={() => {
                            setSteps((prev) =>
                              prev.map((p, i) => {
                                if (i !== idx) return p;
                                const cur = p.weekdays || [];
                                const next = selected
                                  ? cur.filter((d) => d !== wd.val)
                                  : [...cur, wd.val];
                                return { ...p, weekdays: next };
                              })
                            );
                          }}
                          className={`px-2 py-1 rounded-lg text-[10px] font-black border cursor-pointer ${
                            selected
                              ? "bg-purple-600 text-white border-purple-600"
                              : "bg-white text-slate-600 border-slate-200"
                          }`}
                        >
                          {wd.label}
                        </button>
                      );
                    })}
                  </div>
                )}

                <input
                  type="text"
                  placeholder="Description or notes (optional)"
                  value={step.description || ""}
                  onChange={(e) => {
                    const v = e.target.value;
                    setSteps((prev) =>
                      prev.map((p, i) => (i === idx ? { ...p, description: v } : p))
                    );
                  }}
                  className="w-full h-9 px-2.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-800"
                />

                <div className="flex items-center justify-between pt-0.5 text-xs">
                  <span className="font-bold text-slate-600">Mark as Optional Step</span>
                  <Switch
                    checked={Boolean(step.isOptional)}
                    onCheckedChange={(val) =>
                      setSteps((prev) =>
                        prev.map((p, i) => (i === idx ? { ...p, isOptional: val } : p))
                      )
                    }
                  />
                </div>
              </div>
            ))}
          </div>

          <Button
            type="submit"
            variant="primary"
            isLoading={isMutating}
            className="w-full min-h-[46px] text-sm font-black justify-center"
          >
            <Save className="w-4 h-4 mr-1.5" />{" "}
            {editingRoutine ? "Save Routine Changes" : "Create Routine"}
          </Button>
        </form>
      </Sheet>
    </div>
  );
};

export default CareRoutinesManager;
