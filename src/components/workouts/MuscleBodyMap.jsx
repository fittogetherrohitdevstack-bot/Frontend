import React, { useState, useMemo } from "react";
import { GlassCard } from "../ui/GlassCard";
import {
  RotateCw,
  Sparkles,
  Dumbbell,
  Calendar,
  Layers,
  ChevronRight,
  TrendingUp,
  Info,
  CheckCircle2,
  Flame,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { haptics } from "../../motion/Haptics";

const CANONICAL_MUSCLES = [
  { id: "Chest", label: "Chest", view: "front", region: "Upper Body" },
  { id: "Shoulders", label: "Shoulders", view: "both", region: "Upper Body" },
  { id: "Biceps", label: "Biceps", view: "front", region: "Arms" },
  { id: "Triceps", label: "Triceps", view: "back", region: "Arms" },
  { id: "Forearms", label: "Forearms", view: "front", region: "Arms" },
  { id: "Abs", label: "Abs", view: "front", region: "Core" },
  { id: "Obliques", label: "Obliques", view: "front", region: "Core" },
  { id: "Upper Back", label: "Upper Back", view: "back", region: "Back" },
  { id: "Lats", label: "Lats", view: "back", region: "Back" },
  { id: "Lower Back", label: "Lower Back", view: "back", region: "Back" },
  { id: "Glutes", label: "Glutes", view: "back", region: "Lower Body" },
  { id: "Quadriceps", label: "Quadriceps", view: "front", region: "Lower Body" },
  { id: "Hamstrings", label: "Hamstrings", view: "back", region: "Lower Body" },
  { id: "Calves", label: "Calves", view: "both", region: "Lower Body" },
];

const TIME_RANGES = [
  { id: "7d", label: "Past 7 Days" },
  { id: "30d", label: "Past 30 Days" },
  { id: "90d", label: "Past 3 Months" },
  { id: "all", label: "All Time" },
];

/**
 * Interactive SVG Muscle Body Map
 * Fully covers 14 anatomically accurate muscle groups with Front & Back views,
 * dynamic training intensity heat coloration, and detailed exercise inspection.
 */
export const MuscleBodyMap = ({
  muscleMapData = [],
  activeTimeRange = "7d",
  onTimeRangeChange,
  onSelectExercise,
}) => {
  const [view, setView] = useState("front"); // 'front' | 'back'
  const [selectedMuscle, setSelectedMuscle] = useState("Chest");

  // Index map data by muscle name
  const dataLookup = useMemo(() => {
    const map = {};
    muscleMapData.forEach((item) => {
      map[item.muscle] = item;
    });
    return map;
  }, [muscleMapData]);

  // Color calculation based on intensity level
  const getMuscleColor = (muscleName) => {
    const data = dataLookup[muscleName];
    if (!data || data.setsCount === 0) {
      return "#E2E8F0"; // Slate-200 (Neutral / Untrained)
    }
    if (data.intensityLevel === 1) {
      return "#C084FC"; // Purple-400 (Light: 1-4 sets)
    }
    if (data.intensityLevel === 2) {
      return "#A855F7"; // Purple-500 (Moderate: 5-9 sets)
    }
    return "#84CC16"; // Lime-500 (Intense / High volume: 10+ sets)
  };

  const getSelectionStroke = (muscleName) => {
    if (selectedMuscle === muscleName) {
      return "#7C3AED"; // Bright violet selection border
    }
    return "#CBD5E1";
  };

  const getSelectionStrokeWidth = (muscleName) => {
    return selectedMuscle === muscleName ? "2.5" : "1.2";
  };

  const handleMuscleClick = (muscleName, targetView) => {
    haptics.tick();
    setSelectedMuscle(muscleName);
    if (targetView && targetView !== "both" && targetView !== view) {
      setView(targetView);
    }
  };

  const activeDetail = dataLookup[selectedMuscle] || {
    muscle: selectedMuscle,
    setsCount: 0,
    volumeKg: 0,
    workoutCount: 0,
    lastTrainedDate: null,
    recentExercises: [],
    historyTrend: [],
  };

  return (
    <div className="space-y-4">
      {/* View Switcher and Time Range Header */}
      <GlassCard className="p-3.5 sm:p-5 bg-white/95 border-slate-200 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-black text-slate-900 tracking-tight flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-purple-600" /> Interactive Muscle Anatomy Map
            </h3>
            <p className="text-xs text-slate-500">
              Select any muscle group to inspect training volume, exercise breakdown, and recovery
            </p>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            {/* Front / Back View Switcher */}
            <div className="inline-flex rounded-2xl bg-slate-100 p-1 border border-slate-200/80 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => {
                  haptics.tick();
                  setView("front");
                }}
                className={`flex-1 sm:flex-initial min-h-[38px] px-4 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                  view === "front"
                    ? "bg-white text-purple-700 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Front View
              </button>
              <button
                type="button"
                onClick={() => {
                  haptics.tick();
                  setView("back");
                }}
                className={`flex-1 sm:flex-initial min-h-[38px] px-4 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                  view === "back"
                    ? "bg-white text-purple-700 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Back View
              </button>
            </div>
          </div>
        </div>

        {/* Quick Muscle Pills Carousel for Mobile / One-Hand Reach */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-3.5 px-3.5 sm:mx-0 sm:px-0 scrollbar-none">
          {CANONICAL_MUSCLES.map((m) => {
            const isSelected = selectedMuscle === m.id;
            const data = dataLookup[m.id];
            const hasData = (data?.setsCount || 0) > 0;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => handleMuscleClick(m.id, m.view)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer shrink-0 flex items-center gap-1.5 ${
                  isSelected
                    ? "bg-purple-600 text-white shadow-xs"
                    : hasData
                    ? "bg-purple-50 text-purple-800 border border-purple-200/80"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: getMuscleColor(m.id) }}
                />
                <span>{m.label}</span>
                {data?.setsCount > 0 && (
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                      isSelected ? "bg-white/20 text-white" : "bg-purple-200 text-purple-900"
                    }`}
                  >
                    {data.setsCount}s
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </GlassCard>

      {/* Main Map & Detail Split Panel */}
      <GlassCard className="p-4 sm:p-6 bg-white/95 border-slate-200 shadow-sm relative overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* SVG Canvas Area */}
          <div className="lg:col-span-6 flex flex-col items-center justify-center py-2 relative">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-400 mb-2">
              Anatomy Map ({view === "front" ? "Anterior" : "Posterior"})
            </span>

            <AnimatePresence mode="wait">
              {view === "front" ? (
                <motion.svg
                  key="front-view"
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  transition={{ duration: 0.18 }}
                  viewBox="0 0 240 380"
                  className="w-60 h-96 sm:w-68 sm:h-104 drop-shadow-sm select-none"
                >
                  {/* Head & Neck */}
                  <circle cx="120" cy="35" r="21" fill="#E2E8F0" />
                  <rect x="113" y="54" width="14" height="14" rx="2" fill="#E2E8F0" />

                  {/* Shoulders (Deltoids - Front) */}
                  <g
                    className="cursor-pointer transition-all hover:brightness-95"
                    onClick={() => handleMuscleClick("Shoulders")}
                  >
                    <path
                      d="M 80 68 C 85 60, 105 64, 105 78 C 98 85, 82 85, 80 68 Z"
                      fill={getMuscleColor("Shoulders")}
                      stroke={getSelectionStroke("Shoulders")}
                      strokeWidth={getSelectionStrokeWidth("Shoulders")}
                    />
                    <path
                      d="M 160 68 C 155 60, 135 64, 135 78 C 142 85, 158 85, 160 68 Z"
                      fill={getMuscleColor("Shoulders")}
                      stroke={getSelectionStroke("Shoulders")}
                      strokeWidth={getSelectionStrokeWidth("Shoulders")}
                    />
                  </g>

                  {/* Chest (Pectorals) */}
                  <g
                    className="cursor-pointer transition-all hover:brightness-95"
                    onClick={() => handleMuscleClick("Chest")}
                  >
                    <path
                      d="M 88 76 C 105 72, 118 76, 118 106 C 105 108, 88 100, 88 76 Z"
                      fill={getMuscleColor("Chest")}
                      stroke={getSelectionStroke("Chest")}
                      strokeWidth={getSelectionStrokeWidth("Chest")}
                    />
                    <path
                      d="M 152 76 C 135 72, 122 76, 122 106 C 135 108, 152 100, 152 76 Z"
                      fill={getMuscleColor("Chest")}
                      stroke={getSelectionStroke("Chest")}
                      strokeWidth={getSelectionStrokeWidth("Chest")}
                    />
                  </g>

                  {/* Biceps (Front Arms) */}
                  <g
                    className="cursor-pointer transition-all hover:brightness-95"
                    onClick={() => handleMuscleClick("Biceps")}
                  >
                    <path
                      d="M 76 84 C 70 94, 68 114, 75 123 C 82 116, 83 94, 76 84 Z"
                      fill={getMuscleColor("Biceps")}
                      stroke={getSelectionStroke("Biceps")}
                      strokeWidth={getSelectionStrokeWidth("Biceps")}
                    />
                    <path
                      d="M 164 84 C 170 94, 172 114, 165 123 C 158 116, 157 94, 164 84 Z"
                      fill={getMuscleColor("Biceps")}
                      stroke={getSelectionStroke("Biceps")}
                      strokeWidth={getSelectionStrokeWidth("Biceps")}
                    />
                  </g>

                  {/* Forearms (Front) */}
                  <g
                    className="cursor-pointer transition-all hover:brightness-95"
                    onClick={() => handleMuscleClick("Forearms")}
                  >
                    <path
                      d="M 72 126 C 64 140, 60 163, 68 176 C 74 170, 78 143, 76 126 Z"
                      fill={getMuscleColor("Forearms")}
                      stroke={getSelectionStroke("Forearms")}
                      strokeWidth={getSelectionStrokeWidth("Forearms")}
                    />
                    <path
                      d="M 168 126 C 176 140, 180 163, 172 176 C 166 170, 162 143, 164 126 Z"
                      fill={getMuscleColor("Forearms")}
                      stroke={getSelectionStroke("Forearms")}
                      strokeWidth={getSelectionStrokeWidth("Forearms")}
                    />
                  </g>

                  {/* Hands */}
                  <circle cx="66" cy="186" r="6" fill="#CBD5E1" />
                  <circle cx="174" cy="186" r="6" fill="#CBD5E1" />

                  {/* Obliques (Sides of Core) */}
                  <g
                    className="cursor-pointer transition-all hover:brightness-95"
                    onClick={() => handleMuscleClick("Obliques")}
                  >
                    <path
                      d="M 94 110 C 90 125, 92 145, 96 156 C 102 154, 102 120, 94 110 Z"
                      fill={getMuscleColor("Obliques")}
                      stroke={getSelectionStroke("Obliques")}
                      strokeWidth={getSelectionStrokeWidth("Obliques")}
                    />
                    <path
                      d="M 146 110 C 150 125, 148 145, 144 156 C 138 154, 138 120, 146 110 Z"
                      fill={getMuscleColor("Obliques")}
                      stroke={getSelectionStroke("Obliques")}
                      strokeWidth={getSelectionStrokeWidth("Obliques")}
                    />
                  </g>

                  {/* Abdominals (Core) */}
                  <g
                    className="cursor-pointer transition-all hover:brightness-95"
                    onClick={() => handleMuscleClick("Abs")}
                  >
                    <rect
                      x="105"
                      y="110"
                      width="14"
                      height="12"
                      rx="3"
                      fill={getMuscleColor("Abs")}
                      stroke={getSelectionStroke("Abs")}
                      strokeWidth={getSelectionStrokeWidth("Abs")}
                    />
                    <rect
                      x="121"
                      y="110"
                      width="14"
                      height="12"
                      rx="3"
                      fill={getMuscleColor("Abs")}
                      stroke={getSelectionStroke("Abs")}
                      strokeWidth={getSelectionStrokeWidth("Abs")}
                    />
                    <rect
                      x="105"
                      y="124"
                      width="14"
                      height="12"
                      rx="3"
                      fill={getMuscleColor("Abs")}
                      stroke={getSelectionStroke("Abs")}
                      strokeWidth={getSelectionStrokeWidth("Abs")}
                    />
                    <rect
                      x="121"
                      y="124"
                      width="14"
                      height="12"
                      rx="3"
                      fill={getMuscleColor("Abs")}
                      stroke={getSelectionStroke("Abs")}
                      strokeWidth={getSelectionStrokeWidth("Abs")}
                    />
                    <rect
                      x="106"
                      y="138"
                      width="13"
                      height="14"
                      rx="3"
                      fill={getMuscleColor("Abs")}
                      stroke={getSelectionStroke("Abs")}
                      strokeWidth={getSelectionStrokeWidth("Abs")}
                    />
                    <rect
                      x="121"
                      y="138"
                      width="13"
                      height="14"
                      rx="3"
                      fill={getMuscleColor("Abs")}
                      stroke={getSelectionStroke("Abs")}
                      strokeWidth={getSelectionStrokeWidth("Abs")}
                    />
                  </g>

                  {/* Hips / Pelvis */}
                  <path d="M 98 156 C 110 162, 130 162, 142 156 L 140 182 L 100 182 Z" fill="#E2E8F0" />

                  {/* Quadriceps (Front Thighs) */}
                  <g
                    className="cursor-pointer transition-all hover:brightness-95"
                    onClick={() => handleMuscleClick("Quadriceps")}
                  >
                    <path
                      d="M 98 184 C 92 205, 90 238, 102 260 C 114 252, 114 212, 106 184 Z"
                      fill={getMuscleColor("Quadriceps")}
                      stroke={getSelectionStroke("Quadriceps")}
                      strokeWidth={getSelectionStrokeWidth("Quadriceps")}
                    />
                    <path
                      d="M 142 184 C 148 205, 150 238, 138 260 C 126 252, 126 212, 134 184 Z"
                      fill={getMuscleColor("Quadriceps")}
                      stroke={getSelectionStroke("Quadriceps")}
                      strokeWidth={getSelectionStrokeWidth("Quadriceps")}
                    />
                  </g>

                  {/* Knees */}
                  <circle cx="106" cy="265" r="5" fill="#CBD5E1" />
                  <circle cx="134" cy="265" r="5" fill="#CBD5E1" />

                  {/* Calves (Front Lower Leg / Tibialis) */}
                  <g
                    className="cursor-pointer transition-all hover:brightness-95"
                    onClick={() => handleMuscleClick("Calves")}
                  >
                    <path
                      d="M 104 272 C 110 286, 110 322, 103 342 C 96 332, 98 286, 104 272 Z"
                      fill={getMuscleColor("Calves")}
                      stroke={getSelectionStroke("Calves")}
                      strokeWidth={getSelectionStrokeWidth("Calves")}
                    />
                    <path
                      d="M 136 272 C 130 286, 130 322, 137 342 C 144 332, 142 286, 136 272 Z"
                      fill={getMuscleColor("Calves")}
                      stroke={getSelectionStroke("Calves")}
                      strokeWidth={getSelectionStrokeWidth("Calves")}
                    />
                  </g>

                  {/* Feet */}
                  <ellipse cx="98" cy="353" rx="10" ry="5" fill="#CBD5E1" />
                  <ellipse cx="142" cy="353" rx="10" ry="5" fill="#CBD5E1" />
                </motion.svg>
              ) : (
                /* BACK ANATOMICAL VIEW */
                <motion.svg
                  key="back-view"
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  transition={{ duration: 0.18 }}
                  viewBox="0 0 240 380"
                  className="w-60 h-96 sm:w-68 sm:h-104 drop-shadow-sm select-none"
                >
                  {/* Head & Neck */}
                  <circle cx="120" cy="35" r="21" fill="#E2E8F0" />
                  <rect x="113" y="54" width="14" height="12" rx="2" fill="#E2E8F0" />

                  {/* Shoulders (Posterior Deltoids) */}
                  <g
                    className="cursor-pointer transition-all hover:brightness-95"
                    onClick={() => handleMuscleClick("Shoulders")}
                  >
                    <path
                      d="M 80 68 C 85 60, 105 64, 105 78 C 98 85, 82 85, 80 68 Z"
                      fill={getMuscleColor("Shoulders")}
                      stroke={getSelectionStroke("Shoulders")}
                      strokeWidth={getSelectionStrokeWidth("Shoulders")}
                    />
                    <path
                      d="M 160 68 C 155 60, 135 64, 135 78 C 142 85, 158 85, 160 68 Z"
                      fill={getMuscleColor("Shoulders")}
                      stroke={getSelectionStroke("Shoulders")}
                      strokeWidth={getSelectionStrokeWidth("Shoulders")}
                    />
                  </g>

                  {/* Upper Back (Traps & Rhomboids) */}
                  <g
                    className="cursor-pointer transition-all hover:brightness-95"
                    onClick={() => handleMuscleClick("Upper Back")}
                  >
                    <path
                      d="M 105 66 C 120 70, 135 66, 135 66 L 140 100 C 128 108, 112 108, 100 100 Z"
                      fill={getMuscleColor("Upper Back")}
                      stroke={getSelectionStroke("Upper Back")}
                      strokeWidth={getSelectionStrokeWidth("Upper Back")}
                    />
                  </g>

                  {/* Lats (Latissimus Dorsi) */}
                  <g
                    className="cursor-pointer transition-all hover:brightness-95"
                    onClick={() => handleMuscleClick("Lats")}
                  >
                    <path
                      d="M 94 96 C 88 116, 90 134, 102 144 C 104 126, 102 106, 94 96 Z"
                      fill={getMuscleColor("Lats")}
                      stroke={getSelectionStroke("Lats")}
                      strokeWidth={getSelectionStrokeWidth("Lats")}
                    />
                    <path
                      d="M 146 96 C 152 116, 150 134, 138 144 C 136 126, 138 106, 146 96 Z"
                      fill={getMuscleColor("Lats")}
                      stroke={getSelectionStroke("Lats")}
                      strokeWidth={getSelectionStrokeWidth("Lats")}
                    />
                  </g>

                  {/* Lower Back (Erector Spinae) */}
                  <g
                    className="cursor-pointer transition-all hover:brightness-95"
                    onClick={() => handleMuscleClick("Lower Back")}
                  >
                    <rect
                      x="110"
                      y="110"
                      width="20"
                      height="38"
                      rx="3"
                      fill={getMuscleColor("Lower Back")}
                      stroke={getSelectionStroke("Lower Back")}
                      strokeWidth={getSelectionStrokeWidth("Lower Back")}
                    />
                  </g>

                  {/* Triceps (Back Arms) */}
                  <g
                    className="cursor-pointer transition-all hover:brightness-95"
                    onClick={() => handleMuscleClick("Triceps")}
                  >
                    <path
                      d="M 74 84 C 68 96, 68 116, 75 125 C 82 118, 81 96, 74 84 Z"
                      fill={getMuscleColor("Triceps")}
                      stroke={getSelectionStroke("Triceps")}
                      strokeWidth={getSelectionStrokeWidth("Triceps")}
                    />
                    <path
                      d="M 166 84 C 172 96, 172 116, 165 125 C 158 118, 159 96, 166 84 Z"
                      fill={getMuscleColor("Triceps")}
                      stroke={getSelectionStroke("Triceps")}
                      strokeWidth={getSelectionStrokeWidth("Triceps")}
                    />
                  </g>

                  {/* Forearms (Back) */}
                  <g
                    className="cursor-pointer transition-all hover:brightness-95"
                    onClick={() => handleMuscleClick("Forearms")}
                  >
                    <path
                      d="M 72 128 C 64 142, 60 165, 68 178 C 74 172, 78 145, 76 128 Z"
                      fill={getMuscleColor("Forearms")}
                      stroke={getSelectionStroke("Forearms")}
                      strokeWidth={getSelectionStrokeWidth("Forearms")}
                    />
                    <path
                      d="M 168 128 C 176 142, 180 165, 172 178 C 166 172, 162 145, 164 128 Z"
                      fill={getMuscleColor("Forearms")}
                      stroke={getSelectionStroke("Forearms")}
                      strokeWidth={getSelectionStrokeWidth("Forearms")}
                    />
                  </g>

                  {/* Hands */}
                  <circle cx="66" cy="188" r="6" fill="#CBD5E1" />
                  <circle cx="174" cy="188" r="6" fill="#CBD5E1" />

                  {/* Glutes (Buttocks) */}
                  <g
                    className="cursor-pointer transition-all hover:brightness-95"
                    onClick={() => handleMuscleClick("Glutes")}
                  >
                    <path
                      d="M 98 152 C 92 165, 96 195, 118 198 C 120 180, 118 156, 98 152 Z"
                      fill={getMuscleColor("Glutes")}
                      stroke={getSelectionStroke("Glutes")}
                      strokeWidth={getSelectionStrokeWidth("Glutes")}
                    />
                    <path
                      d="M 142 152 C 148 165, 144 195, 122 198 C 120 180, 122 156, 142 152 Z"
                      fill={getMuscleColor("Glutes")}
                      stroke={getSelectionStroke("Glutes")}
                      strokeWidth={getSelectionStrokeWidth("Glutes")}
                    />
                  </g>

                  {/* Hamstrings (Posterior Thighs) */}
                  <g
                    className="cursor-pointer transition-all hover:brightness-95"
                    onClick={() => handleMuscleClick("Hamstrings")}
                  >
                    <path
                      d="M 106 204 C 114 210, 116 240, 108 256 C 98 250, 96 213, 106 204 Z"
                      fill={getMuscleColor("Hamstrings")}
                      stroke={getSelectionStroke("Hamstrings")}
                      strokeWidth={getSelectionStrokeWidth("Hamstrings")}
                    />
                    <path
                      d="M 134 204 C 126 210, 124 240, 132 256 C 142 250, 144 213, 134 204 Z"
                      fill={getMuscleColor("Hamstrings")}
                      stroke={getSelectionStroke("Hamstrings")}
                      strokeWidth={getSelectionStrokeWidth("Hamstrings")}
                    />
                  </g>

                  {/* Calves (Gastrocnemius & Soleus) */}
                  <g
                    className="cursor-pointer transition-all hover:brightness-95"
                    onClick={() => handleMuscleClick("Calves")}
                  >
                    <path
                      d="M 104 268 C 112 283, 110 323, 102 343 C 94 333, 96 283, 104 268 Z"
                      fill={getMuscleColor("Calves")}
                      stroke={getSelectionStroke("Calves")}
                      strokeWidth={getSelectionStrokeWidth("Calves")}
                    />
                    <path
                      d="M 136 268 C 128 283, 130 323, 138 343 C 146 333, 144 283, 136 268 Z"
                      fill={getMuscleColor("Calves")}
                      stroke={getSelectionStroke("Calves")}
                      strokeWidth={getSelectionStrokeWidth("Calves")}
                    />
                  </g>

                  {/* Feet */}
                  <ellipse cx="98" cy="353" rx="9" ry="5" fill="#CBD5E1" />
                  <ellipse cx="142" cy="353" rx="9" ry="5" fill="#CBD5E1" />
                </motion.svg>
              )}
            </AnimatePresence>

            {/* Quick Rotate Button overlay */}
            <button
              type="button"
              onClick={() => {
                haptics.tick();
                setView(view === "front" ? "back" : "front");
              }}
              className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all cursor-pointer shadow-2xs"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>Rotate to {view === "front" ? "Back" : "Front"} View</span>
            </button>
          </div>

          {/* Muscle Detail Inspector Card */}
          <div className="lg:col-span-6 space-y-4">
            {/* Color Legend */}
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 block mb-2">
                Training Intensity Levels
              </span>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-lime-500 shrink-0 shadow-2xs" />
                  <span className="font-bold text-slate-800 text-[11px]">10+ Sets (High)</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-purple-500 shrink-0 shadow-2xs" />
                  <span className="font-bold text-slate-800 text-[11px]">5 - 9 Sets (Moderate)</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-purple-400 shrink-0 shadow-2xs" />
                  <span className="font-bold text-slate-800 text-[11px]">1 - 4 Sets (Light)</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-slate-200 shrink-0" />
                  <span className="font-bold text-slate-500 text-[11px]">0 Sets (Neutral)</span>
                </div>
              </div>
            </div>

            {/* Selected Muscle Deep Dive */}
            <motion.div
              key={selectedMuscle}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-4 sm:p-5 rounded-3xl bg-purple-50/70 border border-purple-200/90 shadow-xs space-y-3"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-black text-slate-900 text-lg leading-tight">
                    {activeDetail.muscle}
                  </h4>
                  <span className="text-[11px] font-bold text-purple-700 uppercase tracking-tight">
                    {CANONICAL_MUSCLES.find((m) => m.id === selectedMuscle)?.region || "Target Group"}
                  </span>
                </div>
                <span
                  className={`text-xs px-3 py-1 rounded-full font-black ${
                    activeDetail.setsCount >= 10
                      ? "bg-lime-200 text-lime-900 border border-lime-300"
                      : activeDetail.setsCount >= 5
                      ? "bg-purple-200 text-purple-900 border border-purple-300"
                      : activeDetail.setsCount >= 1
                      ? "bg-purple-100 text-purple-800 border border-purple-200"
                      : "bg-slate-200 text-slate-700"
                  }`}
                >
                  {activeDetail.setsCount >= 10
                    ? "⚡ High Volume"
                    : activeDetail.setsCount >= 5
                    ? "✨ Moderate Volume"
                    : activeDetail.setsCount >= 1
                    ? "🌱 Light Volume"
                    : "Untrained"}
                </span>
              </div>

              {/* 3 Metric Summary Boxes */}
              <div className="grid grid-cols-3 gap-2 pt-1">
                <div className="p-2.5 rounded-2xl bg-white border border-purple-100/90">
                  <span className="text-[10px] uppercase font-black text-slate-400 block">
                    Sets Completed
                  </span>
                  <span className="text-xl font-black text-purple-700">{activeDetail.setsCount}</span>
                </div>
                <div className="p-2.5 rounded-2xl bg-white border border-purple-100/90">
                  <span className="text-[10px] uppercase font-black text-slate-400 block">
                    Workouts
                  </span>
                  <span className="text-xl font-black text-slate-900">{activeDetail.workoutCount}</span>
                </div>
                <div className="p-2.5 rounded-2xl bg-white border border-purple-100/90">
                  <span className="text-[10px] uppercase font-black text-slate-400 block">
                    Total Volume
                  </span>
                  <span className="text-lg font-black text-slate-900">
                    {activeDetail.volumeKg.toLocaleString()} <span className="text-xs font-bold text-slate-400">kg</span>
                  </span>
                </div>
              </div>

              {/* Last Trained Date Badge */}
              <div className="text-xs text-slate-600 flex items-center justify-between pt-1 border-t border-purple-100/80">
                <span className="text-slate-500">Last trained session:</span>
                <strong className="text-slate-900">
                  {activeDetail.lastTrainedDate || "Not recorded in this period"}
                </strong>
              </div>

              {/* Related Performed Exercises */}
              <div className="space-y-1.5 pt-1">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 block">
                  Exercises Performed ({activeDetail.recentExercises?.length || 0})
                </span>
                {activeDetail.recentExercises && activeDetail.recentExercises.length > 0 ? (
                  <div className="space-y-1.5">
                    {activeDetail.recentExercises.map((ex) => (
                      <div
                        key={ex.name}
                        onClick={() => onSelectExercise?.(ex.name)}
                        className="p-2.5 rounded-xl bg-white border border-purple-100 hover:border-purple-300 flex items-center justify-between transition-all cursor-pointer group shadow-2xs"
                      >
                        <div className="min-w-0 pr-2">
                          <span className="text-xs font-black text-slate-900 group-hover:text-purple-700 transition-colors block truncate">
                            {ex.name}
                          </span>
                          <span className="text-[10px] text-slate-400 font-bold">
                            {ex.setsCount} sets • Max {ex.maxWeight} kg • Last: {ex.lastDate}
                          </span>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-purple-600 group-hover:translate-x-0.5 transition-all shrink-0" />
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 italic py-2">
                    No logged exercises recorded for {activeDetail.muscle} in this time period.
                  </p>
                )}
              </div>
            </motion.div>

            {/* Scientific Disclaimer */}
            <div className="flex items-start gap-2 p-3 rounded-2xl bg-amber-50/70 border border-amber-200/80 text-amber-900 text-[11px] leading-relaxed">
              <Info className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
              <span>
                <strong>Note:</strong> Heatmap illustrates logged set volume from your verified workout sessions.
                It visualizes training distribution and progressive overload balance across all 14 muscle groups.
              </span>
            </div>
          </div>
        </div>
      </GlassCard>
    </div>
  );
};

export default MuscleBodyMap;
