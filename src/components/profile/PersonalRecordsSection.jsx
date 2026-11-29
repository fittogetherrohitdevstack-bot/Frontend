import React from "react";
import { Link } from "react-router-dom";
import {
  Trophy,
  Dumbbell,
  Sparkles,
  ArrowRight,
  TrendingUp,
  Calendar,
  Award,
} from "lucide-react";
import { haptics } from "../../motion/Haptics";

export const PersonalRecordsSection = ({ records = [], isLoading = false }) => {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
            Strength Benchmarks
          </span>
          <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
            Personal Records & Best Lifts
          </h2>
        </div>
        <Link
          to="/workouts?tab=analytics"
          onClick={() => haptics.tick()}
          className="text-xs font-bold text-purple-600 hover:text-purple-800 flex items-center gap-1"
        >
          <span>Strength Analytics</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {records.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {records.map((pr) => {
            const achievedDate = pr.achievedAt
              ? new Date(pr.achievedAt).toLocaleDateString(undefined, {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })
              : "Recent";

            return (
              <div
                key={pr._id || pr.exerciseName}
                className="p-4 rounded-3xl bg-white border border-slate-200/90 shadow-2xs hover:border-purple-300 transition-all space-y-3 flex flex-col justify-between"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[10px] font-black uppercase tracking-wider text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full border border-purple-200 inline-block mb-1">
                      {pr.primaryMuscle || "Strength"}
                    </span>
                    <h4 className="text-sm font-black text-slate-900 truncate">
                      {pr.exerciseName}
                    </h4>
                  </div>
                  <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                    <Trophy className="w-4 h-4" />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-1.5 py-2 border-y border-slate-100 text-center">
                  <div>
                    <span className="text-[9px] font-bold text-slate-400 block uppercase">Weight</span>
                    <span className="text-sm font-black text-slate-900 tabular-nums">
                      {pr.bestWeight} kg
                    </span>
                  </div>
                  <div>
                    <span className="text-[9px] font-bold text-slate-400 block uppercase">Reps</span>
                    <span className="text-sm font-black text-slate-900 tabular-nums">
                      {pr.bestReps}
                    </span>
                  </div>
                  <div>
                    <span className="text-[9px] font-bold text-slate-400 block uppercase">Est. 1RM</span>
                    <span className="text-sm font-black text-purple-700 tabular-nums">
                      {pr.estimatedOneRepMax || Math.round(pr.bestWeight * (1 + pr.bestReps / 30))} kg
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-400 font-medium">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3 h-3" /> {achievedDate}
                  </span>
                  <span className="text-slate-500 font-bold">
                    Vol: {Math.round(pr.bestVolume || pr.bestWeight * pr.bestReps)} kg
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/90 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center mx-auto shadow-xs">
            <Trophy className="w-6 h-6 stroke-[2]" />
          </div>
          <div>
            <h4 className="text-sm font-black text-slate-900">No Personal Records Yet</h4>
            <p className="text-xs text-slate-500 max-w-sm mx-auto mt-0.5">
              Complete sets and log progressive weight in your workout routines to automatically capture personal bests.
            </p>
          </div>
          <Link
            to="/workouts"
            onClick={() => haptics.tick()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-100 hover:bg-purple-200 text-purple-900 text-xs font-black transition-colors"
          >
            <Dumbbell className="w-3.5 h-3.5" />
            <span>Start Training Routine</span>
          </Link>
        </div>
      )}
    </div>
  );
};
