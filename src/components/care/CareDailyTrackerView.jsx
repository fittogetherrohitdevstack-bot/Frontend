import React, { useState, useEffect } from "react";
import { GlassCard } from "../ui/GlassCard";
import { Button } from "../ui/Button";
import { Skeleton } from "../ui/Skeleton";
import { CareDateStrip } from "./CareDateStrip";
import { CareCompletionRing } from "./CareCompletionRing";
import { InteractiveCareRoutineCard } from "./InteractiveCareRoutineCard";
import { Sparkles, Plus, Save, History, FileJson } from "lucide-react";

const SKIN_TYPE_ORDER = ["am", "pm", "weekly", "custom"];
const HAIR_TYPE_ORDER = ["am", "wash_day", "pm", "weekly", "custom"];

export const CareDailyTrackerView = ({
  domain = "skin",
  selectedDate,
  todayStr,
  onSelectDate,
  dayData,
  isLoading,
  streakDays = 0,
  monthStatusMap = {},
  pendingKeys = {},
  isMutatingRoutine = false,
  onToggleStep,
  onSkipStep,
  onToggleRoutineGroup,
  onSaveNotes,
  isSavingNotes = false,
  onOpenAiBuilder,
  onOpenCreateRoutine,
  onOpenJsonImport,
  onOpenAssistant,
  onOpenHistory,
}) => {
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
    washTotal: 0,
    washCompleted: 0,
    washPercent: 0,
    overallPercent: 0,
  };

  useEffect(() => {
    setNotesDraft(log?.notes || "");
  }, [log?.notes, dayData?.date]);

  const isSkin = domain === "skin";
  const isToday = selectedDate === todayStr;
  const isFuture = selectedDate > todayStr;
  const isPast = selectedDate < todayStr;
  const steps = log?.steps || [];

  const orderList = isSkin ? SKIN_TYPE_ORDER : HAIR_TYPE_ORDER;
  const groupedSections = orderList
    .map((type) => ({
      type,
      items: steps.filter((s) => (s.routineType || "custom") === type),
    }))
    .filter((sec) => sec.items.length > 0);

  return (
    <div className="space-y-4">
      {/* Diet-Tracker Style Mobile-First Date Navigator & 7-Day Strip */}
      <CareDateStrip
        domain={domain}
        selectedDate={selectedDate}
        todayStr={todayStr}
        onSelectDate={onSelectDate}
        monthStatusMap={monthStatusMap}
      />

      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-44 w-full rounded-3xl" />
          <Skeleton className="h-52 w-full rounded-3xl" />
        </div>
      ) : (
        <>
          {/* Hero SVG Ring Card */}
          <CareCompletionRing
            domain={domain}
            summary={summary}
            streakDays={streakDays}
            isToday={isToday}
            onOpenAiBuilder={onOpenAiBuilder}
            onOpenAssistant={onOpenAssistant}
            onOpenHistory={onOpenHistory}
          />

          {/* Historical / Future Banner Notice */}
          {isPast && (
            <div className="px-3.5 py-2.5 rounded-2xl bg-slate-100/90 border border-slate-200 text-xs font-semibold text-slate-700 flex items-center gap-2">
              <History className="w-4 h-4 text-slate-500 shrink-0" />
              <span>
                Viewing preserved historical snapshot for <strong>{selectedDate}</strong>.
              </span>
            </div>
          )}

          {/* Routine Checklist Cards */}
          {steps.length === 0 ? (
            <GlassCard className="p-6 sm:p-8 rounded-3xl bg-white/95 border-dashed border-slate-300 text-center space-y-4">
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center mx-auto ${
                  isSkin
                    ? "bg-purple-100 text-purple-700"
                    : "bg-teal-100 text-teal-700"
                }`}
              >
                <Sparkles className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-black text-slate-900">
                  {isPast
                    ? `No ${isSkin ? "skincare" : "hair care"} routine logged on ${selectedDate}`
                    : isSkin
                    ? "Start Your Daily Skin Care Routine"
                    : "Start Your Daily Hair Care Routine"}
                </h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  {isPast
                    ? "Historical dates preserve only routines scheduled or logged on that date."
                    : isSkin
                    ? "Generate a personalized AM & PM skincare routine with AI or build your own checklist."
                    : "Generate a personalized daily scalp, night, and wash-day routine with AI or build manually."}
                </p>
              </div>
              {!isPast && (
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 pt-1">
                  <Button
                    size="md"
                    variant="primary"
                    onClick={onOpenAiBuilder}
                    className="justify-center text-xs font-black min-h-[44px]"
                  >
                    <Sparkles className="w-4 h-4 mr-1.5" /> Generate with AI
                  </Button>
                  <Button
                    size="md"
                    variant="outline"
                    onClick={onOpenCreateRoutine}
                    className="justify-center text-xs font-black min-h-[44px]"
                  >
                    <Plus className="w-4 h-4 mr-1.5" /> Build Manually
                  </Button>
                  <Button
                    size="md"
                    variant="outline"
                    onClick={onOpenJsonImport}
                    className="justify-center text-xs font-black min-h-[44px]"
                  >
                    <FileJson className="w-4 h-4 mr-1.5" /> Import JSON
                  </Button>
                </div>
              )}
            </GlassCard>
          ) : (
            <div className="space-y-3.5">
              {groupedSections.map((sec, idx) => (
                <InteractiveCareRoutineCard
                  key={sec.type}
                  domain={domain}
                  routineType={sec.type}
                  steps={sec.items}
                  routineIndex={idx}
                  isFuture={isFuture}
                  pendingKeys={pendingKeys}
                  isMutatingRoutine={isMutatingRoutine}
                  onToggleStep={onToggleStep}
                  onSkipStep={onSkipStep}
                  onToggleRoutineGroup={onToggleRoutineGroup}
                />
              ))}
            </div>
          )}

          {/* Daily Notes */}
          {!isFuture && (
            <GlassCard className="p-3.5 sm:p-4 rounded-3xl bg-white/95 border-slate-200/90 space-y-2">
              <label className="text-xs font-black text-slate-800 block">
                {isSkin ? "Daily Skin Notes" : "Daily Hair & Scalp Notes"} (optional)
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  placeholder={
                    isSkin
                      ? "e.g. Skin felt calmer today, remembered sunscreen..."
                      : "e.g. Hair felt soft after wash, low breakage today..."
                  }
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
          )}
        </>
      )}
    </div>
  );
};

export default CareDailyTrackerView;
