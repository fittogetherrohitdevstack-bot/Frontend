import React, { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Button } from "../components/ui/Button";
import { GlassCard } from "../components/ui/GlassCard";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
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
            : "Invalid email or password.")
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
    <div className="min-h-screen bg-[#F4F6FB] text-slate-900 flex flex-col justify-center items-center px-4 py-8 relative overflow-hidden selection:bg-lime-500 selection:text-white">
      {/* Background Ambient Mesh Blobs (Soft Pastel) */}
      <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-purple-200/35 blur-[120px] pointer-events-none animate-blob-1" />
      <div className="absolute top-1/3 -right-32 w-[26rem] h-[26rem] rounded-full bg-lime-200/35 blur-[130px] pointer-events-none animate-blob-2" />

      <div className="max-w-md w-full space-y-6 relative z-10">
        {/* Branding */}
        <div className="text-center space-y-2">
          <div className="inline-flex w-16 h-16 rounded-3xl bg-slate-900 items-center justify-center p-2.5 shadow-xl shadow-slate-900/20 mb-2 ring-1 ring-slate-800/40">
            <img
              src="/apple-touch-icon.png"
              alt="FitTogether Logo"
              className="w-full h-full object-contain"
            />
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            FitTogether
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 max-w-xs mx-auto font-medium">
            Your goals. Your diet. Your squad. One shared fitness journey.
          </p>
        </div>

        {/* Login Form Card */}
        <GlassCard glow="lime" className="p-6 sm:p-8 bg-white/95 border-slate-200/90 shadow-lg">
          <div className="mb-4">
            <h2 className="text-lg font-black text-slate-900">Sign In to Your Account</h2>
            <p className="text-xs text-slate-500">Welcome back! Pick up your streaks and sessions.</p>
          </div>

          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="mb-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold leading-relaxed"
              >
                {error}
              </motion.div>
            )}
          </AnimatePresence>

          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
                Email Address
              </label>
              <input
                type="email"
                name="email"
                inputMode="email"
                required
                value={formData.email}
                onChange={handleChange}
                placeholder="name@example.com"
                className="w-full min-h-[46px] px-4 rounded-2xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-purple-500 focus:bg-white focus:shadow-xs transition-all text-sm font-medium"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-bold text-purple-700 hover:text-purple-800 transition-colors cursor-pointer"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  required
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="••••••••"
                  className="w-full min-h-[46px] pl-4 pr-11 rounded-2xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-purple-500 focus:bg-white focus:shadow-xs transition-all text-sm font-medium"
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
              className="w-full mt-2 min-h-[48px] font-extrabold text-sm shadow-md cursor-pointer justify-center"
            >
              <span>Sign In to FitTogether</span>
              <ArrowRight className="w-4 h-4 ml-1" />
            </Button>
          </form>

          {/* Switch to Interactive Onboarding / Registration */}
          <div className="mt-5 pt-4 border-t border-slate-100 text-center">
            <button
              type="button"
              onClick={() => {
                haptics.tick();
                setIsLogin(false);
                setError("");
              }}
              className="min-h-[44px] px-3 py-2 text-xs font-bold text-slate-600 hover:text-purple-700 transition-colors cursor-pointer inline-flex items-center justify-center gap-1 group"
            >
              <span>New to FitTogether?</span>
              <span className="text-purple-700 font-black group-hover:underline">
                Start Onboarding Journey →
              </span>
            </button>
          </div>
        </GlassCard>
      </div>
    </div>
  );
};

export default AuthPage;
