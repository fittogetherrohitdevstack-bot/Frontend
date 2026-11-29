import React from "react";
import { motion } from "motion/react";
import {
  Check,
  X,
  Dumbbell,
  UtensilsCrossed,
  Moon,
  Timer,
  Trophy,
  Sparkles,
  Droplets,
} from "lucide-react";
import { Button } from "../ui/Button";
import { haptics } from "../../motion/Haptics";

export const VoiceActionCard = ({ action, onConfirm, onCancel, isProcessing = false }) => {
  if (!action) return null;

  const { intent, entities = {} } = action;

  // Render content based on action intent
  const renderDetails = () => {
    switch (intent) {
      case "LOG_EXERCISE_SET":
        return (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center">
                <Dumbbell className="w-4 h-4 stroke-[2.5]" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] uppercase font-black tracking-wider text-purple-700 block">
                  Log Workout Set
                </span>
                <h4 className="text-sm font-black text-slate-900 truncate">
                  {entities.exercise || "Active Exercise"}
                </h4>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 bg-slate-50 p-2.5 rounded-2xl border border-slate-200/90 text-center">
              <div>
                <span className="text-[10px] font-bold text-slate-400 block uppercase">Weight</span>
                <span className="text-lg font-black text-purple-700 tabular-nums">
                  {entities.weight || 0} kg
                </span>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 block uppercase">Reps</span>
                <span className="text-lg font-black text-emerald-600 tabular-nums">
                  {entities.reps || 10}
                </span>
              </div>
            </div>
          </div>
        );

      case "COMPLETE_WORKOUT":
        return (
          <div className="space-y-2 text-center py-1">
            <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
              <Trophy className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <h4 className="text-sm font-black text-slate-900">Finish Workout Session?</h4>
              <p className="text-xs text-slate-500">
                All completed exercises, sets, and streak points will be finalized.
              </p>
            </div>
          </div>
        );

      case "LOG_MEAL":
        return (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <UtensilsCrossed className="w-4 h-4 stroke-[2.5]" />
              </div>
              <div>
                <span className="text-[10px] uppercase font-black tracking-wider text-emerald-700 block">
                  Log Meal ({entities.mealSlot || "Snack"})
                </span>
                <h4 className="text-xs font-black text-slate-900">
                  {entities.foodDescription || "Estimated Nutrition"}
                </h4>
              </div>
            </div>
          </div>
        );

      case "LOG_SLEEP":
        return (
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
                <Moon className="w-4 h-4 stroke-[2.5]" />
              </div>
              <div>
                <span className="text-[10px] uppercase font-black tracking-wider text-indigo-700 block">
                  Log Sleep Record
                </span>
                <h4 className="text-sm font-black text-slate-900">
                  {entities.durationHours || 7.5} Hours Sleep
                </h4>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 bg-indigo-50/60 p-2.5 rounded-2xl border border-indigo-100 text-center">
              <div>
                <span className="text-[10px] font-bold text-slate-400 block uppercase">Quality</span>
                <span className="text-sm font-black text-indigo-700">
                  {"★".repeat(Math.min(5, Math.max(1, entities.quality || 4)))} ({entities.quality || 4}/5)
                </span>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-400 block uppercase">Feeling</span>
                <span className="text-sm font-black text-slate-800 capitalize">
                  {entities.morningFeeling || entities.feeling || "Refreshed"}
                </span>
              </div>
            </div>
          </div>
        );

      case "LOG_WATER": {
        const amt = Number(entities.amountMl) || 250;
        const disp = amt >= 1000 ? `${(amt / 1000).toFixed(amt % 1000 === 0 ? 0 : 1)}L` : `${amt}ml`;
        return (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-cyan-100 text-cyan-700 flex items-center justify-center">
                <Droplets className="w-4 h-4 stroke-[2.5]" />
              </div>
              <div>
                <span className="text-[10px] uppercase font-black tracking-wider text-cyan-700 block">
                  Log Hydration Intake
                </span>
                <h4 className="text-sm font-black text-slate-900">
                  {disp} ({amt} ml) Water
                </h4>
              </div>
            </div>
          </div>
        );
      }

      case "START_REST_TIMER":
        return (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-cyan-100 text-cyan-700 flex items-center justify-center">
                <Timer className="w-4 h-4 stroke-[2.5]" />
              </div>
              <div>
                <span className="text-[10px] uppercase font-black tracking-wider text-cyan-700 block">
                  Rest Timer
                </span>
                <h4 className="text-sm font-black text-slate-900">
                  {entities.seconds || 60} Seconds
                </h4>
              </div>
            </div>
          </div>
        );

      default:
        return (
          <div className="text-xs text-slate-600 font-medium">
            Intent: {intent}
          </div>
        );
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 14, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 14, scale: 0.95 }}
      className="p-3.5 sm:p-4 rounded-3xl bg-white border border-slate-200/90 shadow-lg shadow-slate-900/5 space-y-3.5"
    >
      {renderDetails()}

      <div className="flex items-center gap-2 pt-1 border-t border-slate-100">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={isProcessing}
          onClick={() => {
            haptics.tick();
            onCancel?.();
          }}
          className="flex-1 text-xs font-bold min-h-[40px] cursor-pointer"
        >
          <X className="w-3.5 h-3.5 mr-1 text-slate-500" />
          Cancel
        </Button>

        <Button
          type="button"
          variant="primary"
          size="sm"
          isLoading={isProcessing}
          onClick={() => {
            haptics.selection();
            onConfirm?.(action);
          }}
          className="flex-1 text-xs font-black min-h-[40px] shadow-sm cursor-pointer"
        >
          <Check className="w-3.5 h-3.5 mr-1" />
          Confirm &amp; Save
        </Button>
      </div>
    </motion.div>
  );
};
