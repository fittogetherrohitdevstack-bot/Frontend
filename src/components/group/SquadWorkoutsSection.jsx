import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { squadWorkoutApi, workoutApi } from "../../api/endpoints";
import { GlassCard } from "../ui/GlassCard";
import { Button } from "../ui/Button";
import { Avatar } from "../ui/Avatar";
import { Skeleton } from "../ui/Skeleton";
import { SquadSubmissionReviewModal } from "../workouts/SquadSubmissionReviewModal";
import {
  Dumbbell,
  Clock,
  Check,
  X,
  Send,
  Inbox,
  Users,
  ArrowUpRight,
  ChevronRight,
  Eye,
  Sparkles,
} from "lucide-react";
import { haptics } from "../../motion/Haptics";
import { toast } from "sonner";

const SUB_TABS = [
  { id: "pending", label: "Pending for Me", icon: Inbox },
  { id: "sent", label: "Sent by Me", icon: Send },
  { id: "activity", label: "Squad Activity", icon: Users },
  { id: "mine", label: "My Workouts", icon: Dumbbell },
];

export const SquadWorkoutsSection = ({
  groupId,
  currentUserId,
  initialSubTab = "pending",
  initialSubmissionId = null,
}) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [subTab, setSubTab] = useState(
    SUB_TABS.some((t) => t.id === initialSubTab) ? initialSubTab : "pending"
  );
  const [selectedSubmission, setSelectedSubmission] = useState(null);
  const [isReviewOpen, setIsReviewOpen] = useState(false);

  useEffect(() => {
    if (initialSubTab && SUB_TABS.some((t) => t.id === initialSubTab)) {
      setSubTab(initialSubTab);
    }
  }, [initialSubTab]);

  const { data: pendingData, isLoading: isPendingLoading } = useQuery({
    queryKey: ["squad-workouts-pending", groupId],
    queryFn: async () => {
      const res = await squadWorkoutApi.getPending(groupId ? { groupId } : {});
      return res.data?.data || { submissions: [], pendingCount: 0 };
    },
    refetchInterval: 20000,
  });

  const { data: sentData = [], isLoading: isSentLoading } = useQuery({
    queryKey: ["squad-workouts-sent", groupId],
    queryFn: async () => {
      const res = await squadWorkoutApi.getSent(groupId ? { groupId } : {});
      return res.data?.data?.submissions || [];
    },
  });

  const { data: activityData = [], isLoading: isActivityLoading } = useQuery({
    queryKey: ["squad-workouts-activity", groupId],
    queryFn: async () => {
      const res = await squadWorkoutApi.getActivity(groupId ? { groupId } : {});
      return res.data?.data?.activities || [];
    },
    enabled: !!groupId,
  });

  const { data: myRecentHistory = [], isLoading: isMineLoading } = useQuery({
    queryKey: ["workout-history-squad-tab"],
    queryFn: async () => {
      const res = await workoutApi.getHistory({ limit: 8 });
      return res.data?.data?.sessions || [];
    },
    enabled: subTab === "mine",
  });

  const { data: pendingIntentions = [] } = useQuery({
    queryKey: ["workout-intentions"],
    queryFn: async () => {
      const res = await workoutApi.getIntentions({ status: "pending" });
      return res.data?.data?.intentions || [];
    },
    enabled: subTab === "mine",
  });

  const pendingSubmissions = pendingData?.submissions || [];

  // Deep-link auto open when coming from notification click
  useEffect(() => {
    if (!initialSubmissionId) return;
    const allKnown = [...pendingSubmissions, ...sentData, ...activityData];
    const match = allKnown.find((s) => String(s._id) === String(initialSubmissionId));
    if (match) {
      setSelectedSubmission(match);
      setIsReviewOpen(true);
    } else {
      squadWorkoutApi
        .getSubmissionById(initialSubmissionId)
        .then((res) => {
          if (res.data?.data?.submission) {
            setSelectedSubmission(res.data.data.submission);
            setIsReviewOpen(true);
          }
        })
        .catch(() => {});
    }
  }, [initialSubmissionId, pendingSubmissions.length]);

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ["squad-workouts-pending"] });
    queryClient.invalidateQueries({ queryKey: ["squad-workouts-sent"] });
    queryClient.invalidateQueries({ queryKey: ["squad-workouts-activity"] });
    queryClient.invalidateQueries({ queryKey: ["workout-history"] });
    queryClient.invalidateQueries({ queryKey: ["workout-history-squad-tab"] });
    queryClient.invalidateQueries({ queryKey: ["workout-dashboard"] });
    queryClient.invalidateQueries({ queryKey: ["workout-intentions"] });
    queryClient.invalidateQueries({ queryKey: ["group-dashboard"] });
    queryClient.invalidateQueries({ queryKey: ["group-leaderboard"] });
    queryClient.invalidateQueries({ queryKey: ["notifications"] });
  };

  const acceptMutation = useMutation({
    mutationFn: ({ id, payload }) => squadWorkoutApi.accept(id, payload),
    onSuccess: (res) => {
      haptics.goal();
      const prs = res.data?.data?.newPersonalRecords || [];
      toast.success(
        prs.length > 0
          ? `Workout approved & saved with ${prs.length} new PR!`
          : "Workout approved & added to your official history!"
      );
      setIsReviewOpen(false);
      setSelectedSubmission(null);
      invalidateAll();
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || "Failed to accept workout");
      invalidateAll();
    },
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }) => squadWorkoutApi.reject(id, { reason }),
    onSuccess: () => {
      toast.info("Workout submission declined");
      setIsReviewOpen(false);
      setSelectedSubmission(null);
      invalidateAll();
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || "Failed to decline submission");
      invalidateAll();
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (id) => squadWorkoutApi.cancel(id),
    onSuccess: () => {
      toast.info("Pending submission cancelled");
      setIsReviewOpen(false);
      setSelectedSubmission(null);
      invalidateAll();
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || "Failed to cancel submission");
    },
  });

  const renderStatusPill = (status) => {
    const styles =
      status === "pending"
        ? "bg-amber-100 text-amber-800 border-amber-200"
        : status === "accepted"
        ? "bg-emerald-100 text-emerald-800 border-emerald-200"
        : status === "rejected"
        ? "bg-rose-100 text-rose-800 border-rose-200"
        : "bg-slate-100 text-slate-500 border-slate-200";
    return (
      <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full border ${styles}`}>
        {status}
      </span>
    );
  };

  return (
    <div className="space-y-4">
      {/* Sub-navigation bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
        {SUB_TABS.map((t) => {
          const Icon = t.icon;
          const active = subTab === t.id;
          const count = t.id === "pending" ? pendingSubmissions.length : 0;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                haptics.tick();
                setSubTab(t.id);
              }}
              className={`px-3 py-2 rounded-2xl text-xs font-extrabold whitespace-nowrap border flex items-center gap-1.5 transition-all cursor-pointer shrink-0 min-h-[40px] ${
                active
                  ? "bg-purple-600 text-white border-purple-600 shadow-xs"
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
              {count > 0 && (
                <span
                  className={`min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-black inline-flex items-center justify-center ${
                    active ? "bg-white text-purple-700" : "bg-amber-400 text-slate-950"
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* 1. PENDING FOR ME */}
      {subTab === "pending" && (
        <div className="space-y-3">
          {isPendingLoading ? (
            <Skeleton className="h-32 w-full rounded-3xl" />
          ) : pendingSubmissions.length === 0 ? (
            <GlassCard className="p-6 text-center space-y-2 rounded-3xl border-dashed">
              <Inbox className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-black text-slate-900">No pending squad workouts</p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                When a squad mate logs a workout for you during a shared session, it will appear
                here for your review before entering your official history.
              </p>
            </GlassCard>
          ) : (
            pendingSubmissions.map((sub) => (
              <GlassCard
                key={sub._id}
                className="p-3.5 sm:p-4 rounded-3xl border-amber-200/90 bg-white/95 space-y-3"
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar
                      src={sub.submitterId?.profileImage}
                      name={sub.submitterId?.name}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-purple-700 truncate">
                        {sub.submitterId?.name || "Squad Mate"} recorded for you
                      </p>
                      <h4 className="text-sm font-black text-slate-900 truncate">
                        {sub.workoutName}
                      </h4>
                      <p className="text-[11px] font-bold text-slate-500">
                        {sub.date} • {(sub.exercises || []).length} exercises •{" "}
                        {sub.durationMinutes || 45}m
                      </p>
                    </div>
                  </div>
                  {renderStatusPill(sub.status)}
                </div>

                {/* Quick exercise preview */}
                <div className="flex flex-wrap gap-1.5">
                  {(sub.exercises || []).slice(0, 4).map((ex, i) => (
                    <span
                      key={i}
                      className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700"
                    >
                      {ex.name} ({(ex.sets || []).length})
                    </span>
                  ))}
                  {(sub.exercises || []).length > 4 && (
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-slate-100 text-slate-500">
                      +{sub.exercises.length - 4} more
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 pt-1">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      haptics.tick();
                      setSelectedSubmission(sub);
                      setIsReviewOpen(true);
                    }}
                    className="justify-center text-xs font-black min-h-[40px]"
                  >
                    <Eye className="w-3.5 h-3.5 mr-1" /> Review &amp; Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="primary"
                    isLoading={
                      acceptMutation.isPending && acceptMutation.variables?.id === sub._id
                    }
                    onClick={() => acceptMutation.mutate({ id: sub._id, payload: {} })}
                    className="justify-center text-xs font-black min-h-[40px]"
                  >
                    <Check className="w-3.5 h-3.5 mr-1 stroke-[3]" /> Quick Accept
                  </Button>
                </div>
              </GlassCard>
            ))
          )}
        </div>
      )}

      {/* 2. SENT BY ME */}
      {subTab === "sent" && (
        <div className="space-y-3">
          {isSentLoading ? (
            <Skeleton className="h-32 w-full rounded-3xl" />
          ) : sentData.length === 0 ? (
            <GlassCard className="p-6 text-center space-y-2 rounded-3xl border-dashed">
              <Send className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-black text-slate-900">No workouts sent to mates yet</p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Start a workout session and select squad mates under &ldquo;Who are you recording this
                workout for?&rdquo; to collaborate live.
              </p>
              <div className="pt-2">
                <Button size="sm" onClick={() => navigate("/workouts")}>
                  Open Workouts
                </Button>
              </div>
            </GlassCard>
          ) : (
            sentData.map((sub) => (
              <GlassCard
                key={sub._id}
                className="p-3.5 rounded-3xl bg-white/95 border-slate-200/90 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Avatar
                    src={sub.recipientId?.profileImage}
                    name={sub.recipientId?.name}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className="text-xs font-black text-slate-900 truncate">
                        To {sub.recipientId?.name || "Squad Mate"}
                      </p>
                      {renderStatusPill(sub.status)}
                    </div>
                    <p className="text-xs font-bold text-slate-700 truncate">
                      {sub.workoutName} • {(sub.exercises || []).length} exercises
                    </p>
                    <p className="text-[11px] text-slate-400 font-medium">{sub.date}</p>
                    {sub.status === "rejected" && sub.rejectionReason && (
                      <p className="text-[11px] font-semibold text-rose-600 mt-0.5 truncate">
                        Reason: {sub.rejectionReason}
                      </p>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    haptics.tick();
                    setSelectedSubmission(sub);
                    setIsReviewOpen(true);
                  }}
                  className="px-2.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-extrabold text-slate-700 shrink-0 cursor-pointer"
                >
                  View
                </button>
              </GlassCard>
            ))
          )}
        </div>
      )}

      {/* 3. SQUAD ACTIVITY */}
      {subTab === "activity" && (
        <div className="space-y-3">
          {isActivityLoading ? (
            <Skeleton className="h-32 w-full rounded-3xl" />
          ) : activityData.length === 0 ? (
            <GlassCard className="p-6 text-center space-y-2 rounded-3xl border-dashed">
              <Users className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-black text-slate-900">
                No collaborative workout logs in this squad yet
              </p>
              <p className="text-xs text-slate-500">
                Collaborative sessions logged together will appear here cleanly.
              </p>
            </GlassCard>
          ) : (
            activityData.map((act) => (
              <GlassCard
                key={act._id}
                className="p-3.5 rounded-3xl bg-white/95 border-slate-200/90 flex items-center justify-between gap-2.5"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Avatar
                    src={act.submitterId?.profileImage}
                    name={act.submitterId?.name}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-800 leading-snug">
                      <strong>{act.submitterId?.name || "Member"}</strong> logged{" "}
                      <strong>{act.workoutName}</strong> for{" "}
                      <strong>{act.recipientId?.name || "Squad Mate"}</strong>
                    </p>
                    <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                      {act.date} • {(act.exercises || []).length} exercises •{" "}
                      {act.durationMinutes || 45} min
                    </p>
                  </div>
                </div>
                {renderStatusPill(act.status)}
              </GlassCard>
            ))
          )}
        </div>
      )}

      {/* 4. MY WORKOUTS */}
      {subTab === "mine" && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h4 className="text-sm font-black text-slate-900">My Recent Workouts</h4>
              <p className="text-xs text-slate-500">
                Includes your personal sessions and approved squad sessions
              </p>
            </div>
            <Button size="sm" onClick={() => navigate("/workouts")}>
              Open Full Workouts <ChevronRight className="w-3.5 h-3.5 ml-1" />
            </Button>
          </div>

          {pendingIntentions.length > 0 && (
            <GlassCard className="p-3.5 rounded-3xl bg-amber-50/80 border-amber-200 space-y-2">
              <p className="text-[11px] font-black uppercase tracking-wider text-amber-800 flex items-center gap-1">
                <ArrowUpRight className="w-3.5 h-3.5" /> Planned Next-Workout Weight Updates
              </p>
              <div className="flex flex-wrap gap-1.5">
                {pendingIntentions.map((intent) => (
                  <span
                    key={intent._id}
                    className="text-xs font-bold px-2.5 py-1 rounded-xl bg-white border border-amber-200 text-amber-950"
                  >
                    {intent.exerciseName}:{" "}
                    <strong>
                      {intent.proposedWeight != null ? `${intent.proposedWeight} kg` : "Bump"}
                    </strong>
                  </span>
                ))}
              </div>
            </GlassCard>
          )}

          {isMineLoading ? (
            <Skeleton className="h-32 w-full rounded-3xl" />
          ) : myRecentHistory.length === 0 ? (
            <GlassCard className="p-6 text-center text-xs text-slate-500 rounded-3xl">
              No completed workouts recorded yet.
            </GlassCard>
          ) : (
            myRecentHistory.map((sess) => (
              <GlassCard
                key={sess._id}
                className="p-3.5 rounded-3xl bg-white/95 border-slate-200/90 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-xs sm:text-sm font-black text-slate-900 truncate">
                      {sess.workoutName}
                    </p>
                    {sess.submittedByUserId?.name && (
                      <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                        Submitted by {sess.submittedByUserId.name} • Approved
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] font-bold text-slate-500 mt-0.5">
                    {sess.date} • {sess.durationMinutes || 0} min • {sess.totalVolumeKg || 0} kg vol
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate("/workouts?tab=history")}
                  className="text-xs font-bold text-purple-700 hover:underline shrink-0 cursor-pointer"
                >
                  Details →
                </button>
              </GlassCard>
            ))
          )}
        </div>
      )}

      {/* Detailed Review / Edit / Approval Modal */}
      <SquadSubmissionReviewModal
        submission={selectedSubmission}
        open={isReviewOpen}
        onOpenChange={setIsReviewOpen}
        currentUserId={currentUserId}
        onAccept={(id, payload) => acceptMutation.mutate({ id, payload })}
        onReject={(id, reason) => rejectMutation.mutate({ id, reason })}
        onCancel={(id) => cancelMutation.mutate(id)}
        isAccepting={acceptMutation.isPending}
        isRejecting={rejectMutation.isPending}
        isCancelling={cancelMutation.isPending}
      />
    </div>
  );
};

export default SquadWorkoutsSection;
