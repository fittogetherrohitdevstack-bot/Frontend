import React, { useState, useEffect, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { authApi } from "../../api/endpoints";
import { PRESET_AVATARS } from "../../utils/avatars";
import { Button } from "../ui/Button";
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
  Plus,
  Minus,
  Award,
} from "lucide-react";

const DRAFT_STORAGE_KEY = "ft_onboarding_draft_v2";

// 7 Comprehensive Fitness Goals with Athletic Visual Accents
const FITNESS_GOALS = [
  {
    id: "muscle_gain",
    title: "Build Muscle",
    tagline: "Hypertrophy & Mass",
    desc: "Maximize lean muscle tissue, progressive overload & hypertrophy volume.",
    icon: Dumbbell,
    accentGradient: "from-violet-600 to-indigo-600",
    glowColor: "rgba(124, 58, 237, 0.25)",
    borderSelected: "border-purple-600 bg-purple-50/80 ring-2 ring-purple-600/30",
  },
  {
    id: "fat_loss",
    title: "Lose Weight",
    tagline: "Calorie Deficit",
    desc: "Targeted fat burn, metabolic conditioning & sustainable caloric deficit.",
    icon: Flame,
    accentGradient: "from-orange-500 to-rose-600",
    glowColor: "rgba(225, 29, 72, 0.25)",
    borderSelected: "border-rose-500 bg-rose-50/80 ring-2 ring-rose-500/30",
  },
  {
    id: "weight_gain",
    title: "Gain Weight",
    tagline: "Healthy Surplus",
    desc: "Nutrient-dense caloric surplus, mass building & physical resilience.",
    icon: Scale,
    accentGradient: "from-amber-500 to-orange-500",
    glowColor: "rgba(245, 158, 11, 0.25)",
    borderSelected: "border-amber-500 bg-amber-50/80 ring-2 ring-amber-500/30",
  },
  {
    id: "strength",
    title: "Improve Strength",
    tagline: "Power & PRs",
    desc: "Heavy compound lifting, personal records & maximum neuromuscular force.",
    icon: Zap,
    accentGradient: "from-yellow-400 to-amber-600",
    glowColor: "rgba(234, 179, 8, 0.25)",
    borderSelected: "border-amber-600 bg-amber-50/80 ring-2 ring-amber-600/30",
  },
  {
    id: "endurance",
    title: "Improve Endurance",
    tagline: "Stamina & Cardio",
    desc: "Cardiovascular health, VO2 max, stamina & sustained high energy output.",
    icon: Heart,
    accentGradient: "from-rose-500 to-pink-600",
    glowColor: "rgba(244, 63, 94, 0.25)",
    borderSelected: "border-pink-500 bg-pink-50/80 ring-2 ring-pink-500/30",
  },
  {
    id: "general_fitness",
    title: "Stay Active & Fit",
    tagline: "Mobility & Health",
    desc: "Daily functional movement, joint mobility, posture & healthy longevity.",
    icon: Sparkles,
    accentGradient: "from-lime-500 to-emerald-600",
    glowColor: "rgba(132, 204, 22, 0.25)",
    borderSelected: "border-lime-600 bg-lime-50/80 ring-2 ring-lime-600/30",
  },
  {
    id: "overall_fitness",
    title: "Improve Overall Fitness",
    tagline: "Balanced Habits",
    desc: "Holistic synergy of strength, nutrition fuel, recovery & habit consistency.",
    icon: Trophy,
    accentGradient: "from-cyan-500 to-blue-600",
    glowColor: "rgba(6, 182, 212, 0.25)",
    borderSelected: "border-cyan-600 bg-cyan-50/80 ring-2 ring-cyan-600/30",
  },
];

// 3 Distinct Athletic Experience Tiers
const EXPERIENCE_LEVELS = [
  {
    id: "beginner",
    levelBadge: "Tier 1 · Foundation",
    title: "Just Getting Started",
    subtitle: "New to structured training",
    desc: "Mastering fundamental lifting form, building consistency & safe gym habits with guided cues.",
    highlight: "Form focus & steady habit building",
    badgeTheme: "bg-emerald-100 text-emerald-800 border-emerald-300",
    activeRing: "border-emerald-600 bg-emerald-50/80 ring-2 ring-emerald-600/25",
  },
  {
    id: "intermediate",
    levelBadge: "Tier 2 · Progressive",
    title: "I Work Out Regularly",
    subtitle: "Consistent gym-goer",
    desc: "Familiar with lifting splits, progressive overload, barbell lifts & tracking weight/reps.",
    highlight: "Hypertrophy splits & overload tracking",
    badgeTheme: "bg-purple-100 text-purple-800 border-purple-300",
    activeRing: "border-purple-600 bg-purple-50/80 ring-2 ring-purple-600/25",
  },
  {
    id: "advanced",
    levelBadge: "Tier 3 · High Performance",
    title: "Consistent Training Experience",
    subtitle: "Years of dedicated lifting",
    desc: "Years of dedicated training with deep knowledge of periodization, RPE, volume & recovery.",
    highlight: "Periodization & personal records (PRs)",
    badgeTheme: "bg-amber-100 text-amber-800 border-amber-300",
    activeRing: "border-amber-600 bg-amber-50/80 ring-2 ring-amber-600/25",
  },
];

// Equipment options
const EQUIPMENT_OPTIONS = [
  "Dumbbells",
  "Barbell & Plates",
  "Resistance Bands",
  "Pull-up Bar",
  "Kettlebells",
  "Adjustable Bench",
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
  currentWeight: "70",
  targetWeight: "",
  height: "175",

  // Step 3: Fitness Goals
  fitnessGoals: ["muscle_gain"],

  // Step 4: Experience
  experienceLevel: "beginner",

  // Step 5: Workout Preferences
  workoutLocation: "both",
  workoutDaysPerWeek: "4",
  workoutDuration: "45-60",
  availableEquipment: ["Dumbbells", "Resistance Bands"],

  // Step 6: Nutrition Preferences
  dietaryPreference: "non_vegetarian",
  nutritionGoal: "muscle_gain",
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
  // 0: Welcome Screen
  // 1: Personal Identity
  // 2: Body Details
  // 3: Fitness Goals
  // 4: Fitness Experience
  // 5: Workout Preferences
  // 6: Nutrition Preferences
  // 7: Account Creation
  // 8: Celebratory Completion Screen
  const [step, setStep] = useState(0);

  const [formData, setFormData] = useState(() => {
    try {
      const saved = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === "object") {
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
      // Ignore parse errors
    }
    return INITIAL_FORM;
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [emailStatus, setEmailStatus] = useState({ checking: false, available: null, message: "" });

  // Scroll to top instantly whenever step changes so user starts at the top of the next screen
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [step]);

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
    }, 450);
  };

  // Password strength assessment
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

  // Profile readiness percentage
  const profileCompletionPercent = useMemo(() => {
    let filled = 1; // Step 1 name
    const total = 7;
    if (formData.currentWeight || formData.height) filled += 1;
    if (formData.fitnessGoals && formData.fitnessGoals.length > 0) filled += 1;
    if (formData.experienceLevel) filled += 1;
    if (formData.workoutLocation && formData.workoutDaysPerWeek) filled += 1;
    if (formData.dietaryPreference) filled += 1;
    if (formData.avatarId) filled += 1;
    return Math.round((filled / total) * 100);
  }, [formData]);

  // Unit toggling with smooth conversion
  const handleToggleUnit = (newWeightUnit, newHeightUnit) => {
    haptics.tick();
    setFormData((prev) => {
      let nextWeight = prev.currentWeight;
      let nextTarget = prev.targetWeight;
      let nextHeight = prev.height;

      if (prev.weightUnit !== newWeightUnit) {
        if (newWeightUnit === "lbs" && prev.currentWeight) {
          nextWeight = String(Math.round(Number(prev.currentWeight) * 2.20462));
          if (prev.targetWeight) nextTarget = String(Math.round(Number(prev.targetWeight) * 2.20462));
        } else if (newWeightUnit === "kg" && prev.currentWeight) {
          nextWeight = String(Math.round(Number(prev.currentWeight) / 2.20462));
          if (prev.targetWeight) nextTarget = String(Math.round(Number(prev.targetWeight) / 2.20462));
        }
      }

      if (prev.heightUnit !== newHeightUnit) {
        if (newHeightUnit === "ft" && prev.height) {
          nextHeight = (Number(prev.height) / 30.48).toFixed(1);
        } else if (newHeightUnit === "cm" && prev.height) {
          nextHeight = String(Math.round(Number(prev.height) * 30.48));
        }
      }

      return {
        ...prev,
        weightUnit: newWeightUnit,
        heightUnit: newHeightUnit,
        currentWeight: nextWeight,
        targetWeight: nextTarget,
        height: nextHeight,
      };
    });
  };

  // Steppers for Weight
  const stepWeight = (delta) => {
    haptics.tick();
    setFormData((prev) => {
      const current = Number(prev.currentWeight) || (prev.weightUnit === "kg" ? 70 : 154);
      const min = prev.weightUnit === "kg" ? 30 : 66;
      const max = prev.weightUnit === "kg" ? 220 : 485;
      const next = Math.max(min, Math.min(max, current + delta));
      return { ...prev, currentWeight: String(next) };
    });
  };

  // Steppers for Height
  const stepHeight = (delta) => {
    haptics.tick();
    setFormData((prev) => {
      if (prev.heightUnit === "cm") {
        const current = Number(prev.height) || 175;
        const next = Math.max(100, Math.min(230, current + delta));
        return { ...prev, height: String(next) };
      } else {
        const current = Number(prev.height) || 5.8;
        const next = Math.max(3.5, Math.min(7.6, current + delta * 0.1)).toFixed(1);
        return { ...prev, height: String(next) };
      }
    });
  };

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
      setSubmitError("Passwords do not match. Please verify.");
      return;
    }

    if (!formData.termsAccepted) {
      setSubmitError("Please agree to FitTogether's Terms of Service & Privacy Policy.");
      return;
    }

    setIsSubmitting(true);

    try {
      // Normalize units to metric (cm / kg) for backend calculation
      let heightCm = formData.height ? Number(formData.height) : null;
      if (heightCm && formData.heightUnit === "ft") {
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
          : "muscle_gain";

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

      // Transition to Step 8 (Celebration Screen)
      setStep(8);

      // Confetti celebration
      confetti({
        particleCount: 140,
        spread: 80,
        colors: ["#84CC16", "#7C3AED", "#06B6D4", "#EA580C", "#FFD700"],
        origin: { y: 0.5 },
      });
      haptics.goal();
    } catch (err) {
      setSubmitError(
        err.response?.data?.message ||
          (!err.response
            ? "Cannot reach server. Please ensure the backend is running."
            : "Registration failed. Please review your details.")
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedAvatarObj = PRESET_AVATARS.find((a) => a.id === formData.avatarId) || PRESET_AVATARS[0];
  const AvatarIcon = selectedAvatarObj.Icon;

  // Selected primary goal object
  const primaryGoalObj = FITNESS_GOALS.find((g) => g.id === formData.fitnessGoals?.[0]) || FITNESS_GOALS[0];

  // ==============================================================
  // SCREEN 0: CINEMATIC VISUAL-FIRST WELCOME SCREEN
  // ==============================================================
  if (step === 0) {
    return (
      <div className="min-h-[100dvh] w-full bg-[#080B13] text-white flex flex-col justify-between relative overflow-hidden selection:bg-lime-400 selection:text-slate-950">
        {/* Full-Screen Immersive Athletic Fitness Imagery & Vignette */}
        <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
          <img
            src="https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&w=1600&q=80"
            alt="Athletic Workout"
            className="w-full h-full object-cover object-center opacity-30 mix-blend-luminosity scale-105"
            loading="eager"
          />
          {/* Multi-layer Cinematic Shadows */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#080B13] via-[#080B13]/70 to-[#080B13]/90" />
          <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-purple-600/35 blur-[140px]" />
          <div className="absolute top-1/2 -right-32 w-96 h-96 rounded-full bg-lime-500/25 blur-[150px]" />
          <div className="absolute -bottom-32 left-1/3 w-80 h-80 rounded-full bg-cyan-500/20 blur-[130px]" />
        </div>

        {/* Top Header Branding */}
        <header className="relative z-10 w-full pt-[max(env(safe-area-inset-top),18px)] px-5 sm:px-8 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 p-2 flex items-center justify-center shadow-lg">
              <img
                src="/apple-touch-icon.png"
                alt="FitTogether"
                className="w-full h-full object-contain"
              />
            </div>
            <span className="font-display font-black text-lg tracking-tight text-white">
              FitTogether
            </span>
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-[11px] font-black uppercase tracking-wider text-lime-400 shadow-xs">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Fitness Evolved</span>
          </div>
        </header>

        {/* Center Visual Composition with Interactive Floating HUD Pills */}
        <main className="relative z-10 flex-1 flex flex-col justify-center items-center px-5 sm:px-8 py-6 max-w-lg mx-auto w-full text-center">
          {/* Animated Kinetic Athlete Silhouette Visual */}
          <div className="relative w-full max-w-[320px] aspect-square flex items-center justify-center my-2">
            {/* Glowing Pulse Rings */}
            <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-purple-600/20 via-lime-500/15 to-transparent blur-2xl animate-pulse" />
            <div className="absolute w-64 h-64 rounded-full border border-white/10 animate-spin" style={{ animationDuration: "35s" }} />
            <div className="absolute w-48 h-48 rounded-full border border-purple-500/25 border-dashed animate-spin" style={{ animationDuration: "25s", animationDirection: "reverse" }} />

            {/* Central Athletic Medallion */}
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.5, ease: "easeOut" }}
              className="relative w-36 h-36 rounded-3xl bg-gradient-to-tr from-slate-900 to-slate-800 border-2 border-white/20 flex flex-col items-center justify-center shadow-2xl p-4 group"
            >
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-lime-400 to-emerald-500 flex items-center justify-center text-slate-950 shadow-lg shadow-lime-400/20">
                <Dumbbell className="w-8 h-8 stroke-[2.5]" />
              </div>
              <span className="text-[11px] font-black uppercase tracking-widest text-slate-300 mt-2">
                Squad Ready
              </span>
            </motion.div>

            {/* Floating HUD Pill 1: Overload Detected (Top Left) */}
            <motion.button
              type="button"
              animate={{ y: [0, -7, 0] }}
              transition={{ repeat: Infinity, duration: 3.5, ease: "easeInOut" }}
              onClick={() => haptics.selection()}
              className="absolute -top-1 -left-3 sm:-left-6 px-3.5 py-2 rounded-2xl bg-slate-900/90 backdrop-blur-md border border-purple-500/40 shadow-xl flex items-center gap-2 cursor-pointer hover:scale-105 active:scale-95 transition-transform"
            >
              <div className="w-6 h-6 rounded-lg bg-purple-600 text-white flex items-center justify-center">
                <Zap className="w-3.5 h-3.5 fill-white" />
              </div>
              <div className="text-left">
                <span className="text-[10px] font-bold text-slate-400 block uppercase leading-none">PR Overload</span>
                <span className="text-xs font-black text-white leading-none">+5 kg Ready</span>
              </div>
            </motion.button>

            {/* Floating HUD Pill 2: Squad Streak (Top Right) */}
            <motion.button
              type="button"
              animate={{ y: [0, 8, 0] }}
              transition={{ repeat: Infinity, duration: 4.2, ease: "easeInOut", delay: 0.5 }}
              onClick={() => haptics.selection()}
              className="absolute top-4 -right-3 sm:-right-6 px-3.5 py-2 rounded-2xl bg-slate-900/90 backdrop-blur-md border border-orange-500/40 shadow-xl flex items-center gap-2 cursor-pointer hover:scale-105 active:scale-95 transition-transform"
            >
              <div className="w-6 h-6 rounded-lg bg-orange-500 text-white flex items-center justify-center">
                <Flame className="w-3.5 h-3.5 fill-white" />
              </div>
              <div className="text-left">
                <span className="text-[10px] font-bold text-slate-400 block uppercase leading-none">Squad Streak</span>
                <span className="text-xs font-black text-white leading-none">14 Days Live</span>
              </div>
            </motion.button>

            {/* Floating HUD Pill 3: Precision Macro Fuel (Bottom Center) */}
            <motion.button
              type="button"
              animate={{ y: [0, -6, 0] }}
              transition={{ repeat: Infinity, duration: 3.8, ease: "easeInOut", delay: 1 }}
              onClick={() => haptics.selection()}
              className="absolute -bottom-2 px-3.5 py-2 rounded-2xl bg-slate-900/90 backdrop-blur-md border border-lime-500/40 shadow-xl flex items-center gap-2 cursor-pointer hover:scale-105 active:scale-95 transition-transform"
            >
              <div className="w-6 h-6 rounded-lg bg-lime-400 text-slate-950 flex items-center justify-center font-bold">
                <UtensilsCrossed className="w-3.5 h-3.5 stroke-[2.5]" />
              </div>
              <div className="text-left">
                <span className="text-[10px] font-bold text-slate-400 block uppercase leading-none">Smart TDEE</span>
                <span className="text-xs font-black text-white leading-none">Mifflin Precision</span>
              </div>
            </motion.button>
          </div>

          {/* High-Impact Punchy Typography (No Text Overload) */}
          <div className="space-y-2 mt-4 max-w-sm">
            <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight leading-[1.12] font-display">
              Your journey. <br />
              Your pace. <br />
              <span className="bg-gradient-to-r from-lime-400 via-emerald-400 to-cyan-400 bg-clip-text text-transparent">
                Your progress.
              </span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 font-medium leading-relaxed px-1">
              Build a fitness experience that moves with you. Track heavy lifts, calculate exact macros, and train together.
            </p>
          </div>
        </main>

        {/* Bottom Action Area */}
        <footer className="relative z-10 w-full max-w-lg mx-auto px-5 sm:px-8 pb-[max(env(safe-area-inset-bottom),20px)] space-y-3">
          <button
            type="button"
            onClick={handleNext}
            className="w-full min-h-[56px] rounded-2xl bg-gradient-to-r from-lime-400 via-lime-300 to-emerald-400 text-slate-950 font-black text-base shadow-xl shadow-lime-400/20 hover:shadow-lime-400/35 active:scale-[0.99] transition-all cursor-pointer flex items-center justify-center gap-2 group"
          >
            <span>Let's Get Started</span>
            <ArrowRight className="w-5 h-5 stroke-[2.5] group-hover:translate-x-1 transition-transform" />
          </button>

          <div className="text-center">
            <p className="text-xs text-slate-400 font-medium">
              Already have an account?{" "}
              <button
                type="button"
                onClick={onSwitchToLogin}
                className="text-lime-400 font-black hover:underline cursor-pointer py-1"
              >
                Sign In
              </button>
            </p>
          </div>
        </footer>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] bg-[#F8FAFC] text-slate-900 flex flex-col relative overflow-x-hidden selection:bg-purple-600 selection:text-white">
      {/* Refined Ambient Athletic Background Lighting */}
      <div className="fixed -top-40 -left-40 w-96 h-96 rounded-full bg-purple-200/40 blur-[130px] pointer-events-none" />
      <div className="fixed top-1/3 -right-40 w-[28rem] h-[28rem] rounded-full bg-lime-200/35 blur-[140px] pointer-events-none" />
      <div className="fixed -bottom-40 left-1/4 w-80 h-80 rounded-full bg-cyan-200/30 blur-[120px] pointer-events-none" />

      {/* ============================================================== */}
      {/* TOP NAVIGATION BAR (Visible during Steps 1 to 7) */}
      {/* ============================================================== */}
      {step >= 1 && step <= 7 && (
        <header className="sticky top-0 z-30 w-full bg-white/90 backdrop-blur-md border-b border-slate-200/80 pt-[max(env(safe-area-inset-top),10px)] pb-3 px-4 sm:px-6">
          <div className="max-w-xl mx-auto flex items-center justify-between gap-3">
            {/* Back Button */}
            <button
              type="button"
              onClick={handleBack}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 hover:text-slate-900 hover:bg-slate-100 transition-all cursor-pointer min-h-[44px]"
              aria-label="Previous step"
            >
              <ArrowLeft className="w-4 h-4 stroke-[2.5]" />
              <span className="hidden sm:inline">Back</span>
            </button>

            {/* Segmented Stepper Indicator */}
            <div className="flex flex-col items-center gap-1.5 flex-1 max-w-[200px] sm:max-w-[240px]">
              <div className="grid grid-cols-7 gap-1.5 w-full">
                {[1, 2, 3, 4, 5, 6, 7].map((s) => (
                  <div
                    key={s}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      s < step
                        ? "bg-purple-600"
                        : s === step
                        ? "bg-gradient-to-r from-lime-500 to-purple-600 shadow-xs"
                        : "bg-slate-200"
                    }`}
                  />
                ))}
              </div>
              <span className="text-[11px] font-black uppercase tracking-wider text-slate-600">
                Step {step} of 7
              </span>
            </div>

            {/* Skip Button for Optional Steps */}
            {[2, 4, 5, 6].includes(step) ? (
              <button
                type="button"
                onClick={handleSkip}
                className="text-xs font-extrabold text-slate-500 hover:text-purple-700 px-3 py-2 rounded-xl hover:bg-purple-50/70 transition-colors cursor-pointer min-h-[44px]"
              >
                Skip
              </button>
            ) : (
              <div className="w-[52px]" />
            )}
          </div>
        </header>
      )}

      {/* ============================================================== */}
      {/* MAIN CONTENT AREA */}
      {/* ============================================================== */}
      <main className="flex-1 flex flex-col justify-start sm:justify-center items-center w-full px-4 sm:px-6 py-6 sm:py-8 max-w-xl mx-auto relative z-10 pb-28">
        <AnimatePresence mode="wait">

          {/* ============================================================== */}
          {/* SCREEN 1: PERSONAL IDENTITY */}
          {/* ============================================================== */}
          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.22 }}
              className="w-full space-y-6"
            >
              <div>
                <span className="text-[11px] font-black uppercase tracking-wider text-purple-700 bg-purple-100/90 border border-purple-200 px-3 py-1 rounded-full">
                  Step 1 · Identity
                </span>
                <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-2 font-display">
                  What should we call you?
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  Your name will be visible to workout partners and the squad leaderboard.
                </p>
              </div>

              {/* Bold Athletic Name Input */}
              <div className="space-y-2">
                <label className="block text-xs font-black text-slate-700 uppercase tracking-wider">
                  Full Name <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    autoFocus
                    placeholder="e.g. Alex Rivera"
                    value={formData.name}
                    onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value }))}
                    className="w-full min-h-[56px] px-4 rounded-2xl bg-white border-2 border-slate-200 text-slate-900 placeholder:text-slate-300 focus:outline-none focus:border-purple-600 focus:ring-4 focus:ring-purple-600/10 text-lg sm:text-xl font-bold shadow-xs transition-all"
                  />
                  {formData.name.trim() && (
                    <div className="absolute right-3.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center text-xs font-black">
                      ✓
                    </div>
                  )}
                </div>
              </div>

              {/* Athletic Avatar Persona Strip */}
              <div className="p-4 sm:p-5 rounded-3xl bg-white border border-slate-200/90 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-black text-slate-800 uppercase tracking-wider">
                    Athletic Persona Avatar
                  </label>
                  <span className="text-xs font-black text-purple-700 bg-purple-50 px-2.5 py-0.5 rounded-full border border-purple-200">
                    {selectedAvatarObj.label}
                  </span>
                </div>

                {/* Active Avatar Highlight Disc */}
                <div className="flex items-center gap-3.5">
                  <div
                    className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 shadow-md ${selectedAvatarObj.bgClass}`}
                  >
                    <AvatarIcon className={`w-7 h-7 ${selectedAvatarObj.iconClass}`} />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-sm font-black text-slate-900 truncate">
                      {selectedAvatarObj.label} Persona
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Displayed on your profile, workout logs, and squad milestones.
                    </p>
                  </div>
                </div>

                {/* Avatar Preset Grid (Min 44x44 Touch Target) */}
                <div className="grid grid-cols-6 gap-2 pt-1">
                  {PRESET_AVATARS.slice(0, 12).map((av) => {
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
                        className={`aspect-square min-h-[44px] min-w-[44px] rounded-2xl flex items-center justify-center p-2 transition-all cursor-pointer relative ${
                          av.bgClass
                        } ${
                          isSelected
                            ? "ring-4 ring-purple-600 scale-105 shadow-md"
                            : "opacity-75 hover:opacity-100 hover:scale-102"
                        }`}
                        title={av.label}
                      >
                        <IconComp className={`w-5 h-5 ${av.iconClass}`} />
                        {isSelected && (
                          <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-purple-600 text-white flex items-center justify-center text-[10px] font-black">
                            ✓
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Optional Age & Gender Pills */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700">
                    Age <span className="text-slate-400 font-normal">(optional)</span>
                  </label>
                  <input
                    type="number"
                    min={12}
                    max={120}
                    placeholder="e.g. 26"
                    value={formData.age}
                    onChange={(e) => setFormData((p) => ({ ...p, age: e.target.value }))}
                    className="w-full min-h-[48px] px-3.5 rounded-2xl bg-white border border-slate-200 text-slate-900 text-sm font-semibold focus:outline-none focus:border-purple-600 focus:ring-2 focus:ring-purple-600/10 shadow-2xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700">
                    Gender <span className="text-slate-400 font-normal">(optional)</span>
                  </label>
                  <select
                    value={formData.gender}
                    onChange={(e) => setFormData((p) => ({ ...p, gender: e.target.value }))}
                    className="w-full min-h-[48px] px-3.5 rounded-2xl bg-white border border-slate-200 text-slate-900 text-sm font-semibold focus:outline-none focus:border-purple-600 focus:ring-2 focus:ring-purple-600/10 shadow-2xs"
                  >
                    <option value="prefer_not_to_say">Prefer not to say</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>
            </motion.div>
          )}

          {/* ============================================================== */}
          {/* SCREEN 2: BODY BASELINE MEASUREMENTS */}
          {/* ============================================================== */}
          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.22 }}
              className="w-full space-y-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[11px] font-black uppercase tracking-wider text-purple-700 bg-purple-100/90 border border-purple-200 px-3 py-1 rounded-full">
                    Step 2 · Body Baseline
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-2 font-display">
                    Let's understand your starting point.
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 mt-1">
                    Used to calculate baseline calorie expenditure & strength targets. 100% private.
                  </p>
                </div>
              </div>

              {/* Segmented Metric / Imperial Unit Toggle (>= 44px touch target) */}
              <div className="flex justify-center pt-1">
                <div className="inline-flex rounded-2xl bg-slate-200/80 p-1 border border-slate-300/80 text-xs font-black shadow-inner">
                  <button
                    type="button"
                    onClick={() => handleToggleUnit("kg", "cm")}
                    className={`px-5 py-2.5 min-h-[44px] rounded-xl flex items-center justify-center transition-all cursor-pointer ${
                      formData.weightUnit === "kg"
                        ? "bg-white text-slate-950 shadow-sm font-black"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Metric (kg / cm)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleUnit("lbs", "ft")}
                    className={`px-5 py-2.5 min-h-[44px] rounded-xl flex items-center justify-center transition-all cursor-pointer ${
                      formData.weightUnit === "lbs"
                        ? "bg-white text-slate-950 shadow-sm font-black"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Imperial (lbs / ft)
                  </button>
                </div>
              </div>

              {/* Interactive Current Weight Display & Steppers */}
              <div className="p-5 rounded-3xl bg-white border border-slate-200/90 shadow-xs space-y-3 text-center">
                <div className="flex items-center justify-between text-xs font-black text-slate-700 uppercase tracking-wider">
                  <span className="flex items-center gap-1.5 text-purple-700">
                    <Scale className="w-4 h-4 stroke-[2.5]" /> Current Weight
                  </span>
                  <span className="text-slate-400 font-bold lowercase">tap number to type</span>
                </div>

                <div className="flex items-center justify-center gap-4 py-2">
                  <button
                    type="button"
                    onClick={() => stepWeight(-1)}
                    className="w-12 h-12 rounded-2xl bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-800 flex items-center justify-center transition-all cursor-pointer shadow-xs min-h-[48px] min-w-[48px]"
                    aria-label="Decrease weight"
                  >
                    <Minus className="w-5 h-5 stroke-[2.5]" />
                  </button>

                  <div className="flex items-baseline justify-center gap-1.5">
                    <input
                      type="number"
                      value={formData.currentWeight}
                      onChange={(e) => setFormData((p) => ({ ...p, currentWeight: e.target.value }))}
                      placeholder="70"
                      className="w-28 text-center text-5xl font-black text-slate-900 tracking-tight font-display bg-transparent focus:outline-none border-b-2 border-transparent focus:border-purple-600"
                    />
                    <span className="text-base font-extrabold text-purple-700 uppercase">
                      {formData.weightUnit}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => stepWeight(1)}
                    className="w-12 h-12 rounded-2xl bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-800 flex items-center justify-center transition-all cursor-pointer shadow-xs min-h-[48px] min-w-[48px]"
                    aria-label="Increase weight"
                  >
                    <Plus className="w-5 h-5 stroke-[2.5]" />
                  </button>
                </div>

                {/* Responsive Slider Bar */}
                <input
                  type="range"
                  min={formData.weightUnit === "kg" ? 35 : 77}
                  max={formData.weightUnit === "kg" ? 180 : 400}
                  value={Number(formData.currentWeight) || (formData.weightUnit === "kg" ? 70 : 154)}
                  onChange={(e) => setFormData((p) => ({ ...p, currentWeight: e.target.value }))}
                  className="w-full accent-purple-600 cursor-pointer h-2 bg-slate-100 rounded-lg"
                />
              </div>

              {/* Interactive Height Display & Steppers */}
              <div className="p-5 rounded-3xl bg-white border border-slate-200/90 shadow-xs space-y-3 text-center">
                <div className="flex items-center justify-between text-xs font-black text-slate-700 uppercase tracking-wider">
                  <span className="flex items-center gap-1.5 text-lime-700">
                    <Ruler className="w-4 h-4 stroke-[2.5]" /> Height
                  </span>
                  <span className="text-slate-400 font-bold lowercase">tap number to type</span>
                </div>

                <div className="flex items-center justify-center gap-4 py-2">
                  <button
                    type="button"
                    onClick={() => stepHeight(-1)}
                    className="w-12 h-12 rounded-2xl bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-800 flex items-center justify-center transition-all cursor-pointer shadow-xs min-h-[48px] min-w-[48px]"
                    aria-label="Decrease height"
                  >
                    <Minus className="w-5 h-5 stroke-[2.5]" />
                  </button>

                  <div className="flex items-baseline justify-center gap-1.5">
                    <input
                      type="number"
                      step={formData.heightUnit === "ft" ? "0.1" : "1"}
                      value={formData.height}
                      onChange={(e) => setFormData((p) => ({ ...p, height: e.target.value }))}
                      placeholder={formData.heightUnit === "cm" ? "175" : "5.8"}
                      className="w-28 text-center text-4xl sm:text-5xl font-black text-slate-900 tracking-tight font-display bg-transparent focus:outline-none border-b-2 border-transparent focus:border-lime-600"
                    />
                    <span className="text-base font-extrabold text-lime-800 uppercase">
                      {formData.heightUnit}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => stepHeight(1)}
                    className="w-12 h-12 rounded-2xl bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-800 flex items-center justify-center transition-all cursor-pointer shadow-xs min-h-[48px] min-w-[48px]"
                    aria-label="Increase height"
                  >
                    <Plus className="w-5 h-5 stroke-[2.5]" />
                  </button>
                </div>
              </div>

              {/* Target Weight (Optional) with wide unclipped input */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between min-h-[56px]">
                <div>
                  <h4 className="text-xs font-black text-slate-800">
                    Target Goal Weight <span className="text-slate-400 font-normal">(optional)</span>
                  </h4>
                  <p className="text-[11px] text-slate-500">Your desired destination bodyweight</p>
                </div>
                <div className="flex items-baseline gap-1.5">
                  <input
                    type="number"
                    placeholder="68"
                    value={formData.targetWeight}
                    onChange={(e) => setFormData((p) => ({ ...p, targetWeight: e.target.value }))}
                    className="w-24 text-center min-h-[44px] px-2 rounded-xl bg-white border border-slate-300 text-slate-900 font-bold focus:outline-none focus:border-purple-600"
                  />
                  <span className="text-xs font-bold text-slate-600 uppercase">{formData.weightUnit}</span>
                </div>
              </div>
            </motion.div>
          )}

          {/* ============================================================== */}
          {/* SCREEN 3: FITNESS GOALS */}
          {/* ============================================================== */}
          {step === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.22 }}
              className="w-full space-y-4"
            >
              <div>
                <span className="text-[11px] font-black uppercase tracking-wider text-purple-700 bg-purple-100/90 border border-purple-200 px-3 py-1 rounded-full">
                  Step 3 · Focus Targets
                </span>
                <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-2 font-display">
                  What are you working towards?
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  Select your primary fitness goals. You can pick multiple to tailor your routine.
                </p>
              </div>

              {/* High-Impact Selection Cards */}
              <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1 scrollbar-thin">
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
                      className={`w-full p-4 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-3.5 shadow-2xs group min-h-[64px] ${
                        isSelected
                          ? goal.borderSelected
                          : "bg-white border-slate-200/90 hover:border-slate-300 hover:bg-slate-50/70"
                      }`}
                    >
                      <div
                        className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 bg-gradient-to-br ${
                          goal.accentGradient
                        } text-white shadow-xs group-hover:scale-105 transition-transform`}
                      >
                        <GoalIcon className="w-5 h-5 stroke-[2.5]" />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <h4 className="text-sm font-black text-slate-900">{goal.title}</h4>
                          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                            {goal.tagline}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{goal.desc}</p>
                      </div>

                      <div
                        className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-black shrink-0 transition-all ${
                          isSelected
                            ? "bg-purple-600 text-white shadow-sm"
                            : "border-2 border-slate-300 text-transparent"
                        }`}
                      >
                        ✓
                      </div>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* ============================================================== */}
          {/* SCREEN 4: FITNESS EXPERIENCE */}
          {/* ============================================================== */}
          {step === 4 && (
            <motion.div
              key="step4"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.22 }}
              className="w-full space-y-4"
            >
              <div>
                <span className="text-[11px] font-black uppercase tracking-wider text-purple-700 bg-purple-100/90 border border-purple-200 px-3 py-1 rounded-full">
                  Step 4 · Experience
                </span>
                <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-2 font-display">
                  Where are you in your fitness journey?
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  We adapt initial workout volume, weights, and exercise progression to your background.
                </p>
              </div>

              {/* 3 Distinct Athletic Experience Tier Cards */}
              <div className="space-y-3 pt-1">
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
                      className={`w-full p-4 sm:p-5 rounded-3xl border text-left transition-all cursor-pointer shadow-xs min-h-[80px] ${
                        isSelected
                          ? exp.activeRing
                          : "bg-white border-slate-200/90 hover:border-slate-300 hover:bg-slate-50/70"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span
                          className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border ${exp.badgeTheme}`}
                        >
                          {exp.levelBadge}
                        </span>
                        <div
                          className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-black shrink-0 ${
                            isSelected
                              ? "bg-purple-600 text-white shadow-sm"
                              : "border-2 border-slate-300 text-transparent"
                          }`}
                        >
                          ✓
                        </div>
                      </div>

                      <h4 className="text-base font-black text-slate-900">{exp.title}</h4>
                      <p className="text-xs text-slate-500 font-medium leading-relaxed mt-1">
                        {exp.desc}
                      </p>

                      <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center gap-1.5 text-[11px] font-extrabold text-purple-700">
                        <Award className="w-3.5 h-3.5" />
                        <span>{exp.highlight}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* ============================================================== */}
          {/* SCREEN 5: WORKOUT PREFERENCES */}
          {/* ============================================================== */}
          {step === 5 && (
            <motion.div
              key="step5"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.22 }}
              className="w-full space-y-4"
            >
              <div>
                <span className="text-[11px] font-black uppercase tracking-wider text-purple-700 bg-purple-100/90 border border-purple-200 px-3 py-1 rounded-full">
                  Step 5 · Workout Style
                </span>
                <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-2 font-display">
                  Let's make workouts fit your life.
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  Configure your preferred environment, training frequency, and available gear.
                </p>
              </div>

              {/* 1. Location Selector (Segmented) */}
              <div className="space-y-1.5">
                <label className="text-xs font-black text-slate-700 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-purple-600" /> Training Location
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
                        className={`p-3 rounded-2xl text-xs font-black border transition-all cursor-pointer min-h-[48px] text-center ${
                          isSel
                            ? "bg-purple-600 text-white border-purple-600 shadow-sm"
                            : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        {loc.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. Days Per Week (Responsive 3 or 6 columns with no text clipping) */}
              <div className="space-y-1.5 pt-1">
                <label className="text-xs font-black text-slate-700 flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-lime-600" /> Weekly Target Days
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center">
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
                        className={`px-2 py-2.5 rounded-2xl text-xs font-black border transition-all cursor-pointer min-h-[44px] flex items-center justify-center ${
                          isSel
                            ? "bg-lime-500 text-slate-950 border-lime-500 shadow-xs font-extrabold"
                            : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        {d === "Flexible" ? "Flexible" : `${d} days`}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3. Preferred Duration */}
              <div className="space-y-1.5 pt-1">
                <label className="text-xs font-black text-slate-700 flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-cyan-600" /> Session Duration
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
                        className={`p-2.5 rounded-2xl text-xs font-black border transition-all cursor-pointer min-h-[48px] ${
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

              {/* 4. Available Equipment (Min 44px touch targets) */}
              <div className="space-y-1.5 pt-1">
                <label className="text-xs font-black text-slate-700">
                  Available Equipment <span className="text-slate-400 font-normal">(optional)</span>
                </label>
                <div className="flex flex-wrap gap-2">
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
                        className={`px-3.5 py-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer min-h-[44px] flex items-center justify-center ${
                          isSel
                            ? "bg-purple-100 text-purple-900 border-purple-300 font-extrabold"
                            : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        {isSel ? `✓ ${eq}` : eq}
                      </button>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}

          {/* ============================================================== */}
          {/* SCREEN 6: NUTRITION FUEL PREFERENCES */}
          {/* ============================================================== */}
          {step === 6 && (
            <motion.div
              key="step6"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.22 }}
              className="w-full space-y-4"
            >
              <div>
                <span className="text-[11px] font-black uppercase tracking-wider text-purple-700 bg-purple-100/90 border border-purple-200 px-3 py-1 rounded-full">
                  Step 6 · Nutrition Fuel
                </span>
                <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-2 font-display">
                  How do you prefer to fuel your body?
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  We customize daily macro targets, protein goals, and meal templates.
                </p>
              </div>

              {/* Dietary Style Cards */}
              <div className="space-y-1.5">
                <label className="text-xs font-black text-slate-700 flex items-center gap-1.5">
                  <UtensilsCrossed className="w-4 h-4 text-lime-600" /> Diet Style
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {[
                    { id: "non_vegetarian", label: "Non-Vegetarian", badge: "High Protein" },
                    { id: "vegetarian", label: "Vegetarian", badge: "Plant Based" },
                    { id: "eggetarian", label: "Eggetarian", badge: "Egg + Veg" },
                    { id: "vegan", label: "Vegan", badge: "100% Plant" },
                    { id: "other", label: "Flexible / Other", badge: "Balanced" },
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
                        className={`p-3 rounded-2xl border text-left transition-all cursor-pointer min-h-[56px] flex flex-col justify-between ${
                          isSel
                            ? "bg-lime-50/90 border-lime-600 ring-2 ring-lime-600/25"
                            : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        <span className="text-xs font-black text-slate-900">{d.label}</span>
                        <span className="text-[10px] text-slate-400 font-bold uppercase">{d.badge}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Nutrition Objective */}
              <div className="space-y-1.5 pt-1">
                <label className="text-xs font-black text-slate-700">Primary Nutrition Objective</label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: "muscle_gain", label: "Muscle Gain", desc: "High protein & slight surplus" },
                    { id: "weight_loss", label: "Weight Loss", desc: "Sustainable calorie deficit" },
                    { id: "maintenance", label: "Maintenance", desc: "Energy balance & recovery" },
                    { id: "general_healthy", label: "Healthy Habits", desc: "Micros, fiber & hydration" },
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
                        className={`p-3 rounded-2xl border text-left transition-all cursor-pointer min-h-[54px] ${
                          isSel
                            ? "bg-purple-50/90 border-purple-600 ring-2 ring-purple-600/25"
                            : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        <h5 className="text-xs font-black text-slate-900">{obj.label}</h5>
                        <span className="text-[11px] text-slate-500 leading-tight block mt-0.5">
                          {obj.desc}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Food Restrictions / Allergies (Min 44px touch targets) */}
              <div className="space-y-1.5 pt-1">
                <label className="text-xs font-black text-slate-700">
                  Food Allergies & Restrictions <span className="text-slate-400 font-normal">(optional)</span>
                </label>
                <div className="flex flex-wrap gap-2">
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
                        className={`px-3.5 py-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer min-h-[44px] flex items-center justify-center ${
                          isSel
                            ? "bg-amber-100 text-amber-900 border-amber-300 font-black"
                            : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        {isSel ? `✓ ${res}` : res}
                      </button>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}

          {/* ============================================================== */}
          {/* SCREEN 7: ACCOUNT CREATION & CREDENTIALS */}
          {/* ============================================================== */}
          {step === 7 && (
            <motion.div
              key="step7"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.22 }}
              className="w-full space-y-4"
            >
              <div>
                <span className="text-[11px] font-black uppercase tracking-wider text-emerald-800 bg-emerald-100/90 border border-emerald-300 px-3 py-1 rounded-full">
                  Step 7 · Secure Account
                </span>
                <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-2 font-display">
                  You're almost there.
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  Create your login credentials to protect your workout records and streak progress.
                </p>
              </div>

              {/* Profile Summary Strip */}
              <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 flex items-center justify-between shadow-xs">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 shadow-xs ${selectedAvatarObj.bgClass}`}
                  >
                    <AvatarIcon className={`w-5 h-5 ${selectedAvatarObj.iconClass}`} />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-xs font-black text-slate-900 truncate">{formData.name}</h4>
                    <p className="text-[11px] text-purple-700 font-bold truncate">
                      {primaryGoalObj.title} · {formData.experienceLevel}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-black text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-xl border border-emerald-200 shrink-0">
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
                    className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-start gap-2.5"
                  >
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <span>{submitError}</span>
                  </motion.div>
                )}
              </AnimatePresence>

              <form onSubmit={handleFinalSubmit} className="space-y-3.5">
                {/* Email Field with Live Availability Feedback */}
                <div className="space-y-1">
                  <label className="block text-xs font-black text-slate-700 uppercase tracking-wider">
                    Email Address <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    inputMode="email"
                    autoComplete="email"
                    placeholder="name@example.com"
                    value={formData.email}
                    onChange={(e) => handleEmailChange(e.target.value)}
                    className={`w-full min-h-[50px] px-4 rounded-2xl bg-white border text-slate-900 placeholder:text-slate-400 focus:outline-none text-base sm:text-sm font-semibold shadow-xs transition-all ${
                      emailStatus.available === false
                        ? "border-rose-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20"
                        : emailStatus.available === true
                        ? "border-emerald-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                        : "border-slate-200 focus:border-purple-600 focus:ring-2 focus:ring-purple-600/20"
                    }`}
                  />
                  {emailStatus.checking && (
                    <span className="text-[11px] text-slate-400 font-medium">Checking email availability...</span>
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
                    <span className="text-[11px] text-emerald-600 font-bold block">✓ Email is available</span>
                  )}
                </div>

                {/* Password Field */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-black text-slate-700 uppercase tracking-wider">
                      Password <span className="text-rose-500">*</span>
                    </label>
                    {passwordStrength.label && (
                      <span className={`text-[11px] font-black ${passwordStrength.textColor}`}>
                        {passwordStrength.label}
                      </span>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={6}
                      autoComplete="new-password"
                      placeholder="At least 6 characters"
                      value={formData.password}
                      onChange={(e) => setFormData((p) => ({ ...p, password: e.target.value }))}
                      className="w-full min-h-[50px] pl-4 pr-12 rounded-2xl bg-white border border-slate-200 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-purple-600 focus:ring-2 focus:ring-purple-600/20 text-base sm:text-sm font-semibold shadow-xs"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((p) => !p)}
                      className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] rounded-xl text-slate-400 hover:text-slate-700 flex items-center justify-center cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  {/* 4-Bar Strength Meter */}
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
                  <label className="block text-xs font-black text-slate-700 uppercase tracking-wider">
                    Confirm Password <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      required
                      minLength={6}
                      autoComplete="new-password"
                      placeholder="Re-enter password"
                      value={formData.confirmPassword}
                      onChange={(e) => setFormData((p) => ({ ...p, confirmPassword: e.target.value }))}
                      className={`w-full min-h-[50px] pl-4 pr-12 rounded-2xl bg-white border text-slate-900 placeholder:text-slate-400 focus:outline-none text-base sm:text-sm font-semibold shadow-xs ${
                        formData.confirmPassword && formData.password !== formData.confirmPassword
                          ? "border-rose-400 focus:border-rose-500"
                          : "border-slate-200 focus:border-purple-600 focus:ring-2 focus:ring-purple-600/20"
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

                {/* Terms Agreement (Min 44px Touch Target) */}
                <div className="pt-1">
                  <label className="flex items-center gap-3 p-2 rounded-xl text-xs text-slate-600 font-medium cursor-pointer hover:bg-slate-100/70 transition-colors min-h-[44px]">
                    <input
                      type="checkbox"
                      required
                      checked={formData.termsAccepted}
                      onChange={(e) => setFormData((p) => ({ ...p, termsAccepted: e.target.checked }))}
                      className="w-5 h-5 rounded-md border-slate-300 text-purple-600 focus:ring-purple-500 cursor-pointer shrink-0"
                    />
                    <span className="leading-snug">
                      I agree to FitTogether's{" "}
                      <span className="text-purple-700 font-bold underline">Terms of Service</span> and{" "}
                      <span className="text-purple-700 font-bold underline">Privacy Policy</span>.
                    </span>
                  </label>
                </div>

                {/* Submit Action */}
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
                    className="w-full min-h-[54px] font-black text-sm shadow-xl shadow-purple-600/25 cursor-pointer justify-center rounded-2xl"
                  >
                    <ShieldCheck className="w-5 h-5 mr-2 stroke-[2.5]" />
                    <span>Complete Registration & Launch Profile</span>
                  </Button>
                </div>
              </form>
            </motion.div>
          )}

          {/* ============================================================== */}
          {/* SCREEN 8: CELEBRATORY COMPLETION SCREEN */}
          {/* ============================================================== */}
          {step === 8 && (
            <motion.div
              key="step8"
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.35, ease: "easeOut" }}
              className="w-full space-y-6 sm:space-y-8 my-auto text-center"
            >
              {/* Dynamic Animated Avatar Medallion */}
              <div className="relative inline-flex items-center justify-center">
                <div
                  className={`w-24 h-24 sm:w-28 sm:h-28 rounded-3xl flex items-center justify-center p-4 shadow-2xl ${selectedAvatarObj.bgClass} ring-4 ring-white`}
                >
                  <AvatarIcon className={`w-12 h-12 sm:w-14 sm:h-14 ${selectedAvatarObj.iconClass} animate-bounce`} />
                </div>
                <span className="absolute -bottom-2 -right-2 w-9 h-9 rounded-full bg-emerald-500 text-white flex items-center justify-center font-black text-base shadow-lg ring-2 ring-white">
                  ✓
                </span>
              </div>

              <div className="space-y-1.5 max-w-md mx-auto">
                <span className="text-[11px] font-black uppercase tracking-wider text-emerald-800 bg-emerald-100 px-3 py-1 rounded-full border border-emerald-300">
                  Profile Activated
                </span>
                <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight font-display mt-2">
                  You're in. Let's get stronger.
                </h1>
                <p className="text-sm text-slate-600 font-medium">
                  Welcome to FitTogether, <strong className="text-slate-900">{formData.name}</strong>! Your fitness identity is initialized.
                </p>
              </div>

              {/* 3 Summary Badges */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-left">
                <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Primary Target</span>
                  <strong className="text-xs font-black text-purple-700 capitalize">
                    {primaryGoalObj.title}
                  </strong>
                </div>

                <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Profile Setup</span>
                  <strong className="text-xs font-black text-lime-800">
                    {profileCompletionPercent}% Configured
                  </strong>
                </div>

                <div className="col-span-2 sm:col-span-1 p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Day 1 Streak</span>
                  <strong className="text-xs font-black text-orange-600 flex items-center gap-1">
                    <Flame className="w-3.5 h-3.5 fill-orange-500" /> Ready to Log
                  </strong>
                </div>
              </div>

              {/* Final CTA into Application */}
              <div className="pt-2">
                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  onClick={() => {
                    haptics.goal();
                    navigate("/");
                  }}
                  className="w-full min-h-[56px] font-black text-base shadow-xl shadow-purple-600/30 cursor-pointer justify-center rounded-2xl"
                >
                  <span>Start FitTogether</span>
                  <ArrowRight className="w-5 h-5 ml-2 stroke-[2.5]" />
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* ============================================================== */}
      {/* FIXED PINNED BOTTOM ACTION BAR (Steps 1 to 6) */}
      {/* ============================================================== */}
      {step >= 1 && step <= 6 && (
        <div className="fixed bottom-0 left-0 right-0 z-30 w-full bg-white/95 backdrop-blur-md border-t border-slate-200/80 px-4 sm:px-6 py-3 pb-[max(env(safe-area-inset-bottom),14px)] shadow-lg">
          <div className="max-w-xl mx-auto flex items-center gap-3">
            <Button
              type="button"
              variant="primary"
              size="lg"
              disabled={step === 1 && !formData.name.trim()}
              onClick={handleNext}
              className="w-full min-h-[52px] font-black text-sm sm:text-base shadow-lg shadow-purple-600/20 cursor-pointer justify-center rounded-2xl"
            >
              <span>
                {step === 1 && "Continue to Body Baseline"}
                {step === 2 && "Continue to Fitness Goals"}
                {step === 3 && "Continue to Experience"}
                {step === 4 && "Continue to Workout Style"}
                {step === 5 && "Continue to Nutrition Fuel"}
                {step === 6 && "Continue to Final Step"}
              </span>
              <ArrowRight className="w-4 h-4 ml-1.5 stroke-[2.5]" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default FitnessRegistrationOnboarding;
