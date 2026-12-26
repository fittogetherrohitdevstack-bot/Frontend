import React from "react";
import { GlassCard } from "../ui/GlassCard";
import { Button } from "../ui/Button";
import { Skeleton } from "../ui/Skeleton";
import { ClothingThumb } from "./ClothingThumb";
import { LaundryStatusBadge } from "./LaundryStatusBadge";
import { formatShortDate, LAUNDRY_STATUS_STYLES } from "./wardrobeConstants";
import {
  Plus,
  CheckCircle2,
  WashingMachine,
  Shirt,
  Sparkles,
  Layers,
  TrendingUp,
  Clock,
  Wand2,
} from "lucide-react";

export const WardrobeDashboardView = ({
  data,
  isLoading,
  onAddClothing,
  onGoToTab,
  onOpenItem,
  onAdvanceLaundry,
  onOpenAi,
}) => {
  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-20 rounded-3xl" />
          ))}
        </div>
        <Skeleton className="h-44 rounded-3xl" />
        <Skeleton className="h-36 rounded-3xl" />
      </div>
    );
  }

  const summary = data?.summary || {
    total: 0,
    clean: 0,
    dirty: 0,
    washing: 0,
    drying: 0,
    wornToday: 0,
  };
  const recentlyWorn = data?.recentlyWorn || [];
  const laundryReminders = data?.laundryReminders || [];
  const insights = data?.insights || {};

  if (summary.total === 0) {
    return (
      <GlassCard className="p-7 sm:p-10 rounded-3xl bg-white/95 border-dashed border-slate-300 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-lime-100 border border-lime-200 text-lime-700 flex items-center justify-center mx-auto">
          <Shirt className="w-7 h-7 stroke-[2]" />
        </div>
        <div className="space-y-1 max-w-sm mx-auto">
          <h2 className="text-lg font-black text-slate-900">Your wardrobe is empty</h2>
          <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
            Add your gym gear, casual wear, and formal pieces to track daily wears, laundry status, and clean outfits.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 pt-1">
          <Button
            type="button"
            variant="primary"
            onClick={onAddClothing}
            className="min-h-[44px] font-black justify-center"
          >
            <Plus className="w-4 h-4 mr-1.5 stroke-[2.5]" /> Add First Clothing Item
          </Button>
        </div>
      </GlassCard>
    );
  }

  const kpis = [
    { label: "Total Items", value: summary.total, tone: "text-slate-900", sub: "Active closet" },
    { label: "Clean", value: summary.clean, tone: "text-emerald-700", sub: "Ready to wear" },
    { label: "Dirty", value: summary.dirty, tone: "text-amber-700", sub: "Needs wash" },
    { label: "Washing", value: summary.washing, tone: "text-sky-700", sub: "In cycle" },
    { label: "Drying", value: summary.drying, tone: "text-indigo-700", sub: "Almost ready" },
    { label: "Worn Today", value: summary.wornToday, tone: "text-slate-900", sub: "Logged items" },
  ];

  return (
    <div className="space-y-4">
      {/* Summary KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {kpis.map((k) => (
          <GlassCard key={k.label} className="p-3.5 rounded-3xl bg-white/95 border-slate-200/90">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
              {k.label}
            </span>
            <span className={`text-2xl font-black tabular-nums leading-tight block mt-1 ${k.tone}`}>
              {k.value}
            </span>
            <span className="text-[11px] font-medium text-slate-500">{k.sub}</span>
          </GlassCard>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        <Button
          type="button"
          variant="primary"
          onClick={onAddClothing}
          className="min-h-[44px] text-xs font-black justify-center"
        >
          <Plus className="w-4 h-4 mr-1 stroke-[2.5]" /> Add Clothing
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => onGoToTab("wear")}
          className="min-h-[44px] text-xs font-bold justify-center bg-white"
        >
          <CheckCircle2 className="w-4 h-4 mr-1 text-emerald-600" /> Mark Worn
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => onGoToTab("laundry")}
          className="min-h-[44px] text-xs font-bold justify-center bg-white"
        >
          <WashingMachine className="w-4 h-4 mr-1 text-sky-600" /> Laundry
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => onGoToTab("closet")}
          className="min-h-[44px] text-xs font-bold justify-center bg-white"
        >
          <Layers className="w-4 h-4 mr-1 text-slate-600" /> Wardrobe
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => onGoToTab("outfits")}
          className="min-h-[44px] text-xs font-bold justify-center bg-white col-span-2 sm:col-span-1"
        >
          <Sparkles className="w-4 h-4 mr-1 text-purple-600" /> Plan Outfit
        </Button>
      </div>

      {/* AI Wardrobe Assistant Banner */}
      <GlassCard className="p-3.5 sm:p-4 rounded-3xl bg-white/95 border-slate-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-2xl bg-slate-900 text-lime-400 flex items-center justify-center shrink-0">
            <Wand2 className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-black text-slate-900">Wardrobe Assistant</h3>
            <p className="text-xs text-slate-500">
              Suggest clean outfits &amp; color combos from items you actually own.
            </p>
          </div>
        </div>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          onClick={onOpenAi}
          className="min-h-[40px] text-xs font-black shrink-0"
        >
          Ask Assistant
        </Button>
      </GlassCard>

      {/* Laundry Reminders */}
      {laundryReminders.length > 0 && (
        <GlassCard className="p-4 rounded-3xl bg-white/95 border-slate-200/90 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
              <WashingMachine className="w-4 h-4 text-amber-600" />
              Needs Laundry Attention ({summary.dirty + summary.washing + summary.drying})
            </h3>
            <button
              type="button"
              onClick={() => onGoToTab("laundry")}
              className="text-xs font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              Manage →
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {laundryReminders.slice(0, 5).map((item) => {
              const style = LAUNDRY_STATUS_STYLES[item.laundryStatus] || LAUNDRY_STATUS_STYLES.Dirty;
              return (
                <div
                  key={item._id}
                  className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2.5"
                >
                  <button
                    type="button"
                    onClick={() => onOpenItem(item._id)}
                    className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
                  >
                    <ClothingThumb
                      src={item.image?.url}
                      alt={item.name}
                      colorHex={item.colorHex}
                      aspectClass="aspect-square"
                      roundedClass="rounded-xl"
                      showColorDot={false}
                      className="w-11 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                        {item.name}
                      </p>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <LaundryStatusBadge status={item.laundryStatus} compact />
                        <span className="text-[11px] text-slate-500 truncate">{item.category}</span>
                      </div>
                    </div>
                  </button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => onAdvanceLaundry?.(item._id, style.nextStatus)}
                    className="min-h-[36px] text-[11px] font-bold shrink-0 px-2.5"
                  >
                    {style.nextActionLabel}
                  </Button>
                </div>
              );
            })}
          </div>
        </GlassCard>
      )}

      {/* Recently Worn */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2 px-0.5">
          <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-slate-600" /> Recently Worn
          </h3>
          <button
            type="button"
            onClick={() => onGoToTab("wear")}
            className="text-xs font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            History →
          </button>
        </div>

        {recentlyWorn.length === 0 ? (
          <GlassCard className="p-5 rounded-3xl bg-white/95 border-slate-200/90 text-center">
            <p className="text-xs text-slate-500">
              No worn clothes logged yet. Tap <strong>Mark Worn</strong> to start tracking daily usage.
            </p>
          </GlassCard>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {recentlyWorn.map((item) => (
              <div
                key={item._id}
                role="button"
                tabIndex={0}
                onClick={() => onOpenItem(item._id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") onOpenItem(item._id);
                }}
                className="group bg-white rounded-3xl border border-slate-200/90 p-2 cursor-pointer hover:border-slate-300 shadow-xs min-w-0"
              >
                <ClothingThumb
                  src={item.image?.url}
                  alt={item.name}
                  colorHex={item.colorHex}
                  aspectClass="aspect-square"
                  roundedClass="rounded-2xl"
                >
                  <div className="absolute top-1.5 right-1.5">
                    <LaundryStatusBadge status={item.laundryStatus} compact />
                  </div>
                </ClothingThumb>
                <div className="px-1 pt-2 pb-0.5 space-y-0.5 min-w-0">
                  <p className="text-xs font-extrabold text-slate-900 truncate">{item.name}</p>
                  <p className="text-[10px] text-slate-500 truncate">
                    {formatShortDate(item.lastWornDate)} · {item.totalWears}w
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Quick Insights */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <GlassCard className="p-3.5 rounded-3xl bg-white/95 border-slate-200/90">
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1">
            <TrendingUp className="w-3 h-3" /> Most Worn
          </span>
          <p className="text-xs sm:text-sm font-black text-slate-900 mt-1 truncate">
            {insights.mostWornItem ? insights.mostWornItem.name : "—"}
          </p>
          <p className="text-[11px] text-slate-500">
            {insights.mostWornItem ? `${insights.mostWornItem.totalWears} wears` : "No wears yet"}
          </p>
        </GlassCard>

        <GlassCard className="p-3.5 rounded-3xl bg-white/95 border-slate-200/90">
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
            Least Recently Worn
          </span>
          <p className="text-xs sm:text-sm font-black text-slate-900 mt-1 truncate">
            {insights.leastRecentlyWornItem ? insights.leastRecentlyWornItem.name : "—"}
          </p>
          <p className="text-[11px] text-slate-500">
            {insights.leastRecentlyWornItem
              ? formatShortDate(insights.leastRecentlyWornItem.lastWornAt)
              : "—"}
          </p>
        </GlassCard>

        <GlassCard className="p-3.5 rounded-3xl bg-white/95 border-slate-200/90">
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
            Top Category
          </span>
          <p className="text-xs sm:text-sm font-black text-slate-900 mt-1 truncate">
            {insights.mostUsedCategory ? insights.mostUsedCategory.name : "—"}
          </p>
          <p className="text-[11px] text-slate-500">
            {insights.mostUsedCategory ? `${insights.mostUsedCategory.totalWears} wears` : "Log wears to see"}
          </p>
        </GlassCard>

        <GlassCard className="p-3.5 rounded-3xl bg-white/95 border-slate-200/90">
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
            Top Color
          </span>
          <div className="flex items-center gap-1.5 mt-1 min-w-0">
            {insights.mostUsedColor && (
              <span
                className="w-3.5 h-3.5 rounded-full border border-slate-300 shrink-0"
                style={{ backgroundColor: insights.mostUsedColor.hex }}
              />
            )}
            <p className="text-xs sm:text-sm font-black text-slate-900 truncate">
              {insights.mostUsedColor ? insights.mostUsedColor.name : "—"}
            </p>
          </div>
          <p className="text-[11px] text-slate-500">
            {insights.mostUsedColor ? `${insights.mostUsedColor.totalWears} wears` : "Log wears to see"}
          </p>
        </GlassCard>
      </div>
    </div>
  );
};

export default WardrobeDashboardView;
