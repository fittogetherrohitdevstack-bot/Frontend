import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "motion/react";
import {
  Moon,
  Sparkles,
  Plus,
  BarChart3,
  History,
  ShieldCheck,
  Info,
  X,
  Zap,
  Activity,
  Calendar,
} from "lucide-react";
import { sleepApi } from "../api/endpoints";
import { SleepDashboardHero } from "../components/sleep/SleepDashboardHero";
import { SleepChartsTab } from "../components/sleep/SleepChartsTab";
import { SleepHistoryTab } from "../components/sleep/SleepHistoryTab";
import { SleepLogModal } from "../components/sleep/SleepLogModal";
import { Button } from "../components/ui/Button";
import { GlassCard } from "../components/ui/GlassCard";
import { haptics } from "../motion/Haptics";
import { toast } from "sonner";

export const SleepPage = () => {
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState("dashboard"); // 'dashboard' | 'history'
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [editingLog, setEditingLog] = useState(null);
  const [showReadinessModal, setShowReadinessModal] = useState(false);
  const [selectedRange, setSelectedRange] = useState("30d");
  const [historyPage, setHistoryPage] = useState(1);

  // 1. Fetch Sleep Dashboard
  const {
    data: dashboardData,
    isLoading: isDashboardLoading,
    refetch: refetchDashboard,
  } = useQuery({
    queryKey: ["sleep-dashboard"],
    queryFn: async () => {
      const res = await sleepApi.getDashboard();
      return res.data?.data;
    },
    staleTime: 60000,
  });

  // 2. Fetch Sleep Analytics & Correlations
  const {
    data: analyticsData,
    isLoading: isAnalyticsLoading,
  } = useQuery({
    queryKey: ["sleep-analytics", selectedRange],
    queryFn: async () => {
      const res = await sleepApi.getAnalytics({ range: selectedRange });
      return res.data?.data;
    },
    staleTime: 60000,
  });

  // 3. Fetch Sleep History (paginated)
  const {
    data: historyData,
    isLoading: isHistoryLoading,
  } = useQuery({
    queryKey: ["sleep-history", historyPage],
    queryFn: async () => {
      const res = await sleepApi.getHistory({ page: historyPage, limit: 10 });
      return res.data?.data;
    },
    staleTime: 60000,
  });

  // Log Sleep Mutation
  const logSleepMutation = useMutation({
    mutationFn: (payload) => sleepApi.logSleep(payload),
    onSuccess: (res) => {
      haptics.goal();
      toast.success("Sleep session logged successfully! 🌙");
      queryClient.invalidateQueries({ queryKey: ["sleep-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["sleep-analytics"] });
      queryClient.invalidateQueries({ queryKey: ["sleep-history"] });
      queryClient.invalidateQueries({ queryKey: ["my-dashboard-summary"] });
      setIsLogModalOpen(false);
      setEditingLog(null);
    },
    onError: (err) => {
      haptics.warning();
      toast.error(err?.response?.data?.message || "Failed to log sleep");
    },
  });

  // Update Sleep Mutation
  const updateSleepMutation = useMutation({
    mutationFn: ({ id, payload }) => sleepApi.updateSleep(id, payload),
    onSuccess: () => {
      haptics.selection();
      toast.success("Sleep record updated! ✨");
      queryClient.invalidateQueries({ queryKey: ["sleep-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["sleep-analytics"] });
      queryClient.invalidateQueries({ queryKey: ["sleep-history"] });
      setIsLogModalOpen(false);
      setEditingLog(null);
    },
    onError: (err) => {
      haptics.warning();
      toast.error(err?.response?.data?.message || "Failed to update record");
    },
  });

  // Delete Sleep Mutation
  const deleteSleepMutation = useMutation({
    mutationFn: (id) => sleepApi.deleteSleep(id),
    onSuccess: () => {
      haptics.selection();
      toast.success("Record deleted");
      queryClient.invalidateQueries({ queryKey: ["sleep-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["sleep-analytics"] });
      queryClient.invalidateQueries({ queryKey: ["sleep-history"] });
    },
    onError: (err) => {
      haptics.warning();
      toast.error(err?.response?.data?.message || "Failed to delete record");
    },
  });

  const handleModalSubmit = (payload, isEditing, id) => {
    if (isEditing && id) {
      updateSleepMutation.mutate({ id, payload });
    } else {
      logSleepMutation.mutate(payload);
    }
  };

  const handleOpenEdit = (log) => {
    haptics.tick();
    setEditingLog(log);
    setIsLogModalOpen(true);
  };

  const targetHours = dashboardData?.targetHours || 8;

  return (
    <div className="max-w-4xl mx-auto space-y-3.5 sm:space-y-6 pb-28 sm:pb-14">
      {/* Top Header / Page Title Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-indigo-50 border border-indigo-200/80 text-indigo-600 flex items-center justify-center shadow-xs shrink-0">
              <Moon className="w-4 h-4 sm:w-5 sm:h-5 fill-indigo-500/20 stroke-[2.2]" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h1 className="text-lg sm:text-2xl font-black text-slate-900 tracking-tight">
                  Sleep &amp; Recovery
                </h1>
                <span className="px-1.5 py-0.5 rounded-full bg-indigo-100 text-indigo-700 text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider">
                  Private
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-500 font-medium">
                Optimize recovery, circadian rhythm &amp; athletic readiness
              </p>
            </div>
          </div>
        </div>

        {/* Action Button */}
        <div className="flex items-center gap-2 self-start sm:self-auto shrink-0 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => {
              haptics.tick();
              setEditingLog(null);
              setIsLogModalOpen(true);
            }}
            className="w-full sm:w-auto min-h-[38px] sm:min-h-[44px] px-3.5 py-1.5 sm:py-2 rounded-xl sm:rounded-2xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-black text-xs shadow-md shadow-indigo-600/20 flex items-center justify-center gap-1.5 cursor-pointer hover:brightness-105 active:scale-98 transition-all"
          >
            <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[3]" />
            <span>Record Sleep</span>
          </button>
        </div>
      </div>

      {/* Tabs Switcher Bar */}
      <div className="grid grid-cols-2 sm:inline-flex gap-1 p-1 bg-slate-200/70 rounded-xl sm:rounded-2xl w-full sm:w-fit">
        <button
          type="button"
          onClick={() => {
            haptics.tick();
            setActiveTab("dashboard");
          }}
          className={`flex items-center justify-center gap-1.5 px-3 py-2 sm:py-2.5 rounded-lg sm:rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === "dashboard"
              ? "bg-white text-slate-900 shadow-xs font-black"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <BarChart3 className="w-3.5 h-3.5" />
          <span>Dashboard & Trends</span>
        </button>

        <button
          type="button"
          onClick={() => {
            haptics.tick();
            setActiveTab("history");
          }}
          className={`flex items-center justify-center gap-1.5 px-3 py-2 sm:py-2.5 rounded-lg sm:rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === "history"
              ? "bg-white text-slate-900 shadow-xs font-black"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <History className="w-3.5 h-3.5" />
          <span>Log History</span>
          {historyData?.total > 0 && (
            <span className="px-1.5 py-0.2 rounded-full bg-slate-100 text-slate-700 text-[10px] font-extrabold">
              {historyData.total}
            </span>
          )}
        </button>
      </div>

      {/* Main Tab Content */}
      {activeTab === "dashboard" ? (
        <div className="space-y-6">
          {/* Dashboard Hero */}
          <SleepDashboardHero
            dashboardData={dashboardData}
            onOpenLogModal={() => {
              setEditingLog(null);
              setIsLogModalOpen(true);
            }}
            onOpenReadinessInfo={() => setShowReadinessModal(true)}
          />

          {/* Charts & Analytics */}
          <SleepChartsTab
            analyticsData={analyticsData}
            targetHours={targetHours}
            selectedRange={selectedRange}
            onRangeChange={(range) => setSelectedRange(range)}
            isLoading={isAnalyticsLoading}
          />
        </div>
      ) : (
        <SleepHistoryTab
          logs={historyData?.logs || []}
          pagination={historyData?.pagination || {}}
          onPageChange={(page) => setHistoryPage(page)}
          onEditLog={handleOpenEdit}
          onDeleteLog={(id) => deleteSleepMutation.mutate(id)}
          isDeleting={deleteSleepMutation.isPending}
          onOpenLogModal={() => {
            setEditingLog(null);
            setIsLogModalOpen(true);
          }}
        />
      )}

      {/* Sleep Log Modal (Create / Edit) */}
      <SleepLogModal
        open={isLogModalOpen}
        onClose={() => {
          setIsLogModalOpen(false);
          setEditingLog(null);
        }}
        onSubmit={handleModalSubmit}
        isSubmitting={logSleepMutation.isPending || updateSleepMutation.isPending}
        initialData={editingLog}
        targetHours={targetHours}
      />

      {/* Transparent Readiness Formula Explanation Modal */}
      <AnimatePresence>
        {showReadinessModal && (
          <div className="fixed inset-0 z-[999] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowReadinessModal(false)}
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="relative w-full max-w-md bg-white border border-slate-200/90 rounded-3xl p-5 shadow-2xl z-10 space-y-4 max-h-[85vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-center">
                    <Zap className="w-4 h-4 fill-indigo-500/20" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-slate-900">
                      Recovery Readiness Score
                    </h3>
                    <p className="text-[10px] text-slate-500">
                      Transparent daily formula · Non-medical
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowReadinessModal(false)}
                  className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">
                Your daily Readiness Score (0–100) measures how prepared your body and nervous system are for training today, based strictly on your recorded sleep:
              </p>

              <div className="space-y-2.5">
                <div className="p-3 rounded-2xl bg-indigo-50/60 border border-indigo-100 flex items-start gap-3">
                  <div className="w-6 h-6 rounded-lg bg-indigo-600 text-white flex items-center justify-center text-xs font-black shrink-0 mt-0.5">
                    50%
                  </div>
                  <div className="min-w-0">
                    <h5 className="text-xs font-black text-slate-900">Sleep Duration Ratio</h5>
                    <p className="text-[11px] text-slate-600 mt-0.5">
                      Actual hours slept divided by your personal target ({targetHours}h). 7.5h–8.5h yields maximum points.
                    </p>
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-violet-50/60 border border-violet-100 flex items-start gap-3">
                  <div className="w-6 h-6 rounded-lg bg-violet-600 text-white flex items-center justify-center text-xs font-black shrink-0 mt-0.5">
                    30%
                  </div>
                  <div className="min-w-0">
                    <h5 className="text-xs font-black text-slate-900">Subjective Sleep Quality</h5>
                    <p className="text-[11px] text-slate-600 mt-0.5">
                      Your 1–5 star rating of how deep and uninterrupted your rest felt throughout the night.
                    </p>
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-emerald-50/60 border border-emerald-100 flex items-start gap-3">
                  <div className="w-6 h-6 rounded-lg bg-emerald-600 text-white flex items-center justify-center text-xs font-black shrink-0 mt-0.5">
                    20%
                  </div>
                  <div className="min-w-0">
                    <h5 className="text-xs font-black text-slate-900">Morning Wake Feeling</h5>
                    <p className="text-[11px] text-slate-600 mt-0.5">
                      How energized you feel upon waking (Energized 100%, Refreshed 85%, Normal 70%, Tired 45%, Exhausted 20%).
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <Button
                  variant="primary"
                  onClick={() => setShowReadinessModal(false)}
                  className="w-full text-xs font-black"
                >
                  Got It
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
