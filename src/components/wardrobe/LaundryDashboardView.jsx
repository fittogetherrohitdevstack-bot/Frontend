import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { wardrobeApi } from "../../api/endpoints";
import { GlassCard } from "../ui/GlassCard";
import { Button } from "../ui/Button";
import { Skeleton } from "../ui/Skeleton";
import { ClothingThumb } from "./ClothingThumb";
import { LaundryStatusBadge } from "./LaundryStatusBadge";
import {
  LAUNDRY_STATUS_STYLES,
  formatShortDate,
} from "./wardrobeConstants";
import { WashingMachine, Check, History } from "lucide-react";
import { toast } from "sonner";
import { haptics } from "../../motion/Haptics";

const LAUNDRY_TABS = [
  { id: "Dirty", label: "Dirty" },
  { id: "Washing", label: "Washing" },
  { id: "Drying", label: "Drying" },
  { id: "Clean", label: "Clean" },
  { id: "History", label: "History" },
];

export const LaundryDashboardView = ({ onChanged, onOpenItem }) => {
  const queryClient = useQueryClient();
  const [subTab, setSubTab] = useState("Dirty");
  const [selectedIds, setSelectedIds] = useState([]);

  const { data, isLoading } = useQuery({
    queryKey: ["wardrobe-laundry"],
    queryFn: async () => {
      const res = await wardrobeApi.getLaundry();
      return res.data?.data;
    },
  });

  const { data: historyData, isLoading: isHistoryLoading } = useQuery({
    queryKey: ["wardrobe-laundry-history"],
    queryFn: async () => {
      const res = await wardrobeApi.getLaundryHistory({ page: 1, limit: 40 });
      return res.data?.data;
    },
    enabled: subTab === "History",
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ["wardrobe-laundry"] });
    queryClient.invalidateQueries({ queryKey: ["wardrobe-laundry-history"] });
    onChanged?.();
  };

  const singleMutation = useMutation({
    mutationFn: ({ itemId, status }) => wardrobeApi.updateLaundryStatus(itemId, { status }),
    onSuccess: (res) => {
      haptics.tick();
      toast.success(res.data?.message || "Laundry status updated.");
      invalidateAll();
    },
    onError: (err) => toast.error(err.response?.data?.message || "Failed updating laundry status."),
  });

  const bulkMutation = useMutation({
    mutationFn: ({ itemIds, status }) => wardrobeApi.bulkUpdateLaundry({ itemIds, status }),
    onSuccess: (res) => {
      haptics.goal();
      toast.success(res.data?.message || "Updated laundry items.");
      setSelectedIds([]);
      invalidateAll();
    },
    onError: (err) => toast.error(err.response?.data?.message || "Bulk update failed."),
  });

  const counts = data?.counts || { dirty: 0, washing: 0, drying: 0, clean: 0 };
  const listByTab = {
    Dirty: data?.dirty || [],
    Washing: data?.washing || [],
    Drying: data?.drying || [],
    Clean: data?.clean || [],
  };

  const currentList = listByTab[subTab] || [];

  const toggleId = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const selectAllCurrent = () => {
    if (selectedIds.length === currentList.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(currentList.map((i) => String(i._id)));
    }
  };

  const countFor = (tabId) => {
    if (tabId === "Dirty") return counts.dirty;
    if (tabId === "Washing") return counts.washing;
    if (tabId === "Drying") return counts.drying;
    if (tabId === "Clean") return counts.clean;
    return null;
  };

  return (
    <div className="space-y-4">
      {/* Sub-Tabs */}
      <div className="grid grid-cols-5 bg-white border border-slate-200/90 rounded-2xl p-1 gap-1 shadow-xs">
        {LAUNDRY_TABS.map((t) => {
          const active = subTab === t.id;
          const cnt = countFor(t.id);
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setSubTab(t.id);
                setSelectedIds([]);
              }}
              className={`min-h-[40px] rounded-xl text-[11px] sm:text-xs font-bold flex flex-col sm:flex-row items-center justify-center sm:gap-1 cursor-pointer transition-colors ${
                active
                  ? "bg-slate-900 text-white shadow-xs"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              <span className="truncate">{t.label}</span>
              {cnt !== null && (
                <span
                  className={`text-[10px] font-black tabular-nums ${
                    active ? "text-lime-400" : "text-slate-400"
                  }`}
                >
                  {cnt}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* History Feed */}
      {subTab === "History" ? (
        <GlassCard className="p-4 rounded-3xl bg-white/95 border-slate-200/90 space-y-3">
          <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
            <History className="w-4 h-4 text-slate-600" /> Laundry Cycle History
          </h3>
          {isHistoryLoading ? (
            <Skeleton className="h-44 rounded-2xl" />
          ) : (historyData?.logs || []).length === 0 ? (
            <p className="text-xs text-slate-500">No laundry transitions logged yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {historyData.logs.map((log) => (
                <div key={log._id} className="py-2.5 flex items-center justify-between gap-2.5 text-xs">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-3 h-3 rounded-full border border-slate-300 shrink-0"
                      style={{ backgroundColor: log.itemSnapshot?.colorHex || "#94A3B8" }}
                    />
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 truncate">
                        {log.itemSnapshot?.name || "Item"}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {log.previousStatus} → <strong>{log.newStatus}</strong>
                        {log.notes ? ` · ${log.notes}` : ""}
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-400 shrink-0">
                    {formatShortDate(log.date)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      ) : isLoading ? (
        <div className="space-y-2.5">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-20 rounded-2xl" />
          ))}
        </div>
      ) : (
        <>
          {/* Bulk Actions Bar */}
          {currentList.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
              <button
                type="button"
                onClick={selectAllCurrent}
                className="text-xs font-bold text-slate-700 hover:text-slate-900 cursor-pointer flex items-center gap-1.5"
              >
                <span
                  className={`w-4 h-4 rounded border flex items-center justify-center ${
                    selectedIds.length === currentList.length && currentList.length > 0
                      ? "bg-slate-900 border-slate-900 text-lime-400"
                      : "bg-white border-slate-300"
                  }`}
                >
                  {selectedIds.length === currentList.length && currentList.length > 0 && (
                    <Check className="w-3 h-3 stroke-[3]" />
                  )}
                </span>
                Select all ({currentList.length})
              </button>

              {selectedIds.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {["Washing", "Drying", "Clean", "Dirty"]
                    .filter((s) => s !== subTab)
                    .map((target) => (
                      <Button
                        key={target}
                        type="button"
                        size="sm"
                        variant={target === "Clean" ? "primary" : "outline"}
                        isLoading={bulkMutation.isPending}
                        onClick={() =>
                          bulkMutation.mutate({ itemIds: selectedIds, status: target })
                        }
                        className="min-h-[36px] text-[11px] font-black px-2.5"
                      >
                        Mark {target} ({selectedIds.length})
                      </Button>
                    ))}
                </div>
              )}
            </div>
          )}

          {/* Items List */}
          {currentList.length === 0 ? (
            <GlassCard className="p-8 rounded-3xl bg-white/95 border-dashed border-slate-300 text-center space-y-2">
              <WashingMachine className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-black text-slate-800">
                No {subTab.toLowerCase()} items right now
              </p>
              <p className="text-xs text-slate-500">
                Clean → Dirty → Washing → Drying → Clean
              </p>
            </GlassCard>
          ) : (
            <div className="space-y-2">
              {currentList.map((item) => {
                const id = String(item._id);
                const checked = selectedIds.includes(id);
                const style = LAUNDRY_STATUS_STYLES[item.laundryStatus] || LAUNDRY_STATUS_STYLES.Clean;
                return (
                  <GlassCard
                    key={id}
                    className={`p-3 rounded-2xl bg-white/95 flex items-center gap-2.5 transition-colors ${
                      checked ? "border-slate-900 ring-1 ring-lime-400" : "border-slate-200/90"
                    }`}
                  >
                    <button
                      type="button"
                      aria-label={`Select ${item.name}`}
                      onClick={() => toggleId(id)}
                      className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 cursor-pointer ${
                        checked
                          ? "bg-slate-900 border-slate-900 text-lime-400"
                          : "bg-slate-50 border-slate-300 text-transparent"
                      }`}
                    >
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenItem?.(id)}
                      className="flex items-center gap-2.5 flex-1 min-w-0 text-left cursor-pointer"
                    >
                      <ClothingThumb
                        src={item.image?.url}
                        alt={item.name}
                        colorHex={item.colorHex}
                        aspectClass="aspect-square"
                        roundedClass="rounded-xl"
                        showColorDot={false}
                        className="w-12 shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">
                          {item.name}
                        </p>
                        <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                          <LaundryStatusBadge status={item.laundryStatus} compact />
                          <span className="text-[11px] text-slate-500 truncate">
                            {item.category}
                            {item.lastWashedAt ? ` · Washed ${formatShortDate(item.lastWashedAt)}` : ""}
                          </span>
                        </div>
                      </div>
                    </button>

                    <Button
                      type="button"
                      size="sm"
                      variant={style.nextStatus === "Clean" ? "primary" : "outline"}
                      isLoading={singleMutation.isPending && singleMutation.variables?.itemId === id}
                      onClick={() =>
                        singleMutation.mutate({ itemId: id, status: style.nextStatus })
                      }
                      className="min-h-[38px] text-[11px] font-black shrink-0 px-2.5"
                    >
                      {style.nextActionLabel}
                    </Button>
                  </GlassCard>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default LaundryDashboardView;
