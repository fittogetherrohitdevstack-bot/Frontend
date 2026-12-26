import React from "react";
import { useQuery } from "@tanstack/react-query";
import { wardrobeApi } from "../../api/endpoints";
import { GlassCard } from "../ui/GlassCard";
import { Skeleton } from "../ui/Skeleton";
import { ClothingThumb } from "./ClothingThumb";
import { formatShortDate, formatCurrency } from "./wardrobeConstants";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { TrendingUp, WashingMachine, IndianRupee, Clock } from "lucide-react";

export const WardrobeAnalyticsView = ({ onOpenItem }) => {
  const { data, isLoading } = useQuery({
    queryKey: ["wardrobe-analytics"],
    queryFn: async () => {
      const res = await wardrobeApi.getAnalytics();
      return res.data?.data;
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-20 rounded-3xl" />
          ))}
        </div>
        <Skeleton className="h-56 rounded-3xl" />
        <Skeleton className="h-44 rounded-3xl" />
      </div>
    );
  }

  if (!data || data.totalItems === 0) {
    return (
      <GlassCard className="p-8 rounded-3xl bg-white/95 border-dashed border-slate-300 text-center space-y-2">
        <TrendingUp className="w-9 h-9 text-slate-300 mx-auto" />
        <h3 className="text-sm font-black text-slate-900">No analytics yet</h3>
        <p className="text-xs text-slate-500">
          Add clothing items and log daily wears to unlock real usage and laundry analytics.
        </p>
      </GlassCard>
    );
  }

  const categoryUsage = data.categoryUsage || [];
  const colorUsage = data.colorUsage || [];
  const monthlyLaundry = data.laundry?.monthlyActivity || [];
  const financial = data.financial || { hasFinancialData: false };

  return (
    <div className="space-y-4">
      {/* Top KPI Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <GlassCard className="p-3.5 rounded-3xl bg-white/95 border-slate-200/90">
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
            Wears This Month
          </span>
          <p className="text-2xl font-black text-slate-900 tabular-nums mt-1">
            {data.wearsThisMonth}
          </p>
        </GlassCard>

        <GlassCard className="p-3.5 rounded-3xl bg-white/95 border-slate-200/90">
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
            Wears This Year
          </span>
          <p className="text-2xl font-black text-slate-900 tabular-nums mt-1">
            {data.wearsThisYear}
          </p>
        </GlassCard>

        <GlassCard className="p-3.5 rounded-3xl bg-white/95 border-slate-200/90">
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
            Washes (30d)
          </span>
          <p className="text-2xl font-black text-sky-700 tabular-nums mt-1">
            {data.laundry?.washesLast30Days || 0}
          </p>
        </GlassCard>

        <GlassCard className="p-3.5 rounded-3xl bg-white/95 border-slate-200/90">
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
            Waiting Wash
          </span>
          <p className="text-2xl font-black text-amber-700 tabular-nums mt-1">
            {data.laundry?.waitingForWashCount || 0}
          </p>
        </GlassCard>
      </div>

      {/* Category & Laundry Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
        <GlassCard className="p-4 rounded-3xl bg-white/95 border-slate-200/90 space-y-2">
          <h3 className="text-sm font-black text-slate-900">Category Usage (Wears)</h3>
          {categoryUsage.every((c) => c.totalWears === 0) ? (
            <p className="text-xs text-slate-500 py-8 text-center">
              Log daily wears to compare categories.
            </p>
          ) : (
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryUsage.slice(0, 7)} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#64748B" }} interval={0} />
                  <YAxis tick={{ fontSize: 10, fill: "#64748B" }} allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="totalWears" name="Wears" fill="#0F172A" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </GlassCard>

        <GlassCard className="p-4 rounded-3xl bg-white/95 border-slate-200/90 space-y-2">
          <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
            <WashingMachine className="w-4 h-4 text-sky-600" /> Monthly Laundry Activity
          </h3>
          {monthlyLaundry.every((m) => m.washes === 0) ? (
            <p className="text-xs text-slate-500 py-8 text-center">
              Mark washed clothes Clean to track monthly laundry cycles.
            </p>
          ) : (
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyLaundry} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#64748B" }} />
                  <YAxis tick={{ fontSize: 10, fill: "#64748B" }} allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="washes" name="Cleaned" fill="#0284C7" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </GlassCard>
      </div>

      {/* Color Breakdown */}
      {colorUsage.length > 0 && (
        <GlassCard className="p-4 rounded-3xl bg-white/95 border-slate-200/90 space-y-2.5">
          <h3 className="text-sm font-black text-slate-900">Color Breakdown</h3>
          <div className="flex flex-wrap gap-2">
            {colorUsage.map((c) => (
              <div
                key={c.name}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs"
              >
                <span
                  className="w-3.5 h-3.5 rounded-full border border-slate-300 shrink-0"
                  style={{ backgroundColor: c.hex }}
                />
                <span className="font-bold text-slate-900">{c.name}</span>
                <span className="text-slate-500 tabular-nums">
                  {c.itemsCount} · {c.totalWears}w
                </span>
              </div>
            ))}
          </div>
        </GlassCard>
      )}

      {/* Most Worn vs Not Worn Recently */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
        <GlassCard className="p-4 rounded-3xl bg-white/95 border-slate-200/90 space-y-2.5">
          <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4 text-emerald-600" /> Most Worn
          </h3>
          {(data.mostWorn || []).length === 0 ? (
            <p className="text-xs text-slate-500">No wear logs recorded yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.mostWorn.map((it) => (
                <button
                  key={it._id}
                  type="button"
                  onClick={() => onOpenItem?.(it._id)}
                  className="w-full py-2 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-slate-50/60 rounded-xl px-1"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ClothingThumb
                      src={it.image?.url}
                      alt={it.name}
                      colorHex={it.colorHex}
                      aspectClass="aspect-square"
                      roundedClass="rounded-xl"
                      showColorDot={false}
                      className="w-10 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-slate-900 truncate">{it.name}</p>
                      <p className="text-[11px] text-slate-500">{it.category}</p>
                    </div>
                  </div>
                  <span className="text-xs font-black text-slate-900 tabular-nums shrink-0">
                    {it.totalWears} wears
                  </span>
                </button>
              ))}
            </div>
          )}
        </GlassCard>

        <GlassCard className="p-4 rounded-3xl bg-white/95 border-slate-200/90 space-y-2.5">
          <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-amber-600" /> Not Worn Recently (30d+)
          </h3>
          {(data.notWornRecently || []).length === 0 ? (
            <p className="text-xs text-slate-500">Great rotation — all items worn within 30 days!</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.notWornRecently.map((it) => (
                <button
                  key={it._id}
                  type="button"
                  onClick={() => onOpenItem?.(it._id)}
                  className="w-full py-2 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-slate-50/60 rounded-xl px-1"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ClothingThumb
                      src={it.image?.url}
                      alt={it.name}
                      colorHex={it.colorHex}
                      aspectClass="aspect-square"
                      roundedClass="rounded-xl"
                      showColorDot={false}
                      className="w-10 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-slate-900 truncate">{it.name}</p>
                      <p className="text-[11px] text-slate-500">{it.category}</p>
                    </div>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500 shrink-0">
                    {formatShortDate(it.lastWornAt)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </GlassCard>
      </div>

      {/* Conditional Financial Analytics (ONLY shown when purchase prices exist) */}
      {financial.hasFinancialData && (
        <GlassCard className="p-4 rounded-3xl bg-white/95 border-slate-200/90 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
              <IndianRupee className="w-4 h-4 text-emerald-600" /> Cost Per Wear
            </h3>
            <span className="text-xs font-bold text-slate-600">
              Tracked value: {formatCurrency(financial.totalWardrobeValue)}
              {financial.avgCostPerWear !== null
                ? ` · Avg ${formatCurrency(financial.avgCostPerWear)}/wear`
                : ""}
            </span>
          </div>

          <div className="divide-y divide-slate-100">
            {(financial.allPricedItems || []).slice(0, 8).map((it) => (
              <div key={it._id} className="py-2 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <p className="font-bold text-slate-900 truncate">{it.name}</p>
                  <p className="text-[11px] text-slate-500">
                    {formatCurrency(it.purchasePrice)} · {it.totalWears} wear{it.totalWears === 1 ? "" : "s"}
                  </p>
                </div>
                <span className="font-black text-slate-900 tabular-nums shrink-0">
                  {it.costPerWear !== null ? `${formatCurrency(it.costPerWear)}/wear` : "—"}
                </span>
              </div>
            ))}
          </div>
        </GlassCard>
      )}
    </div>
  );
};

export default WardrobeAnalyticsView;
