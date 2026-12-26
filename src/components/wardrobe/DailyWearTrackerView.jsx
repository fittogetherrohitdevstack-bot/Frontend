import React, { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { wardrobeApi } from "../../api/endpoints";
import { GlassCard } from "../ui/GlassCard";
import { Button } from "../ui/Button";
import { Skeleton } from "../ui/Skeleton";
import { ClothingCard } from "./ClothingCard";
import { ClothingThumb } from "./ClothingThumb";
import { LaundryStatusBadge } from "./LaundryStatusBadge";
import { formatShortDate } from "./wardrobeConstants";
import {
  CheckCircle2,
  Calendar,
  Trash2,
  Edit2,
  Save,
  X,
  AlertTriangle,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import { haptics } from "../../motion/Haptics";

export const DailyWearTrackerView = ({ todayStr, onChanged }) => {
  const queryClient = useQueryClient();
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [selectedIds, setSelectedIds] = useState([]);
  const [wearNote, setWearNote] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [editingLogId, setEditingLogId] = useState(null);
  const [editingNote, setEditingNote] = useState("");

  // Active wardrobe items for quick selection
  const { data: closetData, isLoading: isItemsLoading } = useQuery({
    queryKey: ["wardrobe-items-selector"],
    queryFn: async () => {
      const res = await wardrobeApi.listItems({ limit: 100, archived: "false", sort: "name" });
      return res.data?.data;
    },
  });

  // Wear logs for the selected date
  const { data: dayWearData, isLoading: isDayLoading } = useQuery({
    queryKey: ["wardrobe-wear-date", selectedDate],
    queryFn: async () => {
      const res = await wardrobeApi.getWearLogs({ date: selectedDate, limit: 100 });
      return res.data?.data;
    },
  });

  // Recent history across dates
  const { data: recentWearData } = useQuery({
    queryKey: ["wardrobe-wear-history"],
    queryFn: async () => {
      const res = await wardrobeApi.getWearLogs({ page: 1, limit: 25 });
      return res.data?.data;
    },
  });

  const allItems = closetData?.items || [];
  const dayLogs = dayWearData?.logs || [];
  const alreadyWornSet = useMemo(
    () => new Set(dayLogs.map((l) => String(l.clothingItemId?._id || l.clothingItemId))),
    [dayLogs]
  );

  const filteredItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return allItems.filter((it) => {
      if (!q) return true;
      return (
        String(it.name || "").toLowerCase().includes(q) ||
        String(it.category || "").toLowerCase().includes(q) ||
        String(it.color || "").toLowerCase().includes(q)
      );
    });
  }, [allItems, searchTerm]);

  const selectedUncleanCount = useMemo(
    () =>
      allItems.filter(
        (it) => selectedIds.includes(String(it._id)) && it.laundryStatus !== "Clean"
      ).length,
    [allItems, selectedIds]
  );

  const toggleSelect = (item) => {
    const id = String(item._id);
    if (alreadyWornSet.has(id)) {
      toast.info(`${item.name} is already logged on ${selectedDate}.`);
      return;
    }
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ["wardrobe-wear-date"] });
    queryClient.invalidateQueries({ queryKey: ["wardrobe-wear-history"] });
    queryClient.invalidateQueries({ queryKey: ["wardrobe-items-selector"] });
    queryClient.invalidateQueries({ queryKey: ["wardrobe-items"] });
    onChanged?.();
  };

  const logMutation = useMutation({
    mutationFn: () =>
      wardrobeApi.logWear({
        date: selectedDate,
        clothingItemIds: selectedIds,
        notes: wearNote.trim(),
      }),
    onSuccess: (res) => {
      haptics.goal();
      toast.success(res.data?.message || "Wear log saved!");
      setSelectedIds([]);
      setWearNote("");
      invalidateAll();
    },
    onError: (err) => toast.error(err.response?.data?.message || "Failed to log worn items."),
  });

  const updateLogMutation = useMutation({
    mutationFn: ({ id, notes }) => wardrobeApi.updateWearLog(id, { notes }),
    onSuccess: () => {
      toast.success("Wear note updated.");
      setEditingLogId(null);
      invalidateAll();
    },
    onError: (err) => toast.error(err.response?.data?.message || "Failed to update wear record."),
  });

  const deleteLogMutation = useMutation({
    mutationFn: (id) => wardrobeApi.deleteWearLog(id),
    onSuccess: () => {
      toast.info("Removed wear entry and recalculated item stats.");
      invalidateAll();
    },
    onError: (err) => toast.error(err.response?.data?.message || "Failed to remove wear record."),
  });

  return (
    <div className="space-y-4">
      {/* Date & Note Header */}
      <GlassCard className="p-4 rounded-3xl bg-white/95 border-slate-200/90 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div>
            <h2 className="text-base font-black text-slate-900 flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-slate-700" /> Daily Wear Tracker
            </h2>
            <p className="text-xs text-slate-500">
              Logging worn items updates wear counts and moves clothes to <strong>Dirty</strong>.
            </p>
          </div>
          <input
            type="date"
            aria-label="Select wear date"
            value={selectedDate}
            onChange={(e) => {
              setSelectedDate(e.target.value || todayStr);
              setSelectedIds([]);
            }}
            className="h-11 px-3 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-900"
          />
        </div>

        {/* Already Worn On Selected Date */}
        <div className="space-y-2 pt-2 border-t border-slate-100">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-500">
            Logged on {formatShortDate(selectedDate)} ({dayLogs.length})
          </h3>
          {isDayLoading ? (
            <Skeleton className="h-16 rounded-2xl" />
          ) : dayLogs.length === 0 ? (
            <p className="text-xs text-slate-400">No items logged yet for this date.</p>
          ) : (
            <div className="space-y-1.5">
              {dayLogs.map((log) => {
                const it = log.displayItem || {};
                const isEditing = editingLogId === log._id;
                return (
                  <div
                    key={log._id}
                    className="p-2.5 rounded-2xl bg-slate-50 border border-slate-200/70 flex items-center gap-2.5"
                  >
                    <ClothingThumb
                      src={it.image?.url}
                      alt={it.name}
                      colorHex={it.colorHex}
                      aspectClass="aspect-square"
                      roundedClass="rounded-xl"
                      showColorDot={false}
                      className="w-11 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-extrabold text-slate-900 truncate">
                          {it.name}
                        </span>
                        {log.itemDeleted ? (
                          <span className="text-[10px] font-bold text-slate-400">(deleted)</span>
                        ) : (
                          it.laundryStatus && <LaundryStatusBadge status={it.laundryStatus} compact />
                        )}
                      </div>
                      {isEditing ? (
                        <div className="flex items-center gap-1.5 mt-1">
                          <input
                            type="text"
                            value={editingNote}
                            onChange={(e) => setEditingNote(e.target.value)}
                            placeholder="Add note..."
                            className="flex-1 h-8 px-2.5 rounded-lg bg-white border border-slate-300 text-xs"
                          />
                          <button
                            type="button"
                            aria-label="Save note"
                            onClick={() => updateLogMutation.mutate({ id: log._id, notes: editingNote })}
                            className="p-1.5 rounded-lg bg-slate-900 text-white cursor-pointer"
                          >
                            <Save className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label="Cancel edit"
                            onClick={() => setEditingLogId(null)}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <p className="text-[11px] text-slate-500 truncate">
                          {log.notes || `${it.category || "Item"} · ${it.color || ""}`}
                        </p>
                      )}
                    </div>
                    {!isEditing && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          aria-label="Edit wear note"
                          onClick={() => {
                            setEditingLogId(log._id);
                            setEditingNote(log.notes || "");
                          }}
                          className="p-2 rounded-xl text-slate-500 hover:bg-slate-200/70 cursor-pointer"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label="Remove wear log"
                          onClick={() => deleteLogMutation.mutate(log._id)}
                          className="p-2 rounded-xl text-rose-500 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </GlassCard>

      {/* Select Clothes to Log */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h3 className="text-sm font-black text-slate-900">
            Select Clothes Worn ({selectedIds.length} selected)
          </h3>
          <div className="relative w-full sm:w-60">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter closet..."
              className="w-full h-10 pl-8 pr-3 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-900"
            />
          </div>
        </div>

        {selectedIds.length > 0 && (
          <GlassCard className="p-3 rounded-2xl bg-slate-900 text-white space-y-2.5">
            {selectedUncleanCount > 0 && (
              <p className="text-[11px] font-semibold text-amber-300 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                {selectedUncleanCount} selected item{selectedUncleanCount === 1 ? " is" : "s are"} currently marked Dirty, Washing, or Drying.
              </p>
            )}
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={wearNote}
                onChange={(e) => setWearNote(e.target.value)}
                placeholder="Optional note (e.g. Leg day, office meeting)"
                className="flex-1 h-10 px-3 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white placeholder:text-slate-400"
              />
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setSelectedIds([])}
                  className="text-xs text-slate-300 hover:bg-slate-800 min-h-[40px]"
                >
                  Clear
                </Button>
                <Button
                  type="button"
                  size="sm"
                  isLoading={logMutation.isPending}
                  onClick={() => logMutation.mutate()}
                  className="min-h-[40px] bg-lime-400 hover:bg-lime-300 text-slate-950 font-black flex-1 sm:flex-none"
                >
                  <CheckCircle2 className="w-4 h-4 mr-1" /> Save {selectedIds.length} Worn
                </Button>
              </div>
            </div>
          </GlassCard>
        )}

        {isItemsLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-52 rounded-3xl" />
            ))}
          </div>
        ) : filteredItems.length === 0 ? (
          <GlassCard className="p-6 rounded-3xl text-center text-xs text-slate-500">
            No wardrobe items available to select.
          </GlassCard>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3">
            {filteredItems.map((item) => {
              const id = String(item._id);
              const isAlready = alreadyWornSet.has(id);
              const isSelected = selectedIds.includes(id);
              return (
                <div key={id} className={isAlready ? "opacity-55" : ""}>
                  <ClothingCard
                    item={item}
                    selectable={!isAlready}
                    selected={isSelected}
                    onClick={toggleSelect}
                    footer={
                      isAlready ? (
                        <span className="block text-center text-[10px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl py-1">
                          Already Logged
                        </span>
                      ) : null
                    }
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Recent Wear History */}
      {(recentWearData?.logs || []).length > 0 && (
        <GlassCard className="p-4 rounded-3xl bg-white/95 border-slate-200/90 space-y-2.5">
          <h3 className="text-sm font-black text-slate-900">Recent Wear History</h3>
          <div className="divide-y divide-slate-100">
            {recentWearData.logs.slice(0, 10).map((log) => (
              <div key={log._id} className="py-2 flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0 border border-slate-300"
                    style={{ backgroundColor: log.displayItem?.colorHex || "#94A3B8" }}
                  />
                  <span className="font-bold text-slate-900 truncate">
                    {log.displayItem?.name || "Item"}
                  </span>
                  <span className="text-slate-400 truncate hidden sm:inline">
                    {log.displayItem?.category}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedDate(log.date)}
                  className="text-[11px] font-bold text-slate-500 hover:text-slate-900 shrink-0 cursor-pointer"
                >
                  {formatShortDate(log.date)}
                </button>
              </div>
            ))}
          </div>
        </GlassCard>
      )}
    </div>
  );
};

export default DailyWearTrackerView;
