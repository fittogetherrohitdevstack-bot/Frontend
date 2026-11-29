import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  Lock,
  Eye,
  EyeOff,
  Bell,
  Copy,
  LogOut,
  Shield,
  Sliders,
  Check,
  AlertTriangle,
  ChevronRight,
} from "lucide-react";
import { GlassCard } from "../ui/GlassCard";
import { Switch } from "../ui/Switch";
import { Button } from "../ui/Button";
import { haptics } from "../../motion/Haptics";
import { motion, AnimatePresence } from "motion/react";

export const AccountSettingsSection = ({
  user,
  profile,
  onUpdatePrivacy,
  onUpdateFeatures,
  onToggleHideWeight,
  onOpenCopyHistory,
  onLogout,
  isUpdating = false,
}) => {
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const privacy = profile?.privacy || {};
  const featureFlags = profile?.featureFlags || {};
  const hideWeight = Boolean(profile?.hideWeightNumbers);

  const handlePrivacyChange = (key, val) => {
    haptics.tick();
    onUpdatePrivacy({ ...privacy, [key]: val });
  };

  const handleFeatureToggle = (key, val) => {
    haptics.tick();
    onUpdateFeatures(key, val);
  };

  return (
    <div className="space-y-6">
      {/* 1. Squad Privacy Controls */}
      <GlassCard className="p-5 sm:p-6 bg-white border border-slate-200/90 shadow-2xs space-y-4">
        <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
          <div className="w-9 h-9 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Lock className="w-4 h-4 stroke-[2.5]" />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-900 tracking-tight">
              Squad Privacy Controls
            </h3>
            <p className="text-[11px] text-slate-500 font-medium">
              Control what members in your fitness squads can see
            </p>
          </div>
        </div>

        <div className="space-y-3">
          {/* Weight Privacy */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-2xl bg-slate-50/80 border border-slate-200/80">
            <div>
              <h4 className="text-xs font-black text-slate-900">Body Weight Visibility</h4>
              <p className="text-[11px] text-slate-500 font-medium">
                {privacy.weight === "group" ? "Visible to squad teammates" : "Private only to you"}
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {["private", "group"].map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handlePrivacyChange("weight", opt)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize transition-all cursor-pointer ${
                    privacy.weight === opt
                      ? "bg-slate-900 text-white font-black shadow-xs"
                      : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {opt === "group" ? "Squad" : "Private"}
                </button>
              ))}
            </div>
          </div>

          {/* Measurements Privacy */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-2xl bg-slate-50/80 border border-slate-200/80">
            <div>
              <h4 className="text-xs font-black text-slate-900">Measurements Visibility</h4>
              <p className="text-[11px] text-slate-500 font-medium">
                {privacy.measurements === "group" ? "Visible to squad teammates" : "Private only to you"}
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {["private", "group"].map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handlePrivacyChange("measurements", opt)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize transition-all cursor-pointer ${
                    privacy.measurements === opt
                      ? "bg-slate-900 text-white font-black shadow-xs"
                      : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {opt === "group" ? "Squad" : "Private"}
                </button>
              ))}
            </div>
          </div>

          {/* Photos Privacy */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-2xl bg-slate-50/80 border border-slate-200/80">
            <div>
              <h4 className="text-xs font-black text-slate-900">Progress Photos Visibility</h4>
              <p className="text-[11px] text-slate-500 font-medium">
                {privacy.photos === "group" ? "Shared in Squad Gallery" : "Private only to you"}
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {["private", "group"].map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handlePrivacyChange("photos", opt)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize transition-all cursor-pointer ${
                    privacy.photos === opt
                      ? "bg-slate-900 text-white font-black shadow-xs"
                      : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {opt === "group" ? "Squad" : "Private"}
                </button>
              ))}
            </div>
          </div>

          {/* Hide Weight Numbers On Screen Toggle */}
          <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50/80 border border-slate-200/80">
            <div>
              <h4 className="text-xs font-black text-slate-900">Privacy Mode (Mask Numbers)</h4>
              <p className="text-[11px] text-slate-500 font-medium">
                Replaces weight metrics with ••• across dashboards
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleHideWeight}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                hideWeight
                  ? "bg-amber-100 text-amber-900 border border-amber-300 font-black"
                  : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
              }`}
            >
              {hideWeight ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{hideWeight ? "Masked" : "Visible"}</span>
            </button>
          </div>
        </div>
      </GlassCard>

      {/* 2. Feature Preferences & Notifications */}
      <GlassCard className="p-5 sm:p-6 bg-white border border-slate-200/90 shadow-2xs space-y-4">
        <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
          <div className="w-9 h-9 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Sliders className="w-4 h-4 stroke-[2.5]" />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-900 tracking-tight">
              Habits & Reminders
            </h3>
            <p className="text-[11px] text-slate-500 font-medium">
              Configure smart schedules, push alerts, and feature switches
            </p>
          </div>
        </div>

        <div className="space-y-3">
          {/* Smart Notifications Shortcut */}
          <Link
            to="/settings/reminders"
            onClick={() => haptics.tick()}
            className="flex items-center justify-between p-3.5 rounded-2xl bg-indigo-50/60 hover:bg-indigo-100/70 border border-indigo-200/80 transition-colors group cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-xs">
                <Bell className="w-4 h-4 stroke-[2.5]" />
              </div>
              <div>
                <h4 className="text-xs font-black text-slate-900">
                  Notification & Reminder Schedules
                </h4>
                <p className="text-[11px] text-slate-600 font-medium">
                  Set custom times for workout, hydration, and sleep check-ins
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-indigo-600 group-hover:translate-x-1 transition-transform" />
          </Link>

          {/* Weekly Target Commitments */}
          <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50/80 border border-slate-200/80">
            <div>
              <h4 className="text-xs font-black text-slate-900">Weekly Target Commitments</h4>
              <p className="text-[11px] text-slate-500 font-medium">
                Display weekly weigh-in and check-in adherence cards
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleFeatureToggle("weeklyTargets", !featureFlags.weeklyTargets)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                featureFlags.weeklyTargets
                  ? "bg-lime-100 text-lime-900 border border-lime-300 font-black"
                  : "bg-white text-slate-500 border border-slate-200"
              }`}
            >
              {featureFlags.weeklyTargets ? "Enabled" : "Disabled"}
            </button>
          </div>

          {/* Photo Check-ins */}
          <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50/80 border border-slate-200/80">
            <div>
              <h4 className="text-xs font-black text-slate-900">Bi-Weekly Photo Check-Ins</h4>
              <p className="text-[11px] text-slate-500 font-medium">
                Include transformation photo logs in routine reminders
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleFeatureToggle("photoCheckins", !featureFlags.photoCheckins)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                featureFlags.photoCheckins
                  ? "bg-lime-100 text-lime-900 border border-lime-300 font-black"
                  : "bg-white text-slate-500 border border-slate-200"
              }`}
            >
              {featureFlags.photoCheckins ? "Enabled" : "Disabled"}
            </button>
          </div>
        </div>
      </GlassCard>

      {/* 3. Data Export & Account Actions */}
      <GlassCard className="p-5 sm:p-6 bg-white border border-slate-200/90 shadow-2xs space-y-4">
        <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
          <div className="w-9 h-9 rounded-2xl bg-purple-50 text-purple-700 flex items-center justify-center">
            <Shield className="w-4 h-4 stroke-[2.5]" />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-900 tracking-tight">
              Account & Data Management
            </h3>
            <p className="text-[11px] text-slate-500 font-medium">
              Export fitness history or manage authenticated session
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <Button
            variant="secondary"
            onClick={() => {
              haptics.tick();
              onOpenCopyHistory();
            }}
            className="flex items-center justify-center gap-2 text-xs font-bold py-2.5 min-h-[44px] border border-slate-200"
          >
            <Copy className="w-4 h-4 text-purple-600" />
            <span>Copy All History (Export)</span>
          </Button>

          <Button
            variant="destructive"
            onClick={() => {
              haptics.warning();
              setShowLogoutConfirm(true);
            }}
            className="flex items-center justify-center gap-2 text-xs font-black py-2.5 min-h-[44px] bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200"
          >
            <LogOut className="w-4 h-4 text-rose-600" />
            <span>Sign Out</span>
          </Button>
        </div>
      </GlassCard>

      {/* Sign Out Confirmation Modal */}
      <AnimatePresence>
        {showLogoutConfirm && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowLogoutConfirm(false)}
              className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="relative w-full max-w-sm bg-white border border-slate-200 rounded-3xl p-5 shadow-2xl z-10 space-y-4"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5 stroke-[2.5]" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">
                    Sign Out of FitTogether?
                  </h3>
                  <p className="text-xs text-slate-500">
                    Your local session token will be cleared.
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <Button
                  variant="secondary"
                  onClick={() => setShowLogoutConfirm(false)}
                  className="text-xs font-bold"
                >
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  onClick={() => {
                    setShowLogoutConfirm(false);
                    onLogout();
                  }}
                  className="text-xs font-black bg-rose-600 text-white hover:bg-rose-700"
                >
                  Confirm Sign Out
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
