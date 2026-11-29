import React, { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Button } from "../components/ui/Button";
import { GlassCard } from "../components/ui/GlassCard";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Mail,
  Lock,
  Sparkles,
  AlertCircle,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { haptics } from "../motion/Haptics";
import { FitnessRegistrationOnboarding } from "../components/onboarding/FitnessRegistrationOnboarding";

export const AuthPage = ({ defaultMode = "login" }) => {
  const [searchParams] = useSearchParams();
  const urlMode = searchParams.get("mode");
  const inviteCode = searchParams.get("invite") || searchParams.get("code") || "";

  const { login } = useAuth();
  const [isLogin, setIsLogin] = useState(
    urlMode === "register" || defaultMode === "register" ? false : true
  );
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      const trimmedEmail = formData.email.trim();
      await login({ email: trimmedEmail, password: formData.password });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          (!err.response
            ? "Cannot reach server. Please ensure the backend server is running."
            : "Invalid email or password. Please try again.")
      );
    } finally {
      setIsLoading(false);
    }
  };

  // If registering, render the interactive, animated fitness onboarding experience
  if (!isLogin) {
    return (
      <FitnessRegistrationOnboarding
        onSwitchToLogin={() => {
          haptics.tick();
          setIsLogin(true);
          setError("");
        }}
        initialInviteCode={inviteCode}
      />
    );
  }

  return (
    <div className="min-h-[100dvh] bg-[#F4F6FB] text-slate-900 flex flex-col justify-center items-center px-3.5 sm:px-6 py-6 sm:py-10 relative overflow-x-hidden overflow-y-auto selection:bg-purple-500 selection:text-white">
      {/* Background Ambient Mesh Blobs (Soft Pastel) */}
      <div className="absolute -top-32 -left-32 w-80 sm:w-96 h-80 sm:h-96 rounded-full bg-purple-200/40 blur-[110px] pointer-events-none animate-blob-1" />
      <div className="absolute top-1/3 -right-32 w-72 sm:w-[26rem] h-72 sm:h-[26rem] rounded-full bg-lime-200/35 blur-[120px] pointer-events-none animate-blob-2" />
      <div className="absolute -bottom-24 left-1/4 w-64 sm:w-80 h-64 sm:h-80 rounded-full bg-cyan-200/30 blur-[100px] pointer-events-none animate-blob-3" />

      <div className="max-w-md w-full relative z-10 space-y-4 sm:space-y-6 my-auto">
        {/* Branding Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex w-14 h-14 sm:w-16 sm:h-16 rounded-3xl bg-slate-900 items-center justify-center p-2.5 shadow-xl shadow-slate-900/15 ring-1 ring-slate-800/40">
            <img
              src="/apple-touch-icon.png"
              alt="FitTogether Logo"
              className="w-full h-full object-contain"
            />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            FitTogether
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 max-w-xs mx-auto font-medium leading-relaxed px-2">
            Your personal fitness identity, progressive overload & squad habits.
          </p>
        </div>

        {/* Login Form Card */}
        <GlassCard glow="lime" className="p-4 sm:p-7 bg-white/95 border-slate-200/90 shadow-xl rounded-3xl space-y-4">
          {/* Quick Dual Segment Switcher (Sign In vs Register) */}
          <div className="grid grid-cols-2 p-1 rounded-2xl bg-slate-100/90 border border-slate-200/80">
            <button
              type="button"
              className="py-2.5 px-3 rounded-xl text-xs font-black bg-white text-slate-900 shadow-xs border border-slate-200/60 cursor-default"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                haptics.tick();
                setIsLogin(false);
                setError("");
              }}
              className="py-2.5 px-3 rounded-xl text-xs font-bold text-slate-500 hover:text-purple-700 hover:bg-white/60 transition-all cursor-pointer flex items-center justify-center gap-1"
            >
              <span>Get Started</span>
              <Sparkles className="w-3 h-3 text-purple-600" />
            </button>
          </div>

          <div>
            <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
              Welcome Back
            </h2>
            <p className="text-xs text-slate-500">
              Sign in with your email to view your workout streaks and meal logs.
            </p>
          </div>

          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.98 }}
                className="p-3 sm:p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-start gap-2.5 leading-snug"
              >
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span className="flex-1">{error}</span>
              </motion.div>
            )}
          </AnimatePresence>

          <form onSubmit={handleLoginSubmit} className="space-y-3.5">
            {/* Email Field */}
            <div className="space-y-1">
              <label className="block text-[11px] sm:text-xs font-extrabold text-slate-700 uppercase tracking-wider">
                Email Address
              </label>
              <div className="relative">
                <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="email"
                  name="email"
                  inputMode="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck="false"
                  required
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="name@example.com"
                  className="w-full min-h-[48px] sm:min-h-[50px] pl-10 pr-4 rounded-2xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-purple-500 focus:bg-white focus:ring-2 focus:ring-purple-500/20 text-base sm:text-sm font-semibold shadow-2xs transition-all"
                />
              </div>
            </div>

            {/* Password Field */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="block text-[11px] sm:text-xs font-extrabold text-slate-700 uppercase tracking-wider">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-extrabold text-purple-700 hover:text-purple-900 transition-colors cursor-pointer py-1"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  autoComplete="current-password"
                  required
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="••••••••"
                  className="w-full min-h-[48px] sm:min-h-[50px] pl-10 pr-12 rounded-2xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-purple-500 focus:bg-white focus:ring-2 focus:ring-purple-500/20 text-base sm:text-sm font-semibold shadow-2xs transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] rounded-xl text-slate-400 hover:text-slate-700 flex items-center justify-center cursor-pointer transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={isLoading}
              className="w-full min-h-[50px] font-black text-sm shadow-lg shadow-purple-600/20 cursor-pointer justify-center mt-1"
            >
              <span>Sign In to FitTogether</span>
              <ArrowRight className="w-4 h-4 ml-1.5" />
            </Button>
          </form>

          {/* New User Onboarding Spotlight Banner */}
          <div className="pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                haptics.tick();
                setIsLogin(false);
                setError("");
              }}
              className="w-full p-3.5 rounded-2xl bg-gradient-to-r from-purple-50 to-indigo-50/70 border border-purple-200/80 hover:border-purple-300 text-left transition-all cursor-pointer flex items-center justify-between group shadow-2xs"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-purple-600 text-white flex items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition-transform">
                  <Zap className="w-4 h-4 stroke-[2.5]" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-xs font-black text-slate-900 leading-tight">
                    New to FitTogether?
                  </h4>
                  <p className="text-[11px] text-purple-700 font-bold truncate">
                    Set up your fitness profile & goals →
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-purple-400 group-hover:text-purple-700 group-hover:translate-x-0.5 transition-all shrink-0" />
            </button>
          </div>
        </GlassCard>

        {/* Footer Security Badges */}
        <div className="flex items-center justify-center gap-4 text-[11px] font-bold text-slate-400">
          <span className="flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Secure 256-bit Login
          </span>
          <span>•</span>
          <span>FitTogether v1.0</span>
        </div>
      </div>
    </div>
  );
};

export default AuthPage;

