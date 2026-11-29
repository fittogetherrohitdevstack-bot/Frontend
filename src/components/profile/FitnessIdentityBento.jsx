import React from "react";
import { motion } from "motion/react";
import {
  Scale,
  Ruler,
  Activity,
  Dumbbell,
  UtensilsCrossed,
  Droplets,
  Moon,
  Flame,
  ArrowRight,
  TrendingDown,
  TrendingUp,
  Target,
  Sparkles,
} from "lucide-react";
import { GlassCard } from "../ui/GlassCard";
import { haptics } from "../../motion/Haptics";

const DIET_LABELS = {
  non_vegetarian: "Non-Vegetarian",
  vegetarian: "Vegetarian",
  vegan: "100% Plant-Based (Vegan)",
  eggetarian: "Eggetarian",
  other: "Custom Diet",
};

const ACTIVITY_LABELS = {
  sedentary: "Sedentary (Desk routine)",
  light: "Lightly Active (1-2 days/wk)",
  moderate: "Moderate (3-4 days/wk)",
  active: "Very Active (5-6 days/wk)",
  very_active: "Athlete (Daily intense)",
};

const GENDER_LABELS = {
  male: "Male",
  female: "Female",
  prefer_not_to_say: "Private",
};

const formatHeightFeet = (cm) => {
  if (!cm) return "";
  const totalInches = cm / 2.54;
  const feet = Math.floor(totalInches / 12);
  const inches = Math.round(totalInches % 12);
  return `${feet}'${inches}"`;
};

export const FitnessIdentityBento = ({
  profile,
  hideWeight = false,
  onOpenEditDrawer,
}) => {
  const currentWeight = profile?.currentWeight;
  const targetWeight = profile?.targetWeight;
  const heightCm = profile?.height;
  const targets = profile?.targets || {};

  const weightDelta =
    currentWeight && targetWeight ? (targetWeight - currentWeight).toFixed(1) : null;

  const dietName = DIET_LABELS[profile?.dietPreference] || "Balanced Nutrition";
  const activityName = ACTIVITY_LABELS[profile?.activityLevel] || "Moderate Activity";
  const workoutLocation = profile?.workoutPreferences?.location
    ? profile.workoutPreferences.location.toUpperCase()
    : "GYM & HOME";

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
            Athlete Bio & Physical Vitals
          </span>
          <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
            Fitness Identity & Daily Targets
          </h2>
        </div>
        <button
          type="button"
          onClick={() => {
            haptics.tick();
            onOpenEditDrawer();
          }}
          className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 cursor-pointer"
        >
          <span>Update Vitals</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 sm:gap-4">
        {/* Card 1: Weight & Goal Progress */}
        <div className="p-4 sm:p-5 rounded-3xl bg-white border border-slate-200/90 shadow-2xs space-y-3 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-lime-100 text-lime-700 flex items-center justify-center">
                <Scale className="w-4 h-4 stroke-[2.5]" />
              </div>
              <div>
                <h4 className="text-xs font-black text-slate-900">Body Weight</h4>
                <span className="text-[10px] text-slate-400 font-medium">Physical metric</span>
              </div>
            </div>
            {weightDelta !== null && !hideWeight && (
              <span className={`text-[10px] font-black px-2 py-0.5 rounded-full flex items-center gap-1 ${
                Number(weightDelta) <= 0
                  ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                  : "bg-purple-100 text-purple-800 border border-purple-200"
              }`}>
                {Number(weightDelta) > 0 ? `+${weightDelta} kg` : `${weightDelta} kg`}
              </span>
            )}
          </div>

          <div className="flex items-baseline justify-between pt-1">
            <div>
              <span className="text-2xl font-black text-slate-900 tabular-nums">
                {hideWeight ? "•••" : currentWeight ? `${currentWeight} kg` : "--"}
              </span>
              <p className="text-[11px] text-slate-400 font-medium">Current recorded</p>
            </div>
            <div className="text-right">
              <span className="text-sm font-bold text-slate-700 tabular-nums">
                {hideWeight ? "•••" : targetWeight ? `${targetWeight} kg` : "--"}
              </span>
              <p className="text-[11px] text-slate-400 font-medium">Goal target</p>
            </div>
          </div>
        </div>

        {/* Card 2: Height & Physique Stature */}
        <div className="p-4 sm:p-5 rounded-3xl bg-white border border-slate-200/90 shadow-2xs space-y-3 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-violet-100 text-violet-700 flex items-center justify-center">
                <Ruler className="w-4 h-4 stroke-[2.5]" />
              </div>
              <div>
                <h4 className="text-xs font-black text-slate-900">Stature & Profile</h4>
                <span className="text-[10px] text-slate-400 font-medium">Anthropometry</span>
              </div>
            </div>
            {profile?.gender && (
              <span className="text-[10px] font-black uppercase tracking-wider text-violet-800 bg-violet-100 px-2 py-0.5 rounded-full border border-violet-200">
                {GENDER_LABELS[profile.gender] || profile.gender.replaceAll("_", " ")}
              </span>
            )}
          </div>

          <div className="flex items-baseline justify-between pt-1">
            <div>
              <span className="text-2xl font-black text-slate-900 tabular-nums">
                {heightCm ? `${heightCm} cm` : "--"}
              </span>
              <p className="text-[11px] text-slate-400 font-medium">
                {heightCm ? formatHeightFeet(heightCm) : "Height in cm"}
              </p>
            </div>
            <div className="text-right">
              <span className="text-sm font-bold text-slate-700 tabular-nums">
                {profile?.age ? `${profile.age} yrs` : "--"}
              </span>
              <p className="text-[11px] text-slate-400 font-medium">Age</p>
            </div>
          </div>
        </div>

        {/* Card 3: Training & Routine Setup */}
        <div className="p-4 sm:p-5 rounded-3xl bg-white border border-slate-200/90 shadow-2xs space-y-3 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
                <Dumbbell className="w-4 h-4 stroke-[2.5]" />
              </div>
              <div>
                <h4 className="text-xs font-black text-slate-900">Routine Style</h4>
                <span className="text-[10px] text-slate-400 font-medium">Training focus</span>
              </div>
            </div>
            <span className="text-[10px] font-black uppercase tracking-wider text-indigo-800 bg-indigo-100 px-2 py-0.5 rounded-full border border-indigo-200">
              {workoutLocation}
            </span>
          </div>

          <div className="pt-1">
            <span className="text-xs font-bold text-slate-800 block truncate">
              {activityName}
            </span>
            <p className="text-[11px] text-slate-400 font-medium mt-0.5 truncate">
              Diet: {dietName}
            </p>
          </div>
        </div>
      </div>

      {/* Target Macros & Daily Fueling Banner (4 Pill Badges) */}
      <div className="p-4 rounded-3xl bg-slate-900 text-white shadow-md relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-lime-400/10 blur-[60px] pointer-events-none rounded-full" />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 relative z-10">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-lime-400" />
              <h4 className="text-xs font-black uppercase tracking-wider text-lime-400">
                Daily Nutritional & Recovery Targets
              </h4>
            </div>
            <p className="text-xs text-slate-300 mt-0.5">
              Target baseline calibrated to your fitness goal
            </p>
          </div>

          <div className="grid grid-cols-4 gap-2 text-center shrink-0">
            {/* Calories */}
            <div className="p-2 sm:px-3 rounded-2xl bg-white/10 border border-white/15">
              <span className="text-[9px] sm:text-[10px] font-bold text-lime-300 block">Calories</span>
              <span className="text-xs sm:text-sm font-black text-white tabular-nums">
                {targets.calories || 2200}
              </span>
            </div>

            {/* Protein */}
            <div className="p-2 sm:px-3 rounded-2xl bg-white/10 border border-white/15">
              <span className="text-[9px] sm:text-[10px] font-bold text-purple-300 block">Protein</span>
              <span className="text-xs sm:text-sm font-black text-white tabular-nums">
                {targets.protein || 140}g
              </span>
            </div>

            {/* Water */}
            <div className="p-2 sm:px-3 rounded-2xl bg-white/10 border border-white/15">
              <span className="text-[9px] sm:text-[10px] font-bold text-cyan-300 block">Water</span>
              <span className="text-xs sm:text-sm font-black text-white tabular-nums">
                {((targets.waterMl || 3000) / 1000).toFixed(1)}L
              </span>
            </div>

            {/* Sleep */}
            <div className="p-2 sm:px-3 rounded-2xl bg-white/10 border border-white/15">
              <span className="text-[9px] sm:text-[10px] font-bold text-indigo-300 block">Sleep</span>
              <span className="text-xs sm:text-sm font-black text-white tabular-nums">
                {targets.sleepHours || 8}h
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
