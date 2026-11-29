import React, { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "motion/react";
import {
  User,
  Shield,
  Target,
  Trophy,
  Award,
  Settings,
  Sparkles,
  Zap,
  Activity,
  Flame,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { authApi, workoutApi, socialApi } from "../api/endpoints";
import { ProfileHero } from "../components/profile/ProfileHero";
import { ProfileStatsStrip } from "../components/profile/ProfileStatsStrip";
import { FitnessIdentityBento } from "../components/profile/FitnessIdentityBento";
import { PersonalRecordsSection } from "../components/profile/PersonalRecordsSection";
import { ProfileBadgesSection } from "../components/profile/ProfileBadgesSection";
import { EditProfileDrawer } from "../components/profile/EditProfileDrawer";
import { AccountSettingsSection } from "../components/profile/AccountSettingsSection";
import { AvatarPickerSheet } from "../components/profile/AvatarPickerSheet";
import { CopyAllHistoryModal } from "../components/common/CopyAllHistoryModal";
import { haptics } from "../motion/Haptics";
import { toast } from "sonner";

export const ProfilePage = () => {
  const queryClient = useQueryClient();
  const { user, profile, logout, updateProfileData, refreshUser } = useAuth();

  const [activeTab, setActiveTab] = useState("overview"); // 'overview' | 'records' | 'badges' | 'settings'
  const [isAvatarSheetOpen, setIsAvatarSheetOpen] = useState(false);
  const [isEditDrawerOpen, setIsEditDrawerOpen] = useState(false);
  const [isCopyHistoryOpen, setIsCopyHistoryOpen] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, []);

  // 1. Fetch Real Workout Analytics & Statistics
  const { data: workoutAnalytics } = useQuery({
    queryKey: ["workout-analytics"],
    queryFn: async () => {
      const res = await workoutApi.getAnalytics();
      return res.data?.data;
    },
    staleTime: 60000,
  });

  // 2. Fetch Real Workout Dashboard (contains active/completed counts)
  const { data: workoutDashboard } = useQuery({
    queryKey: ["workout-dashboard"],
    queryFn: async () => {
      const res = await workoutApi.getDashboard();
      return res.data?.data;
    },
    staleTime: 60000,
  });

  // 3. Fetch Real Personal Records
  const { data: recordsData, isLoading: isRecordsLoading } = useQuery({
    queryKey: ["workout-records"],
    queryFn: async () => {
      const res = await workoutApi.getRecords();
      return res.data?.data;
    },
    staleTime: 60000,
  });

  // 4. Fetch Real Badges
  const { data: badgesData, isLoading: isBadgesLoading } = useQuery({
    queryKey: ["my-badges"],
    queryFn: async () => {
      const res = await socialApi.getMyBadges();
      return res.data?.data;
    },
    staleTime: 60000,
  });

  // Update Profile Mutation
  const updateProfileMutation = useMutation({
    mutationFn: (formData) => authApi.updateProfile(formData),
    onSuccess: (res) => {
      haptics.goal();
      toast.success("Fitness profile updated successfully! ⚡");
      if (res.data?.data) {
        updateProfileData(res.data.data.user, res.data.data.profile);
      }
      queryClient.invalidateQueries({ queryKey: ["my-dashboard-summary"] });
      queryClient.invalidateQueries({ queryKey: ["sleep-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["workout-dashboard"] });
      setIsEditDrawerOpen(false);
    },
    onError: (err) => {
      haptics.warning();
      toast.error(err.response?.data?.message || "Could not save profile changes");
    },
  });

  // Update Privacy Mutation
  const updatePrivacyMutation = useMutation({
    mutationFn: (privacy) => authApi.updateProfile({ privacy }),
    onSuccess: (res) => {
      haptics.selection();
      toast.success("Privacy preferences saved");
      if (res.data?.data) {
        updateProfileData(res.data.data.user, res.data.data.profile);
      }
    },
    onError: () => toast.error("Failed to update privacy settings"),
  });

  // Toggle Hide Weight Mutation
  const toggleHideWeightMutation = useMutation({
    mutationFn: () =>
      authApi.updateProfile({ hideWeightNumbers: !profile?.hideWeightNumbers }),
    onSuccess: (res) => {
      haptics.selection();
      toast.success(
        profile?.hideWeightNumbers ? "Weight metrics visible" : "Weight metrics masked"
      );
      if (res.data?.data) {
        updateProfileData(res.data.data.user, res.data.data.profile);
      }
      queryClient.invalidateQueries({ queryKey: ["weight-summary"] });
      queryClient.invalidateQueries({ queryKey: ["my-dashboard-summary"] });
    },
  });

  // Update Feature Flags Mutation
  const updateFeaturesMutation = useMutation({
    mutationFn: ({ key, val }) => authApi.updateFeatures({ [key]: val }),
    onSuccess: async () => {
      haptics.tick();
      toast.success("Preference updated");
      await refreshUser();
    },
    onError: () => toast.error("Could not update preference"),
  });

  // Activate Streak Freeze Mutation
  const freezeMutation = useMutation({
    mutationFn: () => authApi.activateStreakFreeze(),
    onSuccess: (res) => {
      haptics.goal();
      toast.success(res.data?.message || "Streak freeze activated! ❄️");
      refreshUser();
      queryClient.invalidateQueries({ queryKey: ["my-dashboard-summary"] });
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || "Streak freeze already used this week");
    },
  });

  // Aggregate workout statistics
  const workoutStats = {
    completedSessionsCount:
      workoutDashboard?.totalCompletedCount ||
      workoutAnalytics?.completedSessionsCount ||
      0,
    totalVolumeKg:
      workoutAnalytics?.totalVolumeKg ||
      workoutDashboard?.totalVolumeKg ||
      0,
  };

  const personalRecords = recordsData?.records || [];
  const badgesList = badgesData?.badges || badgesData || [];

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-14">
      {/* 1. ATHLETE HERO SECTION */}
      <ProfileHero
        user={user}
        profile={profile}
        onOpenAvatarSheet={() => setIsAvatarSheetOpen(true)}
        onOpenEditDrawer={() => setIsEditDrawerOpen(true)}
        onSwitchToSettings={() => setActiveTab("settings")}
      />

      {/* 2. ATHLETE PERFORMANCE STRIP */}
      <ProfileStatsStrip
        user={user}
        workoutStats={workoutStats}
        onActivateFreeze={() => freezeMutation.mutate()}
        isFreezeLoading={freezeMutation.isPending}
      />

      {/* 3. SEGMENTED TABS SWITCHER */}
      <div className="w-full overflow-x-auto scrollbar-none -mx-1 px-1 sm:mx-0 sm:px-0">
        <div className="flex items-center gap-1.5 p-1 bg-slate-200/70 rounded-2xl w-max sm:w-fit">
          {[
            { id: "overview", label: "Overview & Vitals", icon: Activity },
            { id: "records", label: "Personal Bests (PRs)", icon: Trophy, count: personalRecords.length },
            { id: "badges", label: "Badges & Honors", icon: Award, count: badgesList.filter((b) => b.isUnlocked || b.unlocked).length },
            { id: "settings", label: "Account & Settings", icon: Settings },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  haptics.tick();
                  setActiveTab(tab.id);
                }}
                className={`shrink-0 flex items-center gap-2 px-3.5 sm:px-4 py-2 min-h-[40px] rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  active
                    ? "bg-white text-slate-900 shadow-xs font-black"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                {tab.count > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-slate-100 text-slate-700 text-[10px] font-extrabold">
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. ACTIVE TAB CONTENT BODY */}
      <AnimatePresence mode="wait">
        {activeTab === "overview" && (
          <motion.div
            key="overview"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="space-y-6"
          >
            <FitnessIdentityBento
              profile={profile}
              hideWeight={Boolean(profile?.hideWeightNumbers)}
              onOpenEditDrawer={() => setIsEditDrawerOpen(true)}
            />

            {/* Quick Preview of Top PRs */}
            <PersonalRecordsSection
              records={personalRecords.slice(0, 3)}
              isLoading={isRecordsLoading}
            />
          </motion.div>
        )}

        {activeTab === "records" && (
          <motion.div
            key="records"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
          >
            <PersonalRecordsSection
              records={personalRecords}
              isLoading={isRecordsLoading}
            />
          </motion.div>
        )}

        {activeTab === "badges" && (
          <motion.div
            key="badges"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
          >
            <ProfileBadgesSection
              badges={badgesList}
              isLoading={isBadgesLoading}
            />
          </motion.div>
        )}

        {activeTab === "settings" && (
          <motion.div
            key="settings"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
          >
            <AccountSettingsSection
              user={user}
              profile={profile}
              onUpdatePrivacy={(privacy) => updatePrivacyMutation.mutate(privacy)}
              onUpdateFeatures={(key, val) =>
                updateFeaturesMutation.mutate({ key, val })
              }
              onToggleHideWeight={() => toggleHideWeightMutation.mutate()}
              onOpenCopyHistory={() => setIsCopyHistoryOpen(true)}
              onLogout={() => logout()}
              isUpdating={
                updatePrivacyMutation.isPending ||
                updateFeaturesMutation.isPending ||
                toggleHideWeightMutation.isPending
              }
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* AVATAR PICKER SHEET */}
      <AvatarPickerSheet
        open={isAvatarSheetOpen}
        onOpenChange={setIsAvatarSheetOpen}
      />

      {/* EDIT PROFILE DRAWER */}
      <EditProfileDrawer
        open={isEditDrawerOpen}
        onClose={() => setIsEditDrawerOpen(false)}
        user={user}
        profile={profile}
        onSave={(formData) => updateProfileMutation.mutate(formData)}
        isSaving={updateProfileMutation.isPending}
      />

      {/* COPY ALL HISTORY MODAL */}
      <CopyAllHistoryModal
        open={isCopyHistoryOpen}
        onOpenChange={setIsCopyHistoryOpen}
      />
    </div>
  );
};

export default ProfilePage;
