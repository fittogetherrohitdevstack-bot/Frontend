import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { AppLayout } from "../components/layout/AppLayout";
import { AuthPage } from "../pages/AuthPage";
import { ForgotPasswordPage } from "../pages/ForgotPasswordPage";
import { DashboardPage } from "../pages/DashboardPage";
import { DietPage } from "../pages/DietPage";
import { DailyTrackerPage } from "../pages/DailyTrackerPage";
import { WorkoutsPage } from "../pages/WorkoutsPage";
import { WaterPage } from "../pages/WaterPage";
import { ProgressPage } from "../pages/ProgressPage";
import { GroupPage } from "../pages/GroupPage";
import { LeaderboardPage } from "../pages/LeaderboardPage";
import { ChallengesPage } from "../pages/ChallengesPage";
import { BadgesPage } from "../pages/BadgesPage";
import { ProfilePage } from "../pages/ProfilePage";
import { WeightPage } from "../pages/WeightPage";
import { MeasurementsPage } from "../pages/MeasurementsPage";
import { PhotosPage } from "../pages/PhotosPage";
import { ReminderSettingsPage } from "../pages/ReminderSettingsPage";
import { NotificationsPage } from "../pages/NotificationsPage";
import { JoinSquadPage } from "../pages/JoinSquadPage";
import { SquadMomentsPage } from "../pages/SquadMomentsPage";
import { SquadChatPage } from "../pages/SquadChatPage";
import { SleepPage } from "../pages/SleepPage";
import { SkinCarePage } from "../pages/SkinCarePage";
import { HairCarePage } from "../pages/HairCarePage";
import { WardrobePage } from "../pages/WardrobePage";
import { QuickOnboardingModal } from "../components/onboarding/QuickOnboardingModal";

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F4F6FB] flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-lime-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return (
    <>
      {children}
      <QuickOnboardingModal />
    </>
  );
};

export const AppRoutes = () => {
  const { isAuthenticated, isLoading } = useAuth();

  return (
    <Routes>
      {/* Public Invite Join Link (Phase 7) */}
      <Route path="/join/:code" element={<JoinSquadPage />} />

      {/* Public Route */}
      <Route
        path="/login"
        element={
          isLoading ? (
            <div className="min-h-screen bg-[#F4F6FB] flex items-center justify-center">
              <div className="w-10 h-10 border-4 border-lime-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : isAuthenticated ? (
            <Navigate to="/" replace />
          ) : (
            <AuthPage defaultMode="login" />
          )
        }
      />
      <Route
        path="/register"
        element={
          isLoading ? (
            <div className="min-h-screen bg-[#F4F6FB] flex items-center justify-center">
              <div className="w-10 h-10 border-4 border-lime-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <AuthPage defaultMode="register" />
          )
        }
      />
      <Route
        path="/onboarding"
        element={
          isLoading ? (
            <div className="min-h-screen bg-[#F4F6FB] flex items-center justify-center">
              <div className="w-10 h-10 border-4 border-lime-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <AuthPage defaultMode="register" />
          )
        }
      />

      {/* Public Password Recovery Routes */}
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password/:token" element={<ForgotPasswordPage />} />

      {/* Protected App Routes */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="diet" element={<DietPage />} />
        <Route path="tracker" element={<DailyTrackerPage />} />
        <Route path="workouts" element={<WorkoutsPage />} />
        <Route path="sleep" element={<SleepPage />} />
        <Route path="skin" element={<SkinCarePage />} />
        <Route path="hair" element={<HairCarePage />} />
        <Route path="wardrobe" element={<WardrobePage />} />
        <Route path="water" element={<WaterPage />} />
        <Route path="progress" element={<ProgressPage />} />
        <Route path="photos" element={<PhotosPage />} />
        <Route path="weight" element={<WeightPage />} />
        <Route path="measurements" element={<MeasurementsPage />} />
        <Route path="moments" element={<SquadMomentsPage />} />
        <Route path="group" element={<GroupPage />} />
        <Route path="leaderboard" element={<LeaderboardPage />} />
        <Route path="challenges" element={<ChallengesPage />} />
        <Route path="badges" element={<BadgesPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="chat" element={<SquadChatPage />} />
        <Route path="chat/:squadId" element={<SquadChatPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="settings/reminders" element={<ReminderSettingsPage />} />
        <Route path="copy-history" element={<Navigate to="/progress?copy=true" replace />} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};
