import React from "react";
import { Link } from "react-router-dom";
import {
  Award,
  Sparkles,
  Trophy,
  ArrowRight,
  Lock,
  CheckCircle2,
  Flame,
  Crown,
  Droplets,
  Dumbbell,
  Footprints,
  Sun,
  Medal,
  Star,
} from "lucide-react";
import { haptics } from "../../motion/Haptics";

const renderBadgeIcon = (iconName, isUnlocked) => {
  if (!isUnlocked) {
    return <Lock className="w-5 h-5 text-slate-400 stroke-[2.5]" />;
  }
  switch (iconName) {
    case "Flame":
      return <Flame className="w-6 h-6 text-amber-500 fill-amber-400" />;
    case "Crown":
      return <Crown className="w-6 h-6 text-amber-500 fill-amber-300" />;
    case "Droplets":
      return <Droplets className="w-6 h-6 text-cyan-500 fill-cyan-400" />;
    case "Dumbbell":
      return <Dumbbell className="w-6 h-6 text-purple-600" />;
    case "Footprints":
      return <Footprints className="w-6 h-6 text-emerald-600" />;
    case "Trophy":
      return <Trophy className="w-6 h-6 text-amber-500 fill-amber-300" />;
    case "Sun":
      return <Sun className="w-6 h-6 text-amber-500 fill-amber-400" />;
    case "Medal":
      return <Medal className="w-6 h-6 text-indigo-600" />;
    case "Star":
      return <Star className="w-6 h-6 text-amber-500 fill-amber-400" />;
    case "Sparkles":
      return <Sparkles className="w-6 h-6 text-lime-600 fill-lime-300" />;
    default:
      return <Award className="w-6 h-6 text-amber-500 fill-amber-300" />;
  }
};

export const ProfileBadgesSection = ({ badges = [], isLoading = false }) => {
  const unlockedBadges = badges.filter((b) => b.isUnlocked || b.unlocked);
  const totalBadgesCount = badges.length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
            Milestones & Honors
          </span>
          <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
            Earned Badges & Achievements
          </h2>
        </div>
        <Link
          to="/badges"
          onClick={() => haptics.tick()}
          className="text-xs font-bold text-amber-600 hover:text-amber-800 flex items-center gap-1"
        >
          <span>All Badges ({unlockedBadges.length}/{totalBadgesCount || 12})</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {badges.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {badges.slice(0, 8).map((badge) => {
            const isUnlocked = badge.isUnlocked || badge.unlocked;
            return (
              <div
                key={badge.id || badge._id || badge.name}
                className={`p-3.5 sm:p-4 rounded-3xl border transition-all space-y-2 text-center flex flex-col items-center justify-between ${
                  isUnlocked
                    ? "bg-gradient-to-b from-white to-amber-50/40 border-amber-200/90 shadow-2xs"
                    : "bg-slate-50/70 border-slate-200/80 opacity-75"
                }`}
              >
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-xs ${
                    isUnlocked
                      ? "bg-amber-100 text-amber-700 ring-2 ring-amber-300/60"
                      : "bg-slate-200 text-slate-400"
                  }`}
                >
                  {renderBadgeIcon(badge.icon, isUnlocked)}
                </div>

                <div className="w-full">
                  <h4 className="text-xs font-black text-slate-900 truncate">
                    {badge.name}
                  </h4>
                  <p className="text-[10px] text-slate-500 line-clamp-1 mt-0.5">
                    {badge.description || "Milestone reward"}
                  </p>
                </div>

                <span
                  className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full ${
                    isUnlocked
                      ? "bg-amber-100 text-amber-800 border border-amber-200"
                      : "bg-slate-100 text-slate-500 border border-slate-200"
                  }`}
                >
                  {isUnlocked ? "Unlocked" : "In Progress"}
                </span>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="p-6 rounded-3xl bg-white border border-slate-200/90 text-center space-y-2">
          <Award className="w-8 h-8 text-amber-500 mx-auto" />
          <h4 className="text-xs font-black text-slate-900">Achievements Syncing</h4>
          <p className="text-[11px] text-slate-500">
            Log habits and active streaks to trigger community badges.
          </p>
        </div>
      )}
    </div>
  );
};
