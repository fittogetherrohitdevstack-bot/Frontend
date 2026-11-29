import React, { useState, useEffect, useMemo, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { authApi } from "../../api/endpoints";
import { PRESET_AVATARS } from "../../utils/avatars";
import { Button } from "../ui/Button";
import { GlassCard } from "../ui/GlassCard";
import { haptics } from "../../motion/Haptics";
import confetti from "canvas-confetti";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowRight,
  ArrowLeft,
  Check,
  Eye,
  EyeOff,
  Sparkles,
  Flame,
  Zap,
  Dumbbell,
  Heart,
  Trophy,
  Scale,
  Ruler,
  Calendar,
  Clock,
  MapPin,
  UtensilsCrossed,
  ShieldCheck,
  AlertCircle,
  RotateCcw,
  User,
  Activity,
  CheckCircle2,
} from "lucide-react";

const DRAFT_STORAGE_KEY = "ft_onboarding_draft_v1";

// 7 Fitness Goals
const FITNESS_GOALS = [
  {
    id: "muscle_gain",
    label: "Build Muscle",
    desc: "Hypertrophy, strength & lean muscle mass",
    icon: Dumbbell,
    color: "from-violet-500 to-indigo-600",
    borderActive: "border-purple-500 ring-2 ring-purple-500/30 bg-purple-50/70",
  },
  {
    id: "fat_loss",
    label: "Lose Weight",
    desc: "Targeted calorie deficit & sustainable fat loss",
    icon: Flame,
    color: "from-orange-500 to-rose-600",
    borderActive: "border-rose-500 ring-2 ring-rose-500/30 bg-rose-50/70",
  },
  {
    id: "weight_gain",
    label: "Gain Weight",
    desc: "Healthy caloric surplus & mass building",
    icon: Scale,
    color: "from-amber-400 to-orange-500",
    borderActive: "border-amber-500 ring-2 ring-amber-500/30 bg-amber-50/70",
  },
  {
    id: "strength",
    label: "Improve Strength",
    desc: "Heavy lifting power, PRs & progressive overload",
    icon: Zap,
    color: "from-yellow-400 to-amber-600",
    borderActive: "border-yellow-500 ring-2 ring-yellow-500/30 bg-yellow-50/70",
  },
  {
    id: "endurance",
    label: "Improve Endurance",
    desc: "Stamina, cardiovascular fitness & lung capacity",
    icon: Heart,
    color: "from-rose-500 to-pink-600",
    borderActive: "border-pink-500 ring-2 ring-pink-500/30 bg-pink-50/70",
  },
  {
    id: "general_fitness",
    label: "Stay Fit & Healthy",
    desc: "Daily mobility, energy levels & healthy longevity",
    icon: Sparkles,
    color: "from-lime-400 to-emerald-500",
    borderActive: "border-lime-500 ring-2 ring-lime-500/30 bg-lime-50/70",
  },
  {
    id: "overall_fitness",
    label: "Overall Fitness",
    desc: "Balanced body composition, nutrition & habits",
    icon: Trophy,
    color: "from-cyan-400 to-blue-600",
    borderActive: "border-cyan-500 ring-2 ring-cyan-500/30 bg-cyan-50/70",
  },
];

// Experience Levels
const EXPERIENCE_LEVELS = [
  {
    id: "beginner",
    title: "Beginner",
    subtitle: "Just getting started",
    description: "Learning fundamental exercises, building form and forming a consistent routine.",
    badgeColor: "bg-emerald-100 text-emerald-800 border-emerald-200",
  },
  {
    id: "intermediate",
    title: "Intermediate",
    subtitle: "I work out regularly",
    description: "Familiar with lifting splits, tracking progressive overload, and gym equipment.",
    badgeColor: "bg-purple-100 text-purple-800 border-purple-200",
  },
  {
    id: "advanced",
    title: "Advanced",
    subtitle: "Consistent training experience",
    description: "Years of dedicated training with deep understanding of periodization and technique.",
    badgeColor: "bg-amber-100 text-amber-800 border-amber-200",
  },
];

// Equipment options
const EQUIPMENT_OPTIONS = [
  "Dumbbells",
  "Barbell & Plates",
  "Resistance Bands",
  "Pull-up Bar",
  "Kettlebells",
  "Bench",
  "Cable Machine",
  "Bodyweight Only",
];

// Food Restrictions
const FOOD_RESTRICTIONS = [
  "Dairy-Free",
  "Gluten-Free",
  "Nut-Free",
  "Egg-Free",
  "Soy-Free",
  "Shellfish-Free",
  "Low Carb",
  "Halal",
];

const INITIAL_FORM = {
  // Step 1: Identity
  name: "",
  age: "",
  gender: "prefer_not_to_say",
  avatarId: "flame",

  // Step 2: Body Details
  weightUnit: "kg",
  heightUnit: "cm",
  currentWeight: "",
  targetWeight: "",
  height: "",

  // Step 3: Fitness Goals
  fitnessGoals: ["maintenance"],

  // Step 4: Experience
  experienceLevel: "beginner",

  // Step 5: Workout Preferences
  workoutLocation: "both",
  workoutDaysPerWeek: "4",
  workoutDuration: "45-60",
  availableEquipment: ["Dumbbells", "Resistance Bands"],

  // Step 6: Nutrition Preferences
  dietaryPreference: "non_vegetarian",
  nutritionGoal: "maintenance",
  foodRestrictions: [],

  // Step 7: Account Credentials (never saved to draft)
  email: "",
  password: "",
  confirmPassword: "",
  termsAccepted: false,
};

export const FitnessRegistrationOnboarding = ({ onSwitchToLogin, initialInviteCode = null }) => {
  const { register } = useAuth();
  const navigate = useNavigate();

  // Wizard Step:
  // 0: Intro, 1: Identity, 2: Body, 3: Goals, 4: Experience, 5: Workout, 6: Nutrition, 7: Account, 8: Welcome Screen
  const [step, setStep] = useState(0);
  const [formData, setFormData] = useState(() => {
    try {
      const saved = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === "object") {
          // Never restore credentials from draft
          return {
            ...INITIAL_FORM,
            ...parsed,
            email: "",
            password: "",
            confirmPassword: "",
            termsAccepted: false,
          };
        }
      }
    } catch (e) {
      // Ignore localStorage parse errors
    }
    return INITIAL_FORM;
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [emailStatus, setEmailStatus] = useState({ checking: false, available: null, message: "" });
  const [hasDraftRestored, setHasDraftRestored] = useState(false);

  // Autosave non-sensitive inputs to draft
  useEffect(() => {
    try {
      const nonSensitive = { ...formData };
      delete nonSensitive.email;
      delete nonSensitive.password;
      delete nonSensitive.confirmPassword;
      delete nonSensitive.termsAccepted;
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(nonSensitive));
    } catch (e) {
      // Ignore
    }
  }, [formData]);

  // Debounced email availability check
  const checkEmailTimeoutRef = useRef(null);
  const handleEmailChange = (val) => {
    setFormData((prev) => ({ ...prev, email: val }));
    setEmailStatus({ checking: false, available: null, message: "" });

    if (checkEmailTimeoutRef.current) {
      clearTimeout(checkEmailTimeoutRef.current);
    }

    const trimmed = val.trim().toLowerCase();
    if (!trimmed || !/^\S+@\S+\.\S+$/.test(trimmed)) {
      return;
    }

    checkEmailTimeoutRef.current = setTimeout(async () => {
      try {
        setEmailStatus({ checking: true, available: null, message: "" });
        const res = await authApi.checkEmail({ email: trimmed });
        const isAvail = res.data?.data?.available;
        setEmailStatus({
          checking: false,
          available: isAvail,
          message: isAvail ? "Email is available" : "An account with this email already exists",
        });
      } catch (err) {
        setEmailStatus({ checking: false, available: null, message: "" });
      }
    }, 500);
  };

  // Password strength calculation
  const passwordStrength = useMemo(() => {
    const pw = formData.password || "";
    if (!pw) return { score: 0, label: "", color: "bg-slate-200" };

    let score = 0;
    if (pw.length >= 6) score += 1;
    if (pw.length >= 8) score += 1;
    if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score += 1;
    if (/\d/.test(pw) || /[^A-Za-z0-9]/.test(pw)) score += 1;

    switch (score) {
      case 1:
        return { score: 1, label: "Weak", color: "bg-rose-500", textColor: "text-rose-600" };
      case 2:
        return { score: 2, label: "Fair", color: "bg-amber-500", textColor: "text-amber-600" };
      case 3:
        return { score: 3, label: "Good", color: "bg-purple-600", textColor: "text-purple-600" };
      case 4:
        return { score: 4, label: "Strong", color: "bg-emerald-500", textColor: "text-emerald-600" };
      default:
        return { score: 0, label: "Too short", color: "bg-rose-400", textColor: "text-rose-500" };
    }
  }, [formData.password]);

  // Profile completion estimate
  const profileCompletionPercent = useMemo(() => {
    let filled = 1; // Name is filled by step 1
    const total = 7;
    if (formData.currentWeight || formData.height) filled += 1;
    if (formData.fitnessGoals && formData.fitnessGoals.length > 0) filled += 1;
    if (formData.experienceLevel) filled += 1;
    if (formData.workoutLocation && formData.workoutDaysPerWeek) filled += 1;
    if (formData.dietaryPreference) filled += 1;
    if (formData.avatarId) filled += 1;
    return Math.round((filled / total) * 100);
  }, [formData]);

  // Navigation handlers
  const handleNext = () => {
    haptics.tick();
    setSubmitError("");
    setStep((prev) => Math.min(8, prev + 1));
  };

  const handleBack = () => {
    haptics.tick();
    setSubmitError("");
    setStep((prev) => Math.max(0, prev - 1));
  };

  const handleSkip = () => {
    haptics.tick();
    setSubmitError("");
    setStep((prev) => Math.min(8, prev + 1));
  };

  // Final Registration Submission
  const handleFinalSubmit = async (e) => {
    e.preventDefault();
    setSubmitError("");

    if (!formData.name.trim()) {
      setSubmitError("Please provide your name.");
      setStep(1);
      return;
    }

    if (!formData.email.trim() || !/^\S+@\S+\.\S+$/.test(formData.email.trim())) {
      setSubmitError("Please enter a valid email address.");
      return;
    }

    if (emailStatus.available === false) {
      setSubmitError("This email address is already in use. Please sign in instead.");
      return;
    }

    if (!formData.password || formData.password.length < 6) {
      setSubmitError("Password must be at least 6 characters.");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setSubmitError("Passwords do not match. Please re-check.");
      return;
    }

    if (!formData.termsAccepted) {
      setSubmitError("Please agree to the Terms of Service & Privacy Policy to continue.");
      return;
    }

    setIsSubmitting(true);

    try {
      // Normalize units to metric (cm / kg) for backend calculation if user toggled imperial
      let heightCm = formData.height ? Number(formData.height) : null;
      if (heightCm && formData.heightUnit === "ft") {
        // e.g. 5.9 ft -> ~180 cm
        heightCm = Math.round(heightCm * 30.48);
      }

      let weightKg = formData.currentWeight ? Number(formData.currentWeight) : null;
      if (weightKg && formData.weightUnit === "lbs") {
        weightKg = Math.round(weightKg * 0.45359237);
      }

      let targetKg = formData.targetWeight ? Number(formData.targetWeight) : null;
      if (targetKg && formData.weightUnit === "lbs") {
        targetKg = Math.round(targetKg * 0.45359237);
      }

      const primaryGoal =
        formData.fitnessGoals && formData.fitnessGoals.length > 0
          ? formData.fitnessGoals[0]
          : "maintenance";

      const payload = {
        name: formData.name.trim(),
        email: formData.email.trim().toLowerCase(),
        password: formData.password,
        age: formData.age ? Number(formData.age) : null,
        gender: formData.gender || "prefer_not_to_say",
        height: heightCm,
        currentWeight: weightKg,
        targetWeight: targetKg,
        fitnessGoal: primaryGoal,
        fitnessGoals: formData.fitnessGoals,
        experienceLevel: formData.experienceLevel,
        workoutPreferences: {
          location: formData.workoutLocation,
          daysPerWeek: formData.workoutDaysPerWeek,
          duration: formData.workoutDuration,
          equipment: formData.availableEquipment,
        },
        dietPreference: formData.dietaryPreference,
        nutritionGoal: formData.nutritionGoal,
        allergies: formData.foodRestrictions,
        avatarId: formData.avatarId,
        inviteCode: initialInviteCode || undefined,
        needsOnboarding: false,
      };

      await register(payload);

      // Clear draft on successful account registration
      try {
        localStorage.removeItem(DRAFT_STORAGE_KEY);
      } catch (e) {
        // Ignore
      }

      // Celebrate and show Welcome completion step
      confetti({
        particleCount: 120,
        spread: 90,
        colors: ["#84CC16", "#7C3AED", "#06B6D4", "#EA580C", "#FFD700"],
        origin: { y: 0.5 },
      });
      haptics.goal();
      setStep(8);
    } catch (err) {
      setSubmitError(
        err.response?.data?.message ||
          (!err.response
            ? "Cannot reach server. Please ensure the backend is running."
            : "Registration failed. Please check your inputs.")
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedAvatarObj = PRESET_AVATARS.find((a) => a.id === formData.avatarId) || PRESET_AVATARS[0];
  const AvatarIcon = selectedAvatarObj.Icon;

  return (
    <div className="min-h-screen bg-[#F4F6FB] text-slate-900 flex flex-col justify-center items-center px-3 sm:px-4 py-6 sm:py-10 relative overflow-hidden selection:bg-lime-500 selection:text-white">
      {/* Background Ambient Mesh Blobs */}
      <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-purple-200/35 blur-[120px] pointer-events-none animate-blob-1" />
      <div className="absolute top-1/3 -right-32 w-[28rem] h-[28rem] rounded-full bg-lime-200/35 blur-[130px] pointer-events-none animate-blob-2" />
      <div className="absolute -bottom-32 left-1/4 w-80 h-80 rounded-full bg-cyan-200/30 blur-[120px] pointer-events-none animate-blob-3" />

      <div className="max-w-xl w-full relative z-10 space-y-4 sm:space-y-6">
        {/* Top Header & Step Progress Indicator (Visible from Step 1 to 7) */}
        {step >= 1 && step <= 7 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={handleBack}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 transition-all cursor-pointer min-h-[40px]"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>

              <span className="text-[11px] font-black uppercase tracking-wider text-purple-800 bg-purple-100/90 border border-purple-200 px-3 py-1 rounded-full">
                Step {step} of 7
              </span>

              {/* Skip option for optional steps */}
              {[2, 4, 5, 6].includes(step) ? (
                <button
                  type="button"
                  onClick={handleSkip}
                  className="text-xs font-bold text-slate-400 hover:text-purple-700 px-2.5 py-1.5 rounded-xl transition-colors cursor-pointer min-h-[40px]"
                >
                  Skip for now
                </button>
              ) : (
                <div className="w-16" />
              )}
            </div>

            {/* Smooth Animated Progress Bar */}
            <div className="w-full h-2 rounded-full bg-slate-200/80 overflow-hidden p-0.5">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${(step / 7) * 100}%` }}
                transition={{ duration: 0.35, ease: "easeOut" }}
                className="h-full rounded-full bg-gradient-to-r from-lime-500 via-emerald-500 to-purple-600 shadow-xs"
              />
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* STEP 0: INTRO SCREEN */}
        {/* ============================================================== */}
        <AnimatePresence mode="wait">
          {step === 0 && (
            <motion.div
              key="step0"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.25 }}
            >
              <GlassCard glow="lime" className="p-6 sm:p-10 bg-white/95 border-slate-200 shadow-xl text-center space-y-6">
                {/* Logo & Animated Hero Visual */}
                <div className="space-y-4">
                  <div className="relative inline-flex items-center justify-center">
                    <div className="w-20 h-20 rounded-3xl bg-slate-900 flex items-center justify-center p-3.5 shadow-xl shadow-slate-900/20 ring-1 ring-slate-800/40">
                      <img
                        src="/apple-touch-icon.png"
                        alt="FitTogether"
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <span className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-lime-400 text-slate-950 flex items-center justify-center font-black text-xs shadow-md animate-pulse">
                      ✨
                    </span>
                  </div>

                  <div>
                    <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                      Your Fitness Journey Starts Here.
                    </h1>
                    <p className="text-sm sm:text-base text-slate-500 max-w-md mx-auto mt-2 font-medium leading-relaxed">
                      Let's build your personal fitness identity, calculate your targets, and unlock squad workouts.
                    </p>
                  </div>
                </div>

                {/* 3 Interactive Highlight Pills */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 text-left">
                  <div className="p-3.5 rounded-2xl bg-purple-50/70 border border-purple-200/80 space-y-1">
                    <div className="flex items-center gap-2 text-purple-700 font-extrabold text-xs">
                      <Dumbbell className="w-4 h-4" />
                      <span>Strength & Workouts</span>
                    </div>
                    <p className="text-[11px] text-slate-500 leading-snug">
                      Overload tracking, PR curves & 14-muscle anatomy map.
                    </p>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-lime-50/70 border border-lime-200/80 space-y-1">
                    <div className="flex items-center gap-2 text-lime-800 font-extrabold text-xs">
                      <UtensilsCrossed className="w-4 h-4" />
                      <span>Smart Nutrition</span>
                    </div>
                    <p className="text-[11px] text-slate-500 leading-snug">
                      Mifflin-St Jeor TDEE math & 1-tap AI meal logging.
                    </p>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-cyan-50/70 border border-cyan-200/80 space-y-1">
                    <div className="flex items-center gap-2 text-cyan-800 font-extrabold text-xs">
                      <Flame className="w-4 h-4" />
                      <span>Squad Consistency</span>
                    </div>
                    <p className="text-[11px] text-slate-500 leading-snug">
                      52-week activity heatmap, streaks & peer accountability.
                    </p>
                  </div>
                </div>

                {/* Primary CTA */}
                <div className="pt-2 space-y-3">
                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    onClick={handleNext}
                    className="w-full min-h-[52px] font-black text-sm sm:text-base shadow-lg shadow-purple-600/20 cursor-pointer justify-center"
                  >
                    <span>Let's Get Started</span>
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>

                  <p className="text-xs text-slate-500 font-medium">
                    Already have an account?{" "}
                    <button
                      type="button"
                      onClick={onSwitchToLogin}
                      className="text-purple-700 font-extrabold hover:underline cursor-pointer"
                    >
                      Sign In
                    </button>
                  </p>
                </div>
              </GlassCard>
            </motion.div>
          )}

          {/* ============================================================== */}
          {/* STEP 1: PERSONAL IDENTITY */}
          {/* ============================================================== */}
          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.22 }}
            >
              <GlassCard glow="lime" className="p-5 sm:p-8 bg-white/95 border-slate-200 shadow-xl space-y-5">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-purple-700 bg-purple-100 px-2.5 py-0.5 rounded-full">
                    Step 1 · Identity
                  </span>
                  <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mt-1.5">
                    What should we call you?
                  </h2>
                  <p className="text-xs text-slate-500">
                    Your name will be visible to your workout partners and squad leaderboard.
                  </p>
                </div>

                {/* Name Input */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider">
                    Full Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    autoFocus
                    placeholder="e.g. Alex Rivera"
                    value={formData.name}
                    onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value }))}
                    className="w-full min-h-[50px] px-4 rounded-2xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-purple-500 focus:bg-white text-base font-semibold shadow-2xs transition-all"
                  />
                </div>

                {/* Avatar Selector Grid */}
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-extrabold text-slate-700 uppercase tracking-wider">
                      Choose Your Athletic Avatar
                    </label>
                    <span className="text-[11px] font-bold text-purple-700">
                      {selectedAvatarObj.label}
                    </span>
                  </div>

                  <div className="grid grid-cols-6 gap-2">
                    {PRESET_AVATARS.map((av) => {
                      const IconComp = av.Icon;
                      const isSelected = formData.avatarId === av.id;
                      return (
                        <button
                          key={av.id}
                          type="button"
                          onClick={() => {
                            haptics.selection();
                            setFormData((p) => ({ ...p, avatarId: av.id }));
                          }}
                          className={`aspect-square rounded-2xl flex items-center justify-center p-2 transition-all cursor-pointer relative ${
                            av.bgClass
                          } ${
                            isSelected
                              ? "ring-3 ring-purple-600 scale-105 shadow-md"
                              : "opacity-80 hover:opacity-100 hover:scale-102"
                          }`}
                        >
                          <IconComp className={`w-5 h-5 ${av.iconClass}`} />
                          {isSelected && (
                            <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-purple-600 text-white flex items-center justify-center text-[10px]">
                              ✓
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Age & Gender (Optional) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">
                      Age <span className="text-slate-400 font-normal">(optional)</span>
                    </label>
                    <input
                      type="number"
                      min={10}
                      max={120}
                      placeholder="e.g. 26"
                      value={formData.age}
                      onChange={(e) => setFormData((p) => ({ ...p, age: e.target.value }))}
                      className="w-full min-h-[46px] px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm font-semibold focus:outline-none focus:border-purple-500 focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">
                      Gender <span className="text-slate-400 font-normal">(optional)</span>
                    </label>
                    <select
                      value={formData.gender}
                      onChange={(e) => setFormData((p) => ({ ...p, gender: e.target.value }))}
                      className="w-full min-h-[46px] px-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm font-semibold focus:outline-none focus:border-purple-500 focus:bg-white"
                    >
                      <option value="prefer_not_to_say">Prefer not to say</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                </div>

                {/* Continue CTA */}
                <div className="pt-2">
                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    disabled={!formData.name.trim()}
                    onClick={handleNext}
                    className="w-full min-h-[50px] font-black text-sm shadow-md cursor-pointer justify-center"
                  >
                    <span>Continue to Body Details</span>
                    <ArrowRight className="w-4 h-4 ml-1.5" />
                  </Button>
                </div>
              </GlassCard>
            </motion.div>
          )}

          {/* ============================================================== */}
          {/* STEP 2: BODY DETAILS */}
          {/* ============================================================== */}
          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.22 }}
            >
              <GlassCard glow="lime" className="p-5 sm:p-8 bg-white/95 border-slate-200 shadow-xl space-y-5">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-purple-700 bg-purple-100 px-2.5 py-0.5 rounded-full">
                      Step 2 · Body Metrics
                    </span>
                    <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mt-1.5">
                      Your Body Baseline
                    </h2>
                    <p className="text-xs text-slate-500">
                      Used strictly to estimate basal calories & targets. Non-judgmental and 100% private.
                    </p>
                  </div>

                  {/* Unit Switcher */}
                  <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200 text-xs font-black">
                    <button
                      type="button"
                      onClick={() => {
                        haptics.tick();
                        setFormData((p) => ({ ...p, weightUnit: "kg", heightUnit: "cm" }));
                      }}
                      className={`px-2.5 py-1 rounded-lg transition-all ${
                        formData.weightUnit === "kg"
                          ? "bg-purple-600 text-white shadow-2xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      Metric (kg/cm)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        haptics.tick();
                        setFormData((p) => ({ ...p, weightUnit: "lbs", heightUnit: "ft" }));
                      }}
                      className={`px-2.5 py-1 rounded-lg transition-all ${
                        formData.weightUnit === "lbs"
                          ? "bg-purple-600 text-white shadow-2xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      Imperial (lbs/ft)
                    </button>
                  </div>
                </div>

                {/* Current Weight Slider + Input */}
                <div className="p-4 rounded-2xl bg-purple-50/50 border border-purple-200/80 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                      <Scale className="w-4 h-4 text-purple-600" /> Current Weight
                    </label>
                    <div className="flex items-baseline gap-1">
                      <input
                        type="number"
                        placeholder="70"
                        value={formData.currentWeight}
                        onChange={(e) => setFormData((p) => ({ ...p, currentWeight: e.target.value }))}
                        className="w-20 text-right min-h-[38px] px-2 rounded-lg bg-white border border-purple-200 text-slate-900 text-base font-black focus:outline-none"
                      />
                      <span className="text-xs font-bold text-purple-700">{formData.weightUnit}</span>
                    </div>
                  </div>

                  <input
                    type="range"
                    min={formData.weightUnit === "kg" ? 35 : 77}
                    max={formData.weightUnit === "kg" ? 180 : 400}
                    value={formData.currentWeight || (formData.weightUnit === "kg" ? 70 : 154)}
                    onChange={(e) => setFormData((p) => ({ ...p, currentWeight: e.target.value }))}
                    className="w-full accent-purple-600 cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] font-bold text-slate-400">
                    <span>{formData.weightUnit === "kg" ? "35 kg" : "77 lbs"}</span>
                    <span>{formData.weightUnit === "kg" ? "180 kg" : "400 lbs"}</span>
                  </div>
                </div>

                {/* Height Slider + Input */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                      <Ruler className="w-4 h-4 text-lime-600" /> Height
                    </label>
                    <div className="flex items-baseline gap-1">
                      <input
                        type="number"
                        step={formData.heightUnit === "ft" ? "0.1" : "1"}
                        placeholder={formData.heightUnit === "cm" ? "175" : "5.8"}
                        value={formData.height}
                        onChange={(e) => setFormData((p) => ({ ...p, height: e.target.value }))}
                        className="w-20 text-right min-h-[38px] px-2 rounded-lg bg-white border border-slate-300 text-slate-900 text-base font-black focus:outline-none"
                      />
                      <span className="text-xs font-bold text-slate-600">{formData.heightUnit}</span>
                    </div>
                  </div>

                  <input
                    type="range"
                    min={formData.heightUnit === "cm" ? 120 : 4.0}
                    max={formData.heightUnit === "cm" ? 220 : 7.3}
                    step={formData.heightUnit === "ft" ? 0.05 : 1}
                    value={formData.height || (formData.heightUnit === "cm" ? 175 : 5.8)}
                    onChange={(e) => setFormData((p) => ({ ...p, height: e.target.value }))}
                    className="w-full accent-lime-600 cursor-pointer"
                  />
                </div>

                {/* Target Weight (Optional) */}
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                  <div className="space-y-0.5">
                    <label className="text-xs font-bold text-slate-700 block">
                      Target Goal Weight <span className="text-slate-400 font-normal">(optional)</span>
                    </label>
                    <span className="text-[11px] text-slate-500">Desired bodyweight destination</span>
                  </div>
                  <div className="flex items-baseline gap-1">
                    <input
                      type="number"
                      placeholder="68"
                      value={formData.targetWeight}
                      onChange={(e) => setFormData((p) => ({ ...p, targetWeight: e.target.value }))}
                      className="w-20 text-right min-h-[38px] px-2 rounded-lg bg-white border border-slate-300 text-slate-900 text-base font-black focus:outline-none"
                    />
                    <span className="text-xs font-bold text-slate-600">{formData.weightUnit}</span>
                  </div>
                </div>

                {/* Navigation CTAs */}
                <div className="flex items-center gap-3 pt-2">
                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    onClick={handleNext}
                    className="flex-1 min-h-[50px] font-black text-sm shadow-md cursor-pointer justify-center"
                  >
                    <span>Continue to Fitness Goals</span>
                    <ArrowRight className="w-4 h-4 ml-1.5" />
                  </Button>
                </div>
              </GlassCard>
            </motion.div>
          )}

          {/* ============================================================== */}
          {/* STEP 3: FITNESS GOALS */}
          {/* ============================================================== */}
          {step === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.22 }}
            >
              <GlassCard glow="lime" className="p-5 sm:p-8 bg-white/95 border-slate-200 shadow-xl space-y-4">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-purple-700 bg-purple-100 px-2.5 py-0.5 rounded-full">
                    Step 3 · Goals
                  </span>
                  <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mt-1.5">
                    What do you want to achieve?
                  </h2>
                  <p className="text-xs text-slate-500">
                    Select your primary target. You can choose multiple if your goals align.
                  </p>
                </div>

                {/* Selectable Goal Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[380px] overflow-y-auto pr-1 scrollbar-thin">
                  {FITNESS_GOALS.map((goal) => {
                    const GoalIcon = goal.icon;
                    const isSelected = formData.fitnessGoals.includes(goal.id);
                    return (
                      <button
                        key={goal.id}
                        type="button"
                        onClick={() => {
                          haptics.selection();
                          setFormData((p) => {
                            const exists = p.fitnessGoals.includes(goal.id);
                            if (exists) {
                              const filtered = p.fitnessGoals.filter((g) => g !== goal.id);
                              return {
                                ...p,
                                fitnessGoals: filtered.length > 0 ? filtered : [goal.id],
                              };
                            } else {
                              return { ...p, fitnessGoals: [...p.fitnessGoals, goal.id] };
                            }
                          });
                        }}
                        className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex items-start gap-3 shadow-2xs group min-h-[58px] ${
                          isSelected
                            ? goal.borderActive
                            : "bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                        }`}
                      >
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 bg-gradient-to-br ${
                            goal.color
                          } text-white shadow-xs group-hover:scale-105 transition-transform`}
                        >
                          <GoalIcon className="w-4 h-4 stroke-[2.5]" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <h4 className="text-xs font-black text-slate-900 leading-tight">
                              {goal.label}
                            </h4>
                            {isSelected && (
                              <span className="w-4 h-4 rounded-full bg-purple-600 text-white flex items-center justify-center text-[10px] font-black shrink-0">
                                ✓
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5 leading-snug line-clamp-2">
                            {goal.desc}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="pt-2">
                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    onClick={handleNext}
                    className="w-full min-h-[50px] font-black text-sm shadow-md cursor-pointer justify-center"
                  >
                    <span>Continue to Experience Level</span>
                    <ArrowRight className="w-4 h-4 ml-1.5" />
                  </Button>
                </div>
              </GlassCard>
            </motion.div>
          )}

          {/* ============================================================== */}
          {/* STEP 4: EXPERIENCE LEVEL */}
          {/* ============================================================== */}
          {step === 4 && (
            <motion.div
              key="step4"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.22 }}
            >
              <GlassCard glow="lime" className="p-5 sm:p-8 bg-white/95 border-slate-200 shadow-xl space-y-4">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-purple-700 bg-purple-100 px-2.5 py-0.5 rounded-full">
                    Step 4 · Experience
                  </span>
                  <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mt-1.5">
                    What is your fitness experience?
                  </h2>
                  <p className="text-xs text-slate-500">
                    We tailor default workout volumes and exercise recommendations to your background.
                  </p>
                </div>

                {/* 3 Distinct Experience Cards */}
                <div className="space-y-3">
                  {EXPERIENCE_LEVELS.map((exp) => {
                    const isSelected = formData.experienceLevel === exp.id;
                    return (
                      <button
                        key={exp.id}
                        type="button"
                        onClick={() => {
                          haptics.selection();
                          setFormData((p) => ({ ...p, experienceLevel: exp.id }));
                        }}
                        className={`w-full p-4 rounded-2xl border text-left transition-all cursor-pointer shadow-2xs min-h-[64px] ${
                          isSelected
                            ? "bg-purple-50/80 border-purple-500 ring-2 ring-purple-500/25"
                            : "bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center gap-2">
                            <h4 className="text-sm font-black text-slate-900">{exp.title}</h4>
                            <span
                              className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full border ${exp.badgeColor}`}
                            >
                              {exp.subtitle}
                            </span>
                          </div>
                          {isSelected && (
                            <span className="w-5 h-5 rounded-full bg-purple-600 text-white flex items-center justify-center text-xs font-black">
                              ✓
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 font-medium leading-relaxed">
                          {exp.description}
                        </p>
                      </button>
                    );
                  })}
                </div>

                <div className="pt-2">
                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    onClick={handleNext}
                    className="w-full min-h-[50px] font-black text-sm shadow-md cursor-pointer justify-center"
                  >
                    <span>Continue to Workout Preferences</span>
                    <ArrowRight className="w-4 h-4 ml-1.5" />
                  </Button>
                </div>
              </GlassCard>
            </motion.div>
          )}

          {/* ============================================================== */}
          {/* STEP 5: WORKOUT PREFERENCES */}
          {/* ============================================================== */}
          {step === 5 && (
            <motion.div
              key="step5"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.22 }}
            >
              <GlassCard glow="lime" className="p-5 sm:p-8 bg-white/95 border-slate-200 shadow-xl space-y-4">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-purple-700 bg-purple-100 px-2.5 py-0.5 rounded-full">
                    Step 5 · Workout Style
                  </span>
                  <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mt-1.5">
                    How & Where do you train?
                  </h2>
                  <p className="text-xs text-slate-500">
                    Set up your preferred schedule, environment, and gear.
                  </p>
                </div>

                {/* 1. Location Selector */}
                <div className="space-y-1.5">
                  <label className="text-xs font-extrabold text-slate-700 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-purple-600" /> Training Location
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: "gym", label: "Commercial Gym" },
                      { id: "home", label: "Home Workouts" },
                      { id: "both", label: "Both / Hybrid" },
                    ].map((loc) => {
                      const isSel = formData.workoutLocation === loc.id;
                      return (
                        <button
                          key={loc.id}
                          type="button"
                          onClick={() => {
                            haptics.tick();
                            setFormData((p) => ({ ...p, workoutLocation: loc.id }));
                          }}
                          className={`p-2.5 rounded-xl text-xs font-black border transition-all cursor-pointer min-h-[44px] ${
                            isSel
                              ? "bg-purple-600 text-white border-purple-600 shadow-xs"
                              : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          {loc.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Days Per Week */}
                <div className="space-y-1.5 pt-1">
                  <label className="text-xs font-extrabold text-slate-700 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-lime-600" /> Target Days Per Week
                  </label>
                  <div className="grid grid-cols-6 gap-1.5 text-center">
                    {["2", "3", "4", "5", "6", "Flexible"].map((d) => {
                      const isSel = formData.workoutDaysPerWeek === d;
                      return (
                        <button
                          key={d}
                          type="button"
                          onClick={() => {
                            haptics.tick();
                            setFormData((p) => ({ ...p, workoutDaysPerWeek: d }));
                          }}
                          className={`p-2 rounded-xl text-xs font-black border transition-all cursor-pointer min-h-[44px] ${
                            isSel
                              ? "bg-lime-500 text-slate-950 border-lime-500 shadow-xs"
                              : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          {d}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 3. Preferred Duration */}
                <div className="space-y-1.5 pt-1">
                  <label className="text-xs font-extrabold text-slate-700 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-cyan-600" /> Session Duration
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {[
                      { id: "20-30", label: "20–30 mins" },
                      { id: "30-45", label: "30–45 mins" },
                      { id: "45-60", label: "45–60 mins" },
                      { id: "60+", label: "60+ mins" },
                    ].map((dur) => {
                      const isSel = formData.workoutDuration === dur.id;
                      return (
                        <button
                          key={dur.id}
                          type="button"
                          onClick={() => {
                            haptics.tick();
                            setFormData((p) => ({ ...p, workoutDuration: dur.id }));
                          }}
                          className={`p-2.5 rounded-xl text-xs font-black border transition-all cursor-pointer min-h-[44px] ${
                            isSel
                              ? "bg-cyan-600 text-white border-cyan-600 shadow-xs"
                              : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          {dur.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 4. Available Equipment */}
                <div className="space-y-1.5 pt-1">
                  <label className="text-xs font-extrabold text-slate-700">
                    Available Equipment <span className="text-slate-400 font-normal">(optional)</span>
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {EQUIPMENT_OPTIONS.map((eq) => {
                      const isSel = formData.availableEquipment.includes(eq);
                      return (
                        <button
                          key={eq}
                          type="button"
                          onClick={() => {
                            haptics.tick();
                            setFormData((p) => ({
                              ...p,
                              availableEquipment: isSel
                                ? p.availableEquipment.filter((item) => item !== eq)
                                : [...p.availableEquipment, eq],
                            }));
                          }}
                          className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer min-h-[36px] ${
                            isSel
                              ? "bg-purple-100 text-purple-800 border-purple-300"
                              : "bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200/70"
                          }`}
                        >
                          {isSel ? `✓ ${eq}` : eq}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-2">
                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    onClick={handleNext}
                    className="w-full min-h-[50px] font-black text-sm shadow-md cursor-pointer justify-center"
                  >
                    <span>Continue to Nutrition</span>
                    <ArrowRight className="w-4 h-4 ml-1.5" />
                  </Button>
                </div>
              </GlassCard>
            </motion.div>
          )}

          {/* ============================================================== */}
          {/* STEP 6: NUTRITION PREFERENCES */}
          {/* ============================================================== */}
          {step === 6 && (
            <motion.div
              key="step6"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.22 }}
            >
              <GlassCard glow="lime" className="p-5 sm:p-8 bg-white/95 border-slate-200 shadow-xl space-y-4">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-purple-700 bg-purple-100 px-2.5 py-0.5 rounded-full">
                    Step 6 · Nutrition Fuel
                  </span>
                  <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mt-1.5">
                    Dietary & Fuel Preferences
                  </h2>
                  <p className="text-xs text-slate-500">
                    We tailor daily macro targets and meal templates to your lifestyle.
                  </p>
                </div>

                {/* Dietary Preference Cards */}
                <div className="space-y-1.5">
                  <label className="text-xs font-extrabold text-slate-700 flex items-center gap-1.5">
                    <UtensilsCrossed className="w-3.5 h-3.5 text-lime-600" /> Diet Style
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {[
                      { id: "non_vegetarian", label: "Non-Vegetarian", icon: "🍗" },
                      { id: "vegetarian", label: "Vegetarian", icon: "🥦" },
                      { id: "eggetarian", label: "Eggetarian", icon: "🍳" },
                      { id: "vegan", label: "Vegan", icon: "🌱" },
                      { id: "other", label: "Flexible / Other", icon: "🥑" },
                    ].map((d) => {
                      const isSel = formData.dietaryPreference === d.id;
                      return (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => {
                            haptics.tick();
                            setFormData((p) => ({ ...p, dietaryPreference: d.id }));
                          }}
                          className={`p-3 rounded-2xl border text-left transition-all cursor-pointer min-h-[54px] flex items-center gap-2.5 ${
                            isSel
                              ? "bg-lime-50 border-lime-500 ring-2 ring-lime-500/25"
                              : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          <span className="text-xl">{d.icon}</span>
                          <span className="text-xs font-extrabold text-slate-900 leading-snug">
                            {d.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Primary Nutrition Target */}
                <div className="space-y-1.5 pt-1">
                  <label className="text-xs font-extrabold text-slate-700">Primary Nutrition Objective</label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: "muscle_gain", label: "Muscle Gain", desc: "High protein & surplus" },
                      { id: "weight_loss", label: "Weight Loss", desc: "Calorie deficit focus" },
                      { id: "maintenance", label: "Maintenance", desc: "Balanced energy intake" },
                      { id: "general_healthy", label: "Healthy Habits", desc: "Micronutrients & hydration" },
                    ].map((obj) => {
                      const isSel = formData.nutritionGoal === obj.id;
                      return (
                        <button
                          key={obj.id}
                          type="button"
                          onClick={() => {
                            haptics.tick();
                            setFormData((p) => ({ ...p, nutritionGoal: obj.id }));
                          }}
                          className={`p-3 rounded-2xl border text-left transition-all cursor-pointer min-h-[50px] ${
                            isSel
                              ? "bg-purple-50 border-purple-500 ring-2 ring-purple-500/25"
                              : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          <h5 className="text-xs font-black text-slate-900">{obj.label}</h5>
                          <span className="text-[10px] text-slate-500">{obj.desc}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Allergies / Food restrictions */}
                <div className="space-y-1.5 pt-1">
                  <label className="text-xs font-extrabold text-slate-700">
                    Food Allergies & Restrictions <span className="text-slate-400 font-normal">(optional)</span>
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {FOOD_RESTRICTIONS.map((res) => {
                      const isSel = formData.foodRestrictions.includes(res);
                      return (
                        <button
                          key={res}
                          type="button"
                          onClick={() => {
                            haptics.tick();
                            setFormData((p) => ({
                              ...p,
                              foodRestrictions: isSel
                                ? p.foodRestrictions.filter((r) => r !== res)
                                : [...p.foodRestrictions, res],
                            }));
                          }}
                          className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer min-h-[36px] ${
                            isSel
                              ? "bg-amber-100 text-amber-900 border-amber-300"
                              : "bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200/70"
                          }`}
                        >
                          {isSel ? `✓ ${res}` : res}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-2">
                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    onClick={handleNext}
                    className="w-full min-h-[50px] font-black text-sm shadow-md cursor-pointer justify-center"
                  >
                    <span>Final Step: Secure Account</span>
                    <ArrowRight className="w-4 h-4 ml-1.5" />
                  </Button>
                </div>
              </GlassCard>
            </motion.div>
          )}

          {/* ============================================================== */}
          {/* STEP 7: CREATE ACCOUNT & CREDENTIALS */}
          {/* ============================================================== */}
          {step === 7 && (
            <motion.div
              key="step7"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.22 }}
            >
              <GlassCard glow="lime" className="p-5 sm:p-8 bg-white/95 border-slate-200 shadow-xl space-y-4">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-full">
                    Final Step · Secure Account
                  </span>
                  <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mt-1.5">
                    Your Fitness Profile is Ready!
                  </h2>
                  <p className="text-xs text-slate-500">
                    Create your login credentials to protect your data, streak, and workout records.
                  </p>
                </div>

                {/* Profile Summary Badge */}
                <div className="p-3 rounded-2xl bg-purple-50/70 border border-purple-200/80 flex items-center justify-between">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${selectedAvatarObj.bgClass}`}
                    >
                      <AvatarIcon className={`w-4 h-4 ${selectedAvatarObj.iconClass}`} />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-xs font-black text-slate-900 truncate">{formData.name}</h4>
                      <p className="text-[10px] text-purple-700 font-bold truncate">
                        {formData.fitnessGoals?.[0]?.replace("_", " ") || "Maintenance"} · {formData.experienceLevel}
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] font-black text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-full border border-emerald-300 shrink-0">
                    {profileCompletionPercent}% Ready
                  </span>
                </div>

                {/* Error Banner */}
                <AnimatePresence>
                  {submitError && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-start gap-2"
                    >
                      <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                      <span>{submitError}</span>
                    </motion.div>
                  )}
                </AnimatePresence>

                <form onSubmit={handleFinalSubmit} className="space-y-3.5">
                  {/* Email Input */}
                  <div className="space-y-1">
                    <label className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider">
                      Email Address <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="email"
                      required
                      inputMode="email"
                      placeholder="name@example.com"
                      value={formData.email}
                      onChange={(e) => handleEmailChange(e.target.value)}
                      className={`w-full min-h-[48px] px-4 rounded-2xl bg-slate-50 border text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white text-sm font-medium shadow-2xs transition-all ${
                        emailStatus.available === false
                          ? "border-rose-400 focus:border-rose-500"
                          : emailStatus.available === true
                          ? "border-emerald-400 focus:border-emerald-500"
                          : "border-slate-200 focus:border-purple-500"
                      }`}
                    />
                    {emailStatus.checking && (
                      <span className="text-[11px] text-slate-400 font-medium">Checking availability...</span>
                    )}
                    {emailStatus.available === false && (
                      <span className="text-[11px] text-rose-600 font-bold block">
                        {emailStatus.message} —{" "}
                        <button
                          type="button"
                          onClick={onSwitchToLogin}
                          className="underline font-black cursor-pointer"
                        >
                          Sign In
                        </button>
                      </span>
                    )}
                    {emailStatus.available === true && (
                      <span className="text-[11px] text-emerald-600 font-bold block">✓ Email available</span>
                    )}
                  </div>

                  {/* Password Input */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider">
                        Password <span className="text-rose-500">*</span>
                      </label>
                      {passwordStrength.label && (
                        <span className={`text-[11px] font-black ${passwordStrength.textColor}`}>
                          Strength: {passwordStrength.label}
                        </span>
                      )}
                    </div>
                    <div className="relative">
                      <input
                        type={showPassword ? "text" : "password"}
                        required
                        minLength={6}
                        placeholder="••••••••"
                        value={formData.password}
                        onChange={(e) => setFormData((p) => ({ ...p, password: e.target.value }))}
                        className="w-full min-h-[48px] pl-4 pr-11 rounded-2xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-purple-500 focus:bg-white text-sm font-medium shadow-2xs"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((p) => !p)}
                        className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] rounded-xl text-slate-400 hover:text-slate-700 flex items-center justify-center cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>

                    {/* Animated Strength Meter Bar */}
                    {formData.password && (
                      <div className="grid grid-cols-4 gap-1.5 pt-1">
                        {[1, 2, 3, 4].map((idx) => (
                          <div
                            key={idx}
                            className={`h-1.5 rounded-full transition-all ${
                              idx <= passwordStrength.score ? passwordStrength.color : "bg-slate-200"
                            }`}
                          />
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Confirm Password */}
                  <div className="space-y-1">
                    <label className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider">
                      Confirm Password <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type={showConfirmPassword ? "text" : "password"}
                        required
                        minLength={6}
                        placeholder="••••••••"
                        value={formData.confirmPassword}
                        onChange={(e) => setFormData((p) => ({ ...p, confirmPassword: e.target.value }))}
                        className={`w-full min-h-[48px] pl-4 pr-11 rounded-2xl bg-slate-50 border text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white text-sm font-medium shadow-2xs ${
                          formData.confirmPassword && formData.password !== formData.confirmPassword
                            ? "border-rose-400"
                            : "border-slate-200 focus:border-purple-500"
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((p) => !p)}
                        className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] rounded-xl text-slate-400 hover:text-slate-700 flex items-center justify-center cursor-pointer"
                      >
                        {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {formData.confirmPassword && formData.password !== formData.confirmPassword && (
                      <span className="text-[11px] text-rose-600 font-bold block">
                        Passwords do not match
                      </span>
                    )}
                  </div>

                  {/* Terms & Privacy Agreement */}
                  <div className="pt-1">
                    <label className="flex items-start gap-2.5 text-xs text-slate-600 font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        required
                        checked={formData.termsAccepted}
                        onChange={(e) => setFormData((p) => ({ ...p, termsAccepted: e.target.checked }))}
                        className="w-4 h-4 mt-0.5 rounded-md border-slate-300 text-purple-600 focus:ring-purple-500 cursor-pointer"
                      />
                      <span>
                        I agree to FitTogether's{" "}
                        <span className="text-purple-700 font-bold underline">Terms of Service</span> and{" "}
                        <span className="text-purple-700 font-bold underline">Privacy Policy</span>.
                      </span>
                    </label>
                  </div>

                  {/* Submit CTA */}
                  <div className="pt-2">
                    <Button
                      type="submit"
                      variant="primary"
                      size="lg"
                      isLoading={isSubmitting}
                      disabled={
                        isSubmitting ||
                        !formData.termsAccepted ||
                        !formData.email ||
                        !formData.password ||
                        emailStatus.available === false
                      }
                      className="w-full min-h-[52px] font-black text-sm shadow-lg shadow-purple-600/25 cursor-pointer justify-center"
                    >
                      <ShieldCheck className="w-4 h-4 mr-1.5" />
                      <span>Complete Registration & Launch Profile</span>
                    </Button>
                  </div>
                </form>
              </GlassCard>
            </motion.div>
          )}

          {/* ============================================================== */}
          {/* STEP 8: REGISTRATION COMPLETION / WELCOME SCREEN */}
          {/* ============================================================== */}
          {step === 8 && (
            <motion.div
              key="step8"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3 }}
            >
              <GlassCard glow="lime" className="p-6 sm:p-10 bg-white/95 border-slate-200 shadow-2xl text-center space-y-6">
                <div className="relative inline-flex items-center justify-center">
                  <div
                    className={`w-24 h-24 rounded-3xl flex items-center justify-center p-4 shadow-xl ${selectedAvatarObj.bgClass}`}
                  >
                    <AvatarIcon className={`w-12 h-12 ${selectedAvatarObj.iconClass} animate-bounce`} />
                  </div>
                  <span className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center font-black text-sm shadow-md">
                    ✓
                  </span>
                </div>

                <div>
                  <span className="text-[11px] font-black uppercase tracking-wider text-emerald-800 bg-emerald-100 px-3 py-1 rounded-full border border-emerald-300">
                    Profile Activated
                  </span>
                  <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-2">
                    Welcome to FitTogether, {formData.name}!
                  </h1>
                  <p className="text-sm text-slate-500 max-w-sm mx-auto mt-1 font-medium">
                    Your personal fitness identity is securely configured. Consistency starts today.
                  </p>
                </div>

                {/* Key Summary Badges */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-left pt-1">
                  <div className="p-3 rounded-2xl bg-purple-50/70 border border-purple-200">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Primary Target</span>
                    <strong className="text-xs font-black text-purple-700 capitalize">
                      {formData.fitnessGoals?.[0]?.replace("_", " ") || "Maintenance"}
                    </strong>
                  </div>

                  <div className="p-3 rounded-2xl bg-lime-50/70 border border-lime-200">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Profile Setup</span>
                    <strong className="text-xs font-black text-lime-800">
                      {profileCompletionPercent}% Completed
                    </strong>
                  </div>

                  <div className="col-span-2 sm:col-span-1 p-3 rounded-2xl bg-cyan-50/70 border border-cyan-200">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Day 1 Streak</span>
                    <strong className="text-xs font-black text-cyan-800 flex items-center gap-1">
                      <Flame className="w-3.5 h-3.5 text-orange-500 fill-orange-500" /> Ready to Log
                    </strong>
                  </div>
                </div>

                <div className="pt-2">
                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    onClick={() => {
                      haptics.goal();
                      navigate("/");
                    }}
                    className="w-full min-h-[52px] font-black text-base shadow-lg shadow-purple-600/30 cursor-pointer justify-center"
                  >
                    <span>Start My Fitness Journey</span>
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </div>
              </GlassCard>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default FitnessRegistrationOnboarding;
