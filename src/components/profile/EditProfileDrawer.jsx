import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "motion/react";
import {
  X,
  Check,
  User,
  Activity,
  Target,
  Dumbbell,
  UtensilsCrossed,
  Droplets,
  Moon,
  Sparkles,
  AlertCircle,
  Save,
} from "lucide-react";
import { Button } from "../ui/Button";
import { haptics } from "../../motion/Haptics";

const GOAL_OPTIONS = [
  { id: "fat_loss", label: "Fat Loss", icon: "⚡" },
  { id: "muscle_gain", label: "Muscle Gain", icon: "💪" },
  { id: "maintenance", label: "Maintenance", icon: "🌿" },
  { id: "strength", label: "Strength & Power", icon: "🏋️" },
  { id: "endurance", label: "Endurance", icon: "🏃" },
  { id: "overall_fitness", label: "Overall Fitness", icon: "✨" },
];

const EXPERIENCE_OPTIONS = [
  { id: "beginner", label: "Beginner (< 1 yr)" },
  { id: "intermediate", label: "Intermediate (1–3 yrs)" },
  { id: "advanced", label: "Advanced (3+ yrs)" },
];

const ACTIVITY_OPTIONS = [
  { id: "sedentary", label: "Sedentary", desc: "Desk job, little exercise" },
  { id: "light", label: "Lightly Active", desc: "1–2 days workout/week" },
  { id: "moderate", label: "Moderate", desc: "3–4 days workout/week" },
  { id: "active", label: "Very Active", desc: "5–6 days workout/week" },
  { id: "very_active", label: "Athlete", desc: "Intense daily training" },
];

const DIET_OPTIONS = [
  { id: "non_vegetarian", label: "Non-Vegetarian", icon: "🍗" },
  { id: "vegetarian", label: "Vegetarian", icon: "🥗" },
  { id: "vegan", label: "100% Vegan", icon: "🌱" },
  { id: "eggetarian", label: "Eggetarian", icon: "🥚" },
  { id: "custom", label: "Custom Diet", icon: "🍱" },
];

const LOCATION_OPTIONS = [
  { id: "gym", label: "Commercial Gym", icon: "🏋️" },
  { id: "home", label: "Home Gym", icon: "🏠" },
  { id: "both", label: "Both Environments", icon: "⚡" },
];

export const EditProfileDrawer = ({
  open,
  onClose,
  user,
  profile,
  onSave,
  isSaving = false,
}) => {
  const [activeTab, setActiveTab] = useState("identity"); // 'identity' | 'body' | 'training' | 'targets'

  const [form, setForm] = useState({
    name: "",
    bio: "",
    timezone: "Asia/Kolkata",
    age: 25,
    gender: "male",
    height: 175,
    currentWeight: 70,
    targetWeight: 68,
    fitnessGoal: "maintenance",
    activityLevel: "moderate",
    experienceLevel: "intermediate",
    workoutPreferences: {
      location: "both",
      daysPerWeek: "4",
    },
    dietPreference: "non_vegetarian",
    targets: {
      calories: 2200,
      protein: 140,
      carbs: 250,
      fats: 60,
      waterMl: 3000,
      sleepHours: 8,
    },
  });

  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    if (user || profile) {
      setForm({
        name: user?.name || "",
        bio: profile?.bio || "",
        timezone: user?.timezone || "Asia/Kolkata",
        age: profile?.age || 25,
        gender: profile?.gender || "male",
        height: profile?.height || 175,
        currentWeight: profile?.currentWeight || 70,
        targetWeight: profile?.targetWeight || 68,
        fitnessGoal: profile?.fitnessGoal || "maintenance",
        activityLevel: profile?.activityLevel || "moderate",
        experienceLevel: profile?.experienceLevel || "intermediate",
        workoutPreferences: {
          location: profile?.workoutPreferences?.location || "both",
          daysPerWeek: profile?.workoutPreferences?.daysPerWeek || "4",
        },
        dietPreference: profile?.dietPreference || "non_vegetarian",
        targets: {
          calories: profile?.targets?.calories || 2200,
          protein: profile?.targets?.protein || 140,
          carbs: profile?.targets?.carbs || 250,
          fats: profile?.targets?.fats || 60,
          waterMl: profile?.targets?.waterMl || 3000,
          sleepHours: profile?.targets?.sleepHours || 8,
        },
      });
      setHasChanges(false);
    }
  }, [user, profile, open]);

  const handleChange = (field, val) => {
    setForm((prev) => ({ ...prev, [field]: val }));
    setHasChanges(true);
  };

  const handleTargetChange = (subfield, val) => {
    setForm((prev) => ({
      ...prev,
      targets: { ...prev.targets, [subfield]: Number(val) },
    }));
    setHasChanges(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    haptics.selection();
    onSave(form);
  };

  if (!open) return null;

  const drawerContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Edit Fitness Profile"
      className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-hidden"
    >
      <motion.div
        initial={{ y: "100%", opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: "100%", opacity: 0 }}
        transition={{ type: "spring", damping: 28, stiffness: 300 }}
        className="w-full max-w-xl bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200 flex flex-col max-h-[90vh] sm:max-h-[85vh] overflow-hidden"
      >
        {/* Drawer Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between shrink-0 bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-lime-100 text-lime-800 flex items-center justify-center font-bold">
              <Sparkles className="w-4 h-4 stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-black text-slate-900 tracking-tight">
                  Edit Fitness Profile
                </h3>
                {hasChanges && (
                  <span className="w-2 h-2 rounded-full bg-lime-500 animate-pulse" />
                )}
              </div>
              <p className="text-[11px] text-slate-500 font-medium">
                Keep your biometric data & daily targets calibrated
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-slate-200/80 hover:bg-slate-300 text-slate-600 flex items-center justify-center cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Section Tabs Switcher */}
        <div className="px-4 pt-3 pb-2 border-b border-slate-100 bg-white shrink-0 overflow-x-auto scrollbar-none">
          <div className="flex items-center gap-1.5 min-w-max pb-0.5">
            {[
              { id: "identity", label: "Identity & Bio", icon: User },
              { id: "body", label: "Body & Goals", icon: Target },
              { id: "training", label: "Training & Diet", icon: Dumbbell },
              { id: "targets", label: "Daily Targets", icon: Sparkles },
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
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                    active
                      ? "bg-slate-900 text-white shadow-xs"
                      : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Tab Forms Body (Scrollable) */}
        <form
          id="edit-profile-form"
          onSubmit={handleSubmit}
          className="p-4 sm:p-6 overflow-y-auto space-y-4 flex-1 overscroll-contain"
        >
          {/* TAB 1: Identity & Bio */}
          {activeTab === "identity" && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Full Athlete Name
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => handleChange("name", e.target.value)}
                  placeholder="e.g. Alex Turner"
                  className="w-full min-h-[44px] px-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-slate-900 font-bold text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-lime-400"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-bold text-slate-700">
                    Athlete Bio / Fitness Motto
                  </label>
                  <span className="text-[10px] text-slate-400 font-bold">
                    {form.bio?.length || 0}/250
                  </span>
                </div>
                <textarea
                  rows={3}
                  maxLength={250}
                  value={form.bio}
                  onChange={(e) => handleChange("bio", e.target.value)}
                  placeholder="e.g. Building strength, consistency, and functional endurance."
                  className="w-full p-3 rounded-2xl bg-slate-50 border border-slate-200 text-slate-900 text-xs font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-lime-400 leading-relaxed"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Gender</label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {["male", "female"].map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => handleChange("gender", g)}
                        className={`py-2 rounded-xl text-xs font-bold capitalize transition-all cursor-pointer ${
                          form.gender === g
                            ? "bg-purple-100 text-purple-900 border border-purple-300 font-black shadow-xs"
                            : "bg-slate-50 text-slate-600 border border-slate-200"
                        }`}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Age</label>
                  <input
                    type="number"
                    min={12}
                    max={100}
                    value={form.age}
                    onChange={(e) => handleChange("age", Number(e.target.value))}
                    className="w-full min-h-[44px] px-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-slate-900 font-bold text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-lime-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Timezone (for accurate habit resets)
                </label>
                <select
                  value={form.timezone}
                  onChange={(e) => handleChange("timezone", e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-slate-900 font-bold text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-lime-400 cursor-pointer"
                >
                  <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                  <option value="America/New_York">America/New_York (EST)</option>
                  <option value="America/Los_Angeles">America/Los_Angeles (PST)</option>
                  <option value="America/Chicago">America/Chicago (CST)</option>
                  <option value="Europe/London">Europe/London (GMT/BST)</option>
                  <option value="Europe/Berlin">Europe/Berlin (CET)</option>
                  <option value="Asia/Dubai">Asia/Dubai (GST)</option>
                  <option value="Asia/Singapore">Asia/Singapore (SGT)</option>
                  <option value="Australia/Sydney">Australia/Sydney (AEST)</option>
                </select>
              </div>
            </div>
          )}

          {/* TAB 2: Body & Goals */}
          {activeTab === "body" && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Height (cm)
                  </label>
                  <input
                    type="number"
                    min={60}
                    max={250}
                    value={form.height}
                    onChange={(e) => handleChange("height", Number(e.target.value))}
                    className="w-full min-h-[44px] px-3 rounded-2xl bg-slate-50 border border-slate-200 text-slate-900 font-bold text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-lime-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Weight (kg)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min={30}
                    max={300}
                    value={form.currentWeight}
                    onChange={(e) => handleChange("currentWeight", Number(e.target.value))}
                    className="w-full min-h-[44px] px-3 rounded-2xl bg-slate-50 border border-slate-200 text-slate-900 font-bold text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-lime-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Target (kg)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min={30}
                    max={300}
                    value={form.targetWeight}
                    onChange={(e) => handleChange("targetWeight", Number(e.target.value))}
                    className="w-full min-h-[44px] px-3 rounded-2xl bg-slate-50 border border-slate-200 text-slate-900 font-bold text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-lime-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Primary Fitness Goal
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {GOAL_OPTIONS.map((g) => {
                    const active = form.fitnessGoal === g.id;
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => handleChange("fitnessGoal", g.id)}
                        className={`p-2.5 rounded-2xl text-xs font-bold transition-all text-left flex items-center gap-2 cursor-pointer ${
                          active
                            ? "bg-purple-100 text-purple-900 border border-purple-300 font-black shadow-xs"
                            : "bg-slate-50 text-slate-700 border border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        <span className="text-base">{g.icon}</span>
                        <span className="truncate">{g.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Experience Level
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {EXPERIENCE_OPTIONS.map((exp) => {
                    const active = form.experienceLevel === exp.id;
                    return (
                      <button
                        key={exp.id}
                        type="button"
                        onClick={() => handleChange("experienceLevel", exp.id)}
                        className={`p-2.5 rounded-2xl text-[11px] font-bold text-center transition-all cursor-pointer ${
                          active
                            ? "bg-indigo-100 text-indigo-900 border border-indigo-300 font-black shadow-xs"
                            : "bg-slate-50 text-slate-600 border border-slate-200"
                        }`}
                      >
                        {exp.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Activity Baseline
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {ACTIVITY_OPTIONS.map((act) => {
                    const active = form.activityLevel === act.id;
                    return (
                      <button
                        key={act.id}
                        type="button"
                        onClick={() => handleChange("activityLevel", act.id)}
                        className={`p-2.5 rounded-2xl text-left transition-all cursor-pointer ${
                          active
                            ? "bg-lime-100 text-lime-900 border border-lime-300 font-black shadow-xs"
                            : "bg-slate-50 text-slate-700 border border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        <span className="text-xs font-black block">{act.label}</span>
                        <span className="text-[10px] text-slate-500 font-normal">{act.desc}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: Training & Diet */}
          {activeTab === "training" && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Workout Environment
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {LOCATION_OPTIONS.map((loc) => {
                    const active = form.workoutPreferences?.location === loc.id;
                    return (
                      <button
                        key={loc.id}
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            workoutPreferences: {
                              ...prev.workoutPreferences,
                              location: loc.id,
                            },
                          }))
                        }
                        className={`p-3 rounded-2xl text-center text-xs font-bold transition-all cursor-pointer ${
                          active
                            ? "bg-indigo-100 text-indigo-900 border border-indigo-300 font-black shadow-xs"
                            : "bg-slate-50 text-slate-600 border border-slate-200"
                        }`}
                      >
                        <span className="text-base block mb-0.5">{loc.icon}</span>
                        <span>{loc.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Diet & Nutrition Preference
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {DIET_OPTIONS.map((diet) => {
                    const active = form.dietPreference === diet.id;
                    return (
                      <button
                        key={diet.id}
                        type="button"
                        onClick={() => handleChange("dietPreference", diet.id)}
                        className={`p-2.5 rounded-2xl text-xs font-bold text-left flex items-center gap-2 transition-all cursor-pointer ${
                          active
                            ? "bg-lime-100 text-lime-900 border border-lime-300 font-black shadow-xs"
                            : "bg-slate-50 text-slate-700 border border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        <span className="text-base">{diet.icon}</span>
                        <span className="truncate">{diet.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: Daily Targets */}
          {activeTab === "targets" && (
            <div className="space-y-4">
              <p className="text-xs text-slate-500 leading-relaxed">
                Customize your daily calorie, macronutrient, hydration, and recovery targets:
              </p>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Daily Calories (kcal)
                  </label>
                  <input
                    type="number"
                    value={form.targets.calories}
                    onChange={(e) => handleTargetChange("calories", e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-lime-700 font-black text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-lime-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Protein Target (g)
                  </label>
                  <input
                    type="number"
                    value={form.targets.protein}
                    onChange={(e) => handleTargetChange("protein", e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-purple-700 font-black text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Carbs Target (g)
                  </label>
                  <input
                    type="number"
                    value={form.targets.carbs}
                    onChange={(e) => handleTargetChange("carbs", e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-amber-600 font-black text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Fats Target (g)
                  </label>
                  <input
                    type="number"
                    value={form.targets.fats}
                    onChange={(e) => handleTargetChange("fats", e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-rose-600 font-black text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Daily Water (ml)
                  </label>
                  <input
                    type="number"
                    step={100}
                    value={form.targets.waterMl}
                    onChange={(e) => handleTargetChange("waterMl", e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-cyan-600 font-black text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-cyan-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Sleep Target (Hours)
                  </label>
                  <input
                    type="number"
                    step={0.5}
                    min={4}
                    max={14}
                    value={form.targets.sleepHours}
                    onChange={(e) => handleTargetChange("sleepHours", e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-indigo-600 font-black text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  />
                </div>
              </div>
            </div>
          )}

        </form>

        {/* Drawer Actions Footer - Pinned outside scrollable form, always visible */}
        <div className="p-3.5 sm:p-4 border-t border-slate-100 bg-white shrink-0 flex items-center justify-end gap-2.5 z-20 shadow-[0_-4px_16px_rgba(0,0,0,0.04)]">
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            className="text-xs font-bold min-h-[44px] px-4 cursor-pointer"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="edit-profile-form"
            variant="primary"
            isLoading={isSaving}
            className="text-xs font-black min-h-[44px] px-5 shadow-sm cursor-pointer"
          >
            <Save className="w-4 h-4 mr-1.5" />
            Save Changes
          </Button>
        </div>
      </motion.div>
    </div>
  );

  return typeof document !== "undefined"
    ? createPortal(drawerContent, document.body)
    : null;
};
