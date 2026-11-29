import React, { useState } from "react";
import {
  Moon,
  Sun,
  Clock,
  Trash2,
  Edit2,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Calendar,
  Zap,
  ShieldCheck,
  Smartphone,
  ExternalLink,
} from "lucide-react";
import { GlassCard } from "../ui/GlassCard";
import { Button } from "../ui/Button";
import { haptics } from "../../motion/Haptics";

const FEELING_EMOJIS = {
  exhausted: "😫",
  tired: "🥱",
  normal: "🙂",
  refreshed: "🌿",
  energized: "⚡",
};

export const SleepHistoryTab = ({
  logs = [],
  pagination = {},
  onPageChange,
  onEditLog,
  onDeleteLog,
  isDeleting = false,
  onOpenLogModal,
}) => {
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);

  const formatTime = (iso) => {
    if (!iso) return "--:--";
    try {
      return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    } catch (_) {
      return "--:--";
    }
  };

  return (
    <div className="space-y-4">
      {/* 1. Header with Pagination */}
      <div className="flex items-center justify-between px-1">
        <div>
          <h3 className="text-sm font-black text-slate-900 tracking-tight">
            Recorded Sleep Sessions ({pagination.total || 0})
          </h3>
          <span className="text-xs text-slate-500 font-medium">History of nights and daytime power naps</span>
        </div>

        {pagination.totalPages > 1 && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => {
                haptics.tick();
                onPageChange(Math.max(1, pagination.page - 1));
              }}
              className="w-8 h-8 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none flex items-center justify-center cursor-pointer transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-black text-slate-700 px-1 font-mono">
              {pagination.page} / {pagination.totalPages}
            </span>
            <button
              type="button"
              disabled={!pagination.hasMore}
              onClick={() => {
                haptics.tick();
                onPageChange(pagination.page + 1);
              }}
              className="w-8 h-8 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none flex items-center justify-center cursor-pointer transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* 2. History List */}
      {logs.length === 0 ? (
        <GlassCard className="p-8 text-center bg-white border border-slate-200/90 rounded-3xl space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-center mx-auto">
            <Moon className="w-6 h-6 stroke-[2]" />
          </div>
          <div>
            <h4 className="text-sm font-black text-slate-900">No sleep records found</h4>
            <p className="text-xs text-slate-500 max-w-xs mx-auto mt-0.5">
              Log your nightly bedtime and wake-up times to track recovery over time.
            </p>
          </div>
          <Button
            size="sm"
            variant="violet"
            onClick={onOpenLogModal}
            className="text-xs font-black cursor-pointer shadow-sm"
          >
            Log Sleep Record →
          </Button>
        </GlassCard>
      ) : (
        <div className="space-y-2.5">
          {logs.map((log) => {
            const isNap = log.sessionType === "nap";
            const durationH = Math.floor(log.durationMinutes / 60);
            const durationM = log.durationMinutes % 60;
            const isConfirming = deleteConfirmId === log._id;

            return (
              <GlassCard
                key={log._id}
                className="p-3.5 sm:p-4 bg-white border border-slate-200/90 rounded-2xl shadow-2xs hover:border-slate-300 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                {/* Left: Session Badge & Times */}
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                      isNap
                        ? "bg-amber-100 text-amber-700 border border-amber-200"
                        : "bg-indigo-100 text-indigo-700 border border-indigo-200"
                    }`}
                  >
                    {isNap ? <Zap className="w-5 h-5 fill-current" /> : <Moon className="w-5 h-5 stroke-[2.5]" />}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black text-slate-900">{log.date}</span>
                      <span
                        className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                          isNap
                            ? "bg-amber-50 text-amber-800 border-amber-200"
                            : "bg-indigo-50 text-indigo-800 border-indigo-200"
                        }`}
                      >
                        {isNap ? "Nap" : "Night Sleep"}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
                      <span>{formatTime(log.bedtime)} → {formatTime(log.wakeTime)}</span>
                      <span>•</span>
                      <span className="font-extrabold text-slate-700">
                        {durationH}h {durationM}m
                      </span>
                    </div>

                    {log.notes && (
                      <p className="text-[11px] text-slate-600 font-medium mt-1 truncate max-w-sm italic">
                        "{log.notes}"
                      </p>
                    )}
                  </div>
                </div>

                {/* Right: Quality Rating, Feeling Chip & Action Controls */}
                <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 shrink-0">
                  <div className="flex items-center gap-2">
                    {/* Quality badge */}
                    <span className="text-xs font-bold px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700">
                      ★ {log.quality || 3}/5
                    </span>

                    {/* Feeling badge */}
                    {log.morningFeeling && (
                      <span className="text-xs font-bold px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700 capitalize flex items-center gap-1">
                        <span>{FEELING_EMOJIS[log.morningFeeling] || "🙂"}</span>
                        <span className="hidden xs:inline">{log.morningFeeling}</span>
                      </span>
                    )}
                  </div>

                  {/* Edit & Delete Actions */}
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onEditLog(log)}
                      className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-indigo-50 text-slate-600 hover:text-indigo-700 flex items-center justify-center cursor-pointer transition-colors"
                      title="Edit Record"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>

                    {isConfirming ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={() => onDeleteLog(log._id)}
                          className="px-2 py-1 rounded-xl bg-rose-600 text-white text-[10px] font-black hover:bg-rose-700 cursor-pointer"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteConfirmId(null)}
                          className="w-6 h-6 rounded-xl bg-slate-100 text-slate-600 text-xs font-bold flex items-center justify-center cursor-pointer"
                        >
                          ✕
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          haptics.tick();
                          setDeleteConfirmId(log._id);
                        }}
                        className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-400 hover:text-rose-600 flex items-center justify-center cursor-pointer transition-colors"
                        title="Delete Record"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}

      {/* 3. Future Health Platform Sync & Privacy Card */}
      <GlassCard className="p-4 sm:p-5 bg-gradient-to-r from-slate-50 to-indigo-50/50 border border-slate-200/90 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
            <Smartphone className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-black text-slate-900">Health Connect &amp; Apple Health</span>
              <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">
                Manual Mode Ready
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              FitTogether tracks sleep manually with zero background battery drain. Native sync connectors can be activated once permission is authorized.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 shrink-0 self-end sm:self-auto">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>Private to You</span>
        </div>
      </GlassCard>
    </div>
  );
};

export default SleepHistoryTab;
