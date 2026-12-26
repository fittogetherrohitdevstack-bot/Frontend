import React, { useState, useEffect } from "react";
import { Outlet, NavLink, useLocation, useNavigate } from "react-router-dom";
import { Header } from "./Header";
import { useSocket } from "../../context/SocketContext";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { dietApi, progressApi, chatApi, workoutApi } from "../../api/endpoints";
import {
  Home,
  UtensilsCrossed,
  Dumbbell,
  Users,
  User,
  Droplets,
  TrendingUp,
  Trophy,
  Award,
  Sparkles,
  Plus,
  X,
  Scale,
  Ruler,
  Compass,
  Camera,
  Bell,
  MessageSquare,
  Moon,
  Shirt,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { haptics } from "../../motion/Haptics";
import { pageVariants } from "../../motion/animationSystem";
import { toast } from "sonner";
import { NotificationPermissionPrompt } from "../notifications/NotificationPermissionPrompt";
import { VoiceAssistantOverlay } from "../voice/VoiceAssistantOverlay";
import { VoiceAssistantFloatingTrigger } from "../voice/VoiceAssistantFloatingTrigger";
import { notificationManager } from "../../services/notifications/notificationManager";
import { offlineSyncManager } from "../../services/offlineSync";

export const AppLayout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { liveEvent, clearLiveEvent } = useSocket();
  const [networkStatus, setNetworkStatus] = useState({
    isOnline: typeof navigator !== "undefined" ? navigator.onLine : true,
    pendingCount: 0,
  });

  useEffect(() => {
    return offlineSyncManager.subscribe((status) => {
      setNetworkStatus(status);
    });
  }, []);

  // Fetch summary to keep streak in header updated
  const { data: summaryData } = useQuery({
    queryKey: ["my-dashboard-summary"],
    queryFn: async () => {
      const res = await dietApi.getMyDashboard();
      return res.data?.data;
    },
    refetchInterval: 30000,
  });

  // Fetch unread chat message counts
  const { data: chatUnreadData } = useQuery({
    queryKey: ["chat-unread-counts"],
    queryFn: async () => {
      const res = await chatApi.getUnreadCounts();
      return res.data?.data;
    },
    refetchInterval: 20000,
  });
  const totalChatUnread = chatUnreadData?.totalUnread || 0;

  // Fetch active workout state for cross-page live resumption
  const { data: workoutDashboardData } = useQuery({
    queryKey: ["workout-dashboard"],
    queryFn: async () => {
      const res = await workoutApi.getDashboard();
      return res.data?.data;
    },
    staleTime: 15000,
  });
  const hasActiveWorkout = Boolean(
    workoutDashboardData?.hasActiveSession && workoutDashboardData?.activeSession
  );
  const activeWorkoutName =
    workoutDashboardData?.activeSession?.workoutName || "Live Workout";

  // Auto-dismiss live socket activity toast after 5s
  useEffect(() => {
    if (liveEvent) {
      const timer = setTimeout(() => {
        clearLiveEvent();
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [liveEvent, clearLiveEvent]);

  // Initialize unified cross-platform notification manager
  useEffect(() => {
    notificationManager.init(navigate);
  }, [navigate]);

  const primaryNavItems = [
    { label: "Home", to: "/", icon: Home, matchPaths: ["/"] },
    { label: "Workout", to: "/workouts", icon: Dumbbell, matchPaths: ["/workouts"] },
    { label: "Diet", to: "/diet", icon: UtensilsCrossed, matchPaths: ["/diet", "/tracker"] },
    {
      label: "Squad",
      to: "/group",
      icon: Users,
      matchPaths: ["/group", "/leaderboard", "/challenges", "/badges", "/moments", "/chat"],
      badge: totalChatUnread,
    },
    {
      label: "Profile",
      to: "/profile",
      icon: User,
      matchPaths: ["/profile", "/progress", "/weight", "/measurements", "/photos"],
    },
  ];

  const sidebarNavItems = [
    { label: "Home", to: "/", icon: Home },
    { label: "Workouts", to: "/workouts", icon: Dumbbell },
    { label: "Diet & Nutrition", to: "/diet", icon: UtensilsCrossed },
    { label: "Squad Hub", to: "/group", icon: Users, badge: totalChatUnread },
    { label: "Profile & Goals", to: "/profile", icon: User },
  ];

  const subNavItems = [
    { label: "Squad Chat", to: "/chat", icon: MessageSquare, color: "text-blue-600", badge: totalChatUnread },
    { label: "Skin Care", to: "/skin", icon: Sparkles, color: "text-pink-600" },
    { label: "Hair Care", to: "/hair", icon: Droplets, color: "text-teal-600" },
    { label: "Wardrobe", to: "/wardrobe", icon: Shirt, color: "text-slate-700" },
    { label: "Sleep & Recovery", to: "/sleep", icon: Moon, color: "text-indigo-600" },
    { label: "Body & Progress", to: "/progress", icon: TrendingUp, color: "text-emerald-600" },
    { label: "Reminders", to: "/settings/reminders", icon: Bell, color: "text-amber-500" },
  ];

  return (
    <div className="min-h-screen bg-[#F4F6FB] text-slate-900 flex flex-col antialiased selection:bg-lime-500 selection:text-white relative overflow-x-clip">
      {/* Ambient Drifting Mesh Blobs (Soft Pastel for Light Theme) */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-purple-200/35 blur-[130px] animate-blob-1" />
        <div className="absolute top-1/4 -right-32 w-[28rem] h-[28rem] rounded-full bg-lime-200/35 blur-[140px] animate-blob-2" />
        <div className="absolute bottom-10 left-1/3 w-80 h-80 rounded-full bg-cyan-200/35 blur-[130px] animate-blob-3" />
      </div>

      {/* Top Header */}
      <Header streakCount={summaryData?.streak || 0} />

      {/* Offline Alert Pill */}
      {!networkStatus.isOnline && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          className="fixed top-18 left-3 right-3 z-50 max-w-sm mx-auto p-2.5 px-3.5 rounded-2xl bg-amber-500 text-white font-bold text-xs shadow-lg flex items-center justify-between gap-2"
        >
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
            <span>Gym Offline Mode · Will sync when connected</span>
          </div>
          {networkStatus.pendingCount > 0 && (
            <span className="bg-amber-600 px-2 py-0.5 rounded-full text-[10px] font-black">
              {networkStatus.pendingCount} queued
            </span>
          )}
        </motion.div>
      )}

      {/* Main Container */}
      <div className="flex-1 flex max-w-7xl w-full mx-auto relative z-10">
        {/* Desktop Left Sidebar (Fixed & Non-Moving when Scrolling) */}
        <aside className="hidden lg:flex flex-col w-64 border-r border-slate-200/80 p-4 space-y-6 shrink-0 bg-white/80 backdrop-blur-md sticky top-16 self-start h-[calc(100dvh-4rem)] overflow-y-auto">
          <div className="space-y-1">
            <span className="text-[11px] font-black text-slate-400 uppercase tracking-widest px-3">
              Core
            </span>
            {sidebarNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.to;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => haptics.tick()}
                  className={`relative flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-bold transition-all ${
                    isActive
                      ? "text-slate-900 font-extrabold shadow-sm"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/80"
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="sidebar-active-pill"
                      transition={{ type: "spring", stiffness: 450, damping: 30 }}
                      className="absolute inset-0 bg-lime-100 border border-lime-300 rounded-2xl -z-10 shadow-xs"
                    />
                  )}
                  <Icon className={`w-5 h-5 shrink-0 ${isActive ? "text-lime-700" : ""}`} />
                  <span className="flex-1 truncate">{item.label}</span>
                  {item.badge > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-lime-500 text-slate-950 font-black text-[10px] animate-pulse shrink-0">
                      {item.badge > 99 ? "99+" : item.badge}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </div>

          <div className="space-y-1 pt-4 border-t border-slate-200/80">
            <span className="text-[11px] font-black text-slate-400 uppercase tracking-widest px-3">
              Explore
            </span>
            {subNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.to;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => haptics.tick()}
                  className={`flex items-center gap-3 px-3.5 py-2 rounded-2xl text-sm font-semibold transition-all ${
                    isActive
                      ? "bg-slate-100 text-slate-900 font-bold"
                      : "text-slate-500 hover:text-slate-900 hover:bg-slate-50"
                  }`}
                >
                  <Icon className={`w-4 h-4 ${item.color}`} />
                  <span className="flex-1 truncate">{item.label}</span>
                  {item.badge > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-lime-500 text-slate-950 font-black text-[10px] animate-pulse shrink-0">
                      {item.badge > 99 ? "99+" : item.badge}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </div>

          {/* Desktop Active Workout Banner */}
          {hasActiveWorkout && !location.pathname.startsWith("/workouts") && (
            <div className="pt-3 border-t border-slate-200/80">
              <button
                type="button"
                onClick={() => {
                  haptics.selection();
                  navigate("/workouts");
                }}
                className="w-full p-3 rounded-2xl bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-700 text-white shadow-md text-left transition-transform active:scale-98 cursor-pointer flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping shrink-0" />
                  <div className="min-w-0">
                    <span className="text-[10px] text-purple-200 font-bold block uppercase tracking-wider">
                      Active Workout
                    </span>
                    <h5 className="text-xs font-black truncate">{activeWorkoutName}</h5>
                  </div>
                </div>
                <span className="text-[10px] font-black bg-white/20 px-2 py-0.5 rounded-full shrink-0">
                  Resume →
                </span>
              </button>
            </div>
          )}
        </aside>

        {/* Center Content Body */}
        <main
          className={`flex-1 min-w-0 ${
            location.pathname.startsWith("/chat")
              ? "flex flex-col h-[calc(100dvh-4rem)] overflow-hidden p-0 pb-0 lg:pb-0"
              : "p-3 sm:p-6 pb-28 lg:pb-10"
          }`}
        >
          <motion.div
            key={location.pathname}
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="w-full"
          >
            <Outlet />
          </motion.div>
        </main>
      </div>

      {/* Real-time Socket Event Notification Pill */}
      <AnimatePresence>
        {liveEvent && (
          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-24 sm:bottom-8 right-3 sm:right-6 z-50 max-w-sm w-[calc(100%-1.5rem)] bg-white/95 border border-lime-300 shadow-[0_12px_40px_rgba(15,23,42,0.15)] rounded-3xl p-3.5 flex items-start gap-3.5 backdrop-blur-xl"
          >
            <div className="w-9 h-9 rounded-2xl bg-lime-100 border border-lime-300 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4 text-lime-700" />
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="text-[10px] font-black text-lime-700 tracking-widest uppercase">
                Squad Pulse
              </h4>
              <p className="text-xs text-slate-800 mt-0.5 leading-snug">
                <span className="font-bold text-slate-900">{liveEvent.userName}</span>{" "}
                {liveEvent.type === "meal" && `logged ${liveEvent.mealName} as ${liveEvent.status}!`}
                {liveEvent.type === "workout" && `completed ${liveEvent.workoutName}!`}
                {liveEvent.type === "water" && `crushed their hydration goal!`}
                {liveEvent.type === "badge" && `unlocked badge: ${liveEvent.badgeName}!`}
                {liveEvent.type === "challenge" && `joined ${liveEvent.challengeTitle}!`}
                {liveEvent.type === "challenge-created" && `launched challenge: ${liveEvent.title}!`}
                {liveEvent.type === "member-joined" && `joined the squad!`}
              </p>
            </div>
            <button
              onClick={clearLiveEvent}
              className="text-slate-400 hover:text-slate-700 text-xs font-semibold p-1"
            >
              ✕
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Active Workout Resumption Bar */}
      {hasActiveWorkout && !location.pathname.startsWith("/workouts") && !location.pathname.startsWith("/chat") && (
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 15 }}
          className="lg:hidden fixed bottom-20 left-3 right-3 z-35 max-w-md mx-auto"
        >
          <button
            type="button"
            onClick={() => {
              haptics.selection();
              navigate("/workouts");
            }}
            className="w-full p-2.5 px-3.5 rounded-2xl bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-700 text-white shadow-xl shadow-purple-600/30 flex items-center justify-between gap-2 border border-purple-400/40 cursor-pointer active:scale-98 transition-all"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping shrink-0" />
              <Dumbbell className="w-4 h-4 text-purple-200 shrink-0" />
              <div className="text-left min-w-0">
                <span className="text-[10px] text-purple-200 font-bold block uppercase tracking-wider leading-none">
                  Active Workout
                </span>
                <span className="text-xs font-black truncate block mt-0.5">
                  {activeWorkoutName}
                </span>
              </div>
            </div>
            <span className="text-[11px] font-black bg-white/20 hover:bg-white/30 px-2.5 py-1 rounded-xl shrink-0 flex items-center gap-1">
              Resume →
            </span>
          </button>
        </motion.div>
      )}

      {/* Symmetrical & Mobile-First 5-Pillar Bottom Navigation Bar (Hidden on chat pages) */}
      {!location.pathname.startsWith("/chat") && (
        <nav
          aria-label="Primary Navigation"
          className="lg:hidden fixed bottom-3 left-0 right-0 z-40 w-[calc(100%-1.25rem)] max-w-md mx-auto bg-white/95 backdrop-blur-2xl border border-slate-200/90 rounded-3xl p-1.5 shadow-[0_10px_35px_rgba(15,23,42,0.12),inset_0_1px_0_0_rgba(255,255,255,0.9)] flex items-center justify-between safe-bottom"
        >
          {primaryNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = item.matchPaths.some((p) => location.pathname === p);
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => haptics.tick()}
                className="relative flex-1 min-w-0 min-h-[48px] flex flex-col items-center justify-center py-1 px-1 rounded-2xl select-none transition-colors"
              >
                {isActive && (
                  <motion.div
                    layoutId="mobile-nav-indicator"
                    transition={{ type: "spring", stiffness: 500, damping: 32 }}
                    className="absolute inset-0 bg-lime-100 border border-lime-300 rounded-2xl shadow-xs"
                  />
                )}
                <motion.div
                  whileTap={{ scale: 0.82 }}
                  animate={{ scale: isActive ? 1.08 : 1 }}
                  transition={{ type: "spring", stiffness: 400, damping: 20 }}
                  className="relative z-10 flex flex-col items-center"
                >
                  <div className="relative">
                    <Icon
                      className={`w-5 h-5 transition-colors ${
                        isActive ? "text-lime-700 stroke-[2.5]" : "text-slate-400"
                      }`}
                    />
                    {item.badge > 0 && (
                      <span className="absolute -top-1 -right-2 px-1 py-0.2 rounded-full bg-lime-500 text-slate-950 text-[9px] font-black animate-pulse leading-none">
                        {item.badge > 9 ? "9+" : item.badge}
                      </span>
                    )}
                  </div>
                  <span
                    className={`text-[10px] font-bold tracking-tight transition-colors mt-0.5 truncate max-w-[56px] text-center ${
                      isActive ? "text-lime-800" : "text-slate-500"
                    }`}
                  >
                    {item.label}
                  </span>
                </motion.div>
              </NavLink>
            );
          })}
        </nav>
      )}

      {/* Hinglish Voice Assistant & Hands-Free Gym Controller */}
      <VoiceAssistantFloatingTrigger
        hasActiveWorkout={
          hasActiveWorkout &&
          !location.pathname.startsWith("/workouts") &&
          !location.pathname.startsWith("/chat")
        }
      />
      <VoiceAssistantOverlay />

      {/* Non-intrusive squad notification permission prompt */}
      <NotificationPermissionPrompt />
    </div>
  );
};

export default AppLayout;
