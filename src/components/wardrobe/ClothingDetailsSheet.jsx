import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Sheet } from "../ui/Sheet";
import { Button } from "../ui/Button";
import { Skeleton } from "../ui/Skeleton";
import { wardrobeApi } from "../../api/endpoints";
import { ClothingThumb } from "./ClothingThumb";
import { LaundryStatusBadge } from "./LaundryStatusBadge";
import {
  LAUNDRY_STATUSES,
  formatShortDate,
  formatCurrency,
} from "./wardrobeConstants";
import {
  Edit2,
  Trash2,
  Archive,
  CheckCircle2,
  Calendar,
  WashingMachine,
  Sparkles,
} from "lucide-react";

export const ClothingDetailsSheet = ({
  itemId,
  open,
  onOpenChange,
  onEdit,
  onDelete,
  onToggleArchive,
  onWearToday,
  onChangeLaundryStatus,
  isMutating = false,
}) => {
  const [confirmDelete, setConfirmDelete] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["wardrobe-item-detail", itemId],
    queryFn: async () => {
      const res = await wardrobeApi.getItem(itemId);
      return res.data?.data;
    },
    enabled: Boolean(open && itemId),
  });

  const item = data?.item;
  const wearHistory = data?.wearHistory || [];
  const laundryHistory = data?.laundryHistory || [];
  const outfits = data?.outfits || [];

  return (
    <Sheet
      open={open}
      onOpenChange={(val) => {
        if (!val) setConfirmDelete(false);
        onOpenChange(val);
      }}
      title={item?.name || "Clothing Details"}
      description={item ? `${item.category} · ${item.usageType} · ${item.season}` : ""}
    >
      {isLoading || !item ? (
        <div className="space-y-3 py-4">
          <Skeleton className="h-44 w-full rounded-2xl" />
          <Skeleton className="h-12 w-full rounded-2xl" />
          <Skeleton className="h-24 w-full rounded-2xl" />
        </div>
      ) : (
        <div className="space-y-4 pt-1 pb-5">
          {/* Top Hero */}
          <div className="flex gap-3.5">
            <ClothingThumb
              src={item.image?.url}
              alt={item.name}
              colorHex={item.colorHex}
              className="w-28 shrink-0"
              aspectClass="aspect-[4/5]"
            />
            <div className="flex-1 min-w-0 space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                <LaundryStatusBadge status={item.laundryStatus} />
                {item.isArchived && (
                  <span className="px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 text-[10px] font-bold">
                    Archived
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">
                    Total Wears
                  </span>
                  <span className="font-black text-slate-900 text-sm tabular-nums">
                    {item.totalWears || 0}
                  </span>
                </div>
                <div className="p-2 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">
                    Last Worn
                  </span>
                  <span className="font-bold text-slate-800 text-xs">
                    {formatShortDate(item.lastWornAt)}
                  </span>
                </div>
              </div>

              <div className="text-xs text-slate-600 space-y-0.5">
                <p className="flex items-center gap-1.5">
                  <span
                    className="w-3 h-3 rounded-full border border-slate-300 shrink-0"
                    style={{ backgroundColor: item.colorHex || "#94A3B8" }}
                  />
                  <span className="font-semibold text-slate-800">{item.color}</span>
                  {item.secondaryColor && <span>/ {item.secondaryColor}</span>}
                </p>
                {(item.brand || item.size) && (
                  <p className="text-[11px] text-slate-500">
                    {[item.brand, item.size ? `Size ${item.size}` : ""].filter(Boolean).join(" · ")}
                  </p>
                )}
                {item.purchasePrice !== null && item.purchasePrice !== undefined && (
                  <p className="text-[11px] font-semibold text-slate-700">
                    {formatCurrency(item.purchasePrice)}
                    {item.costPerWear !== null ? ` · ${formatCurrency(item.costPerWear)}/wear` : " · 0 wears yet"}
                  </p>
                )}
              </div>
            </div>
          </div>

          {item.notes && (
            <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200/80 rounded-2xl p-3 leading-relaxed">
              {item.notes}
            </p>
          )}

          {/* Quick Actions */}
          <div className="space-y-2">
            <Button
              type="button"
              variant="primary"
              isLoading={isMutating}
              onClick={() => onWearToday?.(item)}
              className="w-full min-h-[44px] font-black"
            >
              <CheckCircle2 className="w-4 h-4 mr-1.5" /> Log Worn Today
            </Button>

            <div className="grid grid-cols-4 gap-1.5">
              {LAUNDRY_STATUSES.map((status) => {
                const active = item.laundryStatus === status;
                return (
                  <button
                    key={status}
                    type="button"
                    disabled={isMutating || active}
                    onClick={() => onChangeLaundryStatus?.(item._id, status)}
                    className={`min-h-[38px] rounded-xl border text-[11px] font-bold transition-colors cursor-pointer ${
                      active
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    {status}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Outfits referencing item */}
          {outfits.length > 0 && (
            <div className="space-y-1.5">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> Saved Outfits ({outfits.length})
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {outfits.map((o) => (
                  <span
                    key={o._id}
                    className="px-2.5 py-1 rounded-xl bg-slate-100 text-xs font-bold text-slate-800"
                  >
                    {o.name}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Wear History */}
          <div className="space-y-1.5">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" /> Wear History ({wearHistory.length})
            </h4>
            {wearHistory.length === 0 ? (
              <p className="text-xs text-slate-400">No wear entries recorded yet.</p>
            ) : (
              <div className="space-y-1.5 max-h-36 overflow-y-auto pr-0.5">
                {wearHistory.map((w) => (
                  <div
                    key={w._id}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-100 text-xs"
                  >
                    <span className="font-bold text-slate-800">{formatShortDate(w.date)}</span>
                    <span className="text-slate-500 truncate">{w.notes || "Logged worn"}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Laundry History */}
          <div className="space-y-1.5">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <WashingMachine className="w-3.5 h-3.5" /> Laundry History ({laundryHistory.length})
            </h4>
            {laundryHistory.length === 0 ? (
              <p className="text-xs text-slate-400">No laundry status changes yet.</p>
            ) : (
              <div className="space-y-1.5 max-h-36 overflow-y-auto pr-0.5">
                {laundryHistory.map((l) => (
                  <div
                    key={l._id}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-100 text-xs"
                  >
                    <span className="font-semibold text-slate-700">
                      {l.previousStatus} → <strong>{l.newStatus}</strong>
                    </span>
                    <span className="text-slate-400 shrink-0">{formatShortDate(l.date)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Footer Edit / Archive / Delete */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => onEdit?.(item)}
                className="min-h-[40px] text-xs font-bold"
              >
                <Edit2 className="w-3.5 h-3.5 mr-1" /> Edit
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => onToggleArchive?.(item)}
                className="min-h-[40px] text-xs font-bold text-slate-600"
              >
                <Archive className="w-3.5 h-3.5 mr-1" />
                {item.isArchived ? "Unarchive" : "Archive"}
              </Button>
            </div>

            {confirmDelete ? (
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setConfirmDelete(false)}
                  className="min-h-[38px] text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  size="sm"
                  isLoading={isMutating}
                  onClick={() => onDelete?.(item._id)}
                  className="min-h-[38px] text-xs font-black bg-rose-600 hover:bg-rose-700 text-white"
                >
                  Confirm Delete
                </Button>
              </div>
            ) : (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setConfirmDelete(true)}
                className="min-h-[40px] text-xs font-bold text-rose-600 hover:bg-rose-50"
              >
                <Trash2 className="w-3.5 h-3.5 mr-1" /> Delete
              </Button>
            )}
          </div>
        </div>
      )}
    </Sheet>
  );
};

export default ClothingDetailsSheet;
