import React from "react";
import { motion } from "motion/react";
import {
  User,
  Camera,
  Edit3,
  Share2,
  Settings,
  Flame,
  Sparkles,
  ShieldCheck,
  Calendar,
  Globe,
  Award,
  Zap,
  Target,
} from "lucide-react";
import { Avatar } from "../ui/Avatar";
import { Button } from "../ui/Button";
import { haptics } from "../../motion/Haptics";
import { useGsapContext, runHeroSequence } from "../../motion/gsapSystem";
import { toast } from "sonner";

const FITNESS_GOAL_LABELS = {
  muscle_gain: "Muscle Gain",
  fat_loss: "Fat Loss",
  maintenance: "Maintenance",
  general_fitness: "General Fitness",
  strength: "Strength & Power",
  weight_gain: "Weight Gain",
  endurance: "Endurance",
  overall_fitness: "Overall Fitness",
};

const EXPERIENCE_LEVEL_LABELS = {
  beginner: "Beginner Athlete",
  intermediate: "Intermediate Athlete",
  advanced: "Advanced Athlete",
};

export const ProfileHero = ({
  user,
  profile,
  onOpenAvatarSheet,
  onOpenEditDrawer,
  onSwitchToSettings,
}) => {
  const currentStreak = user?.currentStreak || 0;
  const longestStreak = user?.longestStreak || 0;
  const username = user?.email ? `@${user.email.split("@")[0]}` : "@athlete";
  const memberSince = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString(undefined, {
        month: "short",
        year: "numeric",
      })
    : "Active Member";

  const goalLabel =
    FITNESS_GOAL_LABELS[profile?.fitnessGoal] || "Athletic Training";
  const experienceLabel =
    EXPERIENCE_LEVEL_LABELS[profile?.experienceLevel] || "Active Athlete";
  const bioText =
    profile?.bio ||
    "Dedicated to continuous daily progress, building functional strength and lasting discipline.";

  const containerRef = useGsapContext((gsap, container) => {
    runHeroSequence(container, {
      avatar: ".hero-avatar",
      titles: ".hero-title",
      badges: ".hero-badge",
      actions: ".hero-action",
    });
  }, [user?._id]);

  const handleShareProfile = async () => {
    haptics.tick();
    const shareText = `Check out my FitTogether athlete profile: ${user?.name || "Athlete"} (${currentStreak}d streak!)`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${user?.name || "FitTogether"} Profile`,
          text: shareText,
          url: window.location.href,
        });
        return;
      } catch (_) {
        // User cancelled share
      }
    }
    // Fallback to clipboard
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("Profile link copied to clipboard!");
    } catch (_) {
      toast("Profile: " + shareText);
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative overflow-hidden rounded-3xl bg-gradient-to-b from-white via-slate-50/70 to-indigo-50/30 border border-slate-200/90 shadow-[0_8px_30px_rgba(15,23,42,0.06)] p-5 sm:p-7"
    >
      {/* Subtle Ambient Drifting Mesh Glow */}
      <div className="absolute top-0 right-0 w-80 h-80 bg-gradient-to-bl from-indigo-200/35 via-lime-200/25 to-transparent blur-[80px] pointer-events-none rounded-full" />
      <div className="absolute -bottom-10 -left-10 w-60 h-60 bg-gradient-to-tr from-purple-200/30 to-transparent blur-[70px] pointer-events-none rounded-full" />

      <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        {/* Left Column: Avatar + Identity Info */}
        <div className="flex items-start sm:items-center gap-4 sm:gap-5 min-w-0">
          {/* Avatar with Camera Overlay & Active Streak Ring */}
          <div className="hero-avatar relative shrink-0 group">
            <div className="relative p-1 rounded-full bg-gradient-to-tr from-lime-400 via-indigo-500 to-purple-600 shadow-md">
              <Avatar
                src={user?.profileImage}
                name={user?.name || "Athlete"}
                size="xl"
                className="w-20 h-20 sm:w-24 sm:h-24 rounded-full border-2 border-white object-cover"
              />
            </div>

            {/* Camera Overlay Trigger */}
            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              onClick={() => {
                haptics.tick();
                onOpenAvatarSheet();
              }}
              title="Change Profile Photo"
              className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-slate-900 hover:bg-slate-800 text-white border-2 border-white flex items-center justify-center shadow-lg transition-transform cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5 stroke-[2.5]" />
            </motion.button>
          </div>

          {/* Text Identity Info */}
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="hero-title flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight truncate">
                {user?.name || "Athlete"}
              </h1>
              <span className="px-2 py-0.5 rounded-full bg-lime-100 text-lime-800 text-[10px] font-black uppercase tracking-wider flex items-center gap-1 border border-lime-300 shadow-2xs">
                <ShieldCheck className="w-3 h-3 stroke-[2.5] text-lime-700" />
                Verified
              </span>
            </div>

            <div className="hero-title flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 font-medium">
              <span className="text-slate-700 font-bold">{username}</span>
              <span className="flex items-center gap-1 before:content-['•'] before:mr-2 before:text-slate-300">
                <Calendar className="w-3 h-3 text-slate-400" />
                Since {memberSince}
              </span>
              <span className="flex items-center gap-1 text-slate-600 before:content-['•'] before:mr-2 before:text-slate-300">
                <Globe className="w-3 h-3 text-slate-400" />
                {user?.timezone?.replaceAll("_", " ") || "Asia/Kolkata"}
              </span>
            </div>

            {/* Badges / Pill Tags */}
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <span className="hero-badge px-2.5 py-1 rounded-xl bg-purple-100/80 text-purple-800 border border-purple-200/80 text-[11px] font-extrabold flex items-center gap-1 shadow-2xs">
                <Target className="w-3 h-3 stroke-[2.5] text-purple-700" />
                {goalLabel}
              </span>

              <span className="hero-badge px-2.5 py-1 rounded-xl bg-indigo-100/80 text-indigo-800 border border-indigo-200/80 text-[11px] font-extrabold flex items-center gap-1 shadow-2xs">
                <Zap className="w-3 h-3 stroke-[2.5] text-indigo-700" />
                {experienceLabel}
              </span>

              {currentStreak > 0 && (
                <span className="hero-badge px-2.5 py-1 rounded-xl bg-amber-100/80 text-amber-900 border border-amber-300 text-[11px] font-black flex items-center gap-1 shadow-2xs">
                  <Flame className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                  {currentStreak}d Streak
                </span>
              )}
            </div>

            {/* Bio / Fitness Motto */}
            <p className="hero-title text-xs text-slate-600 italic line-clamp-2 pt-1 font-medium leading-relaxed">
              "{bioText}"
            </p>
          </div>
        </div>

        {/* Right Column: Profile Actions */}
        <div className="hero-action flex items-center gap-2 self-stretch md:self-auto justify-end shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100">
          <Button
            variant="primary"
            onClick={() => {
              haptics.tick();
              onOpenEditDrawer();
            }}
            className="flex-1 md:flex-none flex items-center justify-center gap-1.5 text-xs font-black shadow-sm min-h-[42px] px-4"
          >
            <Edit3 className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Edit Profile</span>
          </Button>

          <Button
            variant="secondary"
            onClick={handleShareProfile}
            title="Share Profile"
            className="p-2.5 min-w-[42px] min-h-[42px] rounded-2xl flex items-center justify-center border border-slate-200 text-slate-700 hover:bg-slate-100 shadow-2xs cursor-pointer"
          >
            <Share2 className="w-4 h-4 stroke-[2.2]" />
          </Button>

          <Button
            variant="secondary"
            onClick={() => {
              haptics.tick();
              onSwitchToSettings();
            }}
            title="Account Settings"
            className="p-2.5 min-w-[42px] min-h-[42px] rounded-2xl flex items-center justify-center border border-slate-200 text-slate-700 hover:bg-slate-100 shadow-2xs cursor-pointer"
          >
            <Settings className="w-4 h-4 stroke-[2.2]" />
          </Button>
        </div>
      </div>
    </div>
  );
};
