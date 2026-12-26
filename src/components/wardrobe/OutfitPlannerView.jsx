import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { wardrobeApi } from "../../api/endpoints";
import { GlassCard } from "../ui/GlassCard";
import { Button } from "../ui/Button";
import { Skeleton } from "../ui/Skeleton";
import { ClothingThumb } from "./ClothingThumb";
import { OutfitBuilderSheet } from "./OutfitBuilderSheet";
import { OCCASIONS, SEASONS, formatShortDate } from "./wardrobeConstants";
import {
  Plus,
  Sparkles,
  Edit2,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Wand2,
} from "lucide-react";
import { toast } from "sonner";
import { haptics } from "../../motion/Haptics";

export const OutfitPlannerView = ({ todayStr, onChanged, onOpenAi }) => {
  const queryClient = useQueryClient();
  const [occasionFilter, setOccasionFilter] = useState("All");
  const [seasonFilter, setSeasonFilter] = useState("All");
  const [isBuilderOpen, setIsBuilderOpen] = useState(false);
  const [editingOutfit, setEditingOutfit] = useState(null);

  const { data: outfitsData, isLoading } = useQuery({
    queryKey: ["wardrobe-outfits", occasionFilter, seasonFilter],
    queryFn: async () => {
      const params = {};
      if (occasionFilter !== "All") params.occasion = occasionFilter;
      if (seasonFilter !== "All") params.season = seasonFilter;
      const res = await wardrobeApi.listOutfits(params);
      return res.data?.data;
    },
  });

  const { data: inventoryData } = useQuery({
    queryKey: ["wardrobe-items-selector"],
    queryFn: async () => {
      const res = await wardrobeApi.listItems({ limit: 100, archived: "false", sort: "name" });
      return res.data?.data;
    },
  });

  const outfits = outfitsData?.outfits || [];
  const inventory = inventoryData?.items || [];

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ["wardrobe-outfits"] });
    onChanged?.();
  };

  const saveOutfitMutation = useMutation({
    mutationFn: ({ payload, id }) =>
      id ? wardrobeApi.updateOutfit(id, payload) : wardrobeApi.createOutfit(payload),
    onSuccess: (res) => {
      haptics.goal();
      toast.success(res.data?.message || "Outfit saved!");
      const warnings = res.data?.data?.warnings || [];
      warnings.forEach((w) => toast.warning(w));
      setIsBuilderOpen(false);
      setEditingOutfit(null);
      invalidateAll();
    },
    onError: (err) => toast.error(err.response?.data?.message || "Could not save outfit."),
  });

  const deleteOutfitMutation = useMutation({
    mutationFn: (id) => wardrobeApi.deleteOutfit(id),
    onSuccess: () => {
      toast.info("Outfit deleted.");
      invalidateAll();
    },
    onError: (err) => toast.error(err.response?.data?.message || "Failed to delete outfit."),
  });

  const wearOutfitMutation = useMutation({
    mutationFn: (outfit) =>
      wardrobeApi.logWear({
        date: todayStr,
        clothingItemIds: (outfit.items || []).map((i) => i._id),
        outfitId: outfit._id,
        notes: `Outfit: ${outfit.name}`,
      }),
    onSuccess: (res) => {
      haptics.goal();
      toast.success(res.data?.message || "Outfit logged as worn today!");
      invalidateAll();
    },
    onError: (err) => toast.error(err.response?.data?.message || "Failed to wear outfit."),
  });

  return (
    <div className="space-y-4">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div>
          <h2 className="text-base font-black text-slate-900">Outfit Planner ({outfits.length})</h2>
          <p className="text-xs text-slate-500">
            Save go-to combos built from Clean items and wear them in one tap.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={onOpenAi}
            className="min-h-[40px] text-xs font-bold bg-white"
          >
            <Wand2 className="w-3.5 h-3.5 mr-1.5" /> AI Suggest
          </Button>
          <Button
            type="button"
            size="sm"
            variant="primary"
            onClick={() => {
              setEditingOutfit(null);
              setIsBuilderOpen(true);
            }}
            className="min-h-[40px] text-xs font-black"
          >
            <Plus className="w-4 h-4 mr-1 stroke-[2.5]" /> New Outfit
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-2 sm:flex gap-2">
        <select
          aria-label="Filter by occasion"
          value={occasionFilter}
          onChange={(e) => setOccasionFilter(e.target.value)}
          className="h-10 px-3 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-800"
        >
          <option value="All">All Occasions</option>
          {OCCASIONS.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by season"
          value={seasonFilter}
          onChange={(e) => setSeasonFilter(e.target.value)}
          className="h-10 px-3 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-800"
        >
          <option value="All">All Seasons</option>
          {SEASONS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {/* Outfit Cards */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[1, 2].map((i) => (
            <Skeleton key={i} className="h-52 rounded-3xl" />
          ))}
        </div>
      ) : outfits.length === 0 ? (
        <GlassCard className="p-8 rounded-3xl bg-white/95 border-dashed border-slate-300 text-center space-y-3">
          <Sparkles className="w-9 h-9 text-slate-300 mx-auto" />
          <h3 className="text-sm font-black text-slate-900">No outfits planned yet</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Combine your clean clothes into reusable Gym, Casual, or Office outfits.
          </p>
          <div className="flex justify-center gap-2">
            <Button
              size="sm"
              variant="primary"
              onClick={() => {
                setEditingOutfit(null);
                setIsBuilderOpen(true);
              }}
            >
              <Plus className="w-3.5 h-3.5 mr-1" /> Build Outfit
            </Button>
          </div>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {outfits.map((outfit) => {
            const items = outfit.items || [];
            return (
              <GlassCard
                key={outfit._id}
                className="p-3.5 rounded-3xl bg-white/95 border-slate-200/90 space-y-3 flex flex-col"
              >
                {/* Collage Preview */}
                {items.length > 0 ? (
                  <div className="grid grid-cols-3 gap-1.5">
                    {items.slice(0, 3).map((it) => (
                      <ClothingThumb
                        key={it._id}
                        src={it.image?.url}
                        alt={it.name}
                        colorHex={it.colorHex}
                        aspectClass="aspect-square"
                        roundedClass="rounded-2xl"
                      />
                    ))}
                  </div>
                ) : (
                  <div className="p-4 rounded-2xl bg-slate-50 text-center text-xs text-slate-400">
                    All referenced clothing items were removed. Edit to pick new pieces.
                  </div>
                )}

                <div className="space-y-1 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-sm font-black text-slate-900 truncate">{outfit.name}</h3>
                      <p className="text-[11px] font-medium text-slate-500">
                        {outfit.occasion} · {outfit.season}
                        {outfit.timesWorn > 0 ? ` · ${outfit.timesWorn}x worn` : ""}
                      </p>
                    </div>
                    {outfit.allClean ? (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold shrink-0">
                        All Clean
                      </span>
                    ) : items.length > 0 ? (
                      <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold shrink-0 flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" /> {outfit.uncleanCount} in laundry
                      </span>
                    ) : null}
                  </div>

                  {!outfit.allClean && outfit.uncleanNames?.length > 0 && (
                    <p className="text-[11px] text-amber-800 bg-amber-50/70 px-2.5 py-1 rounded-xl">
                      Waiting: {outfit.uncleanNames.join(", ")}
                    </p>
                  )}

                  {outfit.plannedDates?.length > 0 && (
                    <p className="text-[11px] text-slate-500">
                      Planned: {outfit.plannedDates.slice(0, 3).map(formatShortDate).join(", ")}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label={`Edit ${outfit.name}`}
                      onClick={() => {
                        setEditingOutfit(outfit);
                        setIsBuilderOpen(true);
                      }}
                      className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${outfit.name}`}
                      onClick={() => deleteOutfitMutation.mutate(outfit._id)}
                      className="p-2 rounded-xl text-rose-500 hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <Button
                    type="button"
                    size="sm"
                    variant="primary"
                    disabled={items.length === 0}
                    isLoading={wearOutfitMutation.isPending && wearOutfitMutation.variables?._id === outfit._id}
                    onClick={() => wearOutfitMutation.mutate(outfit)}
                    className="min-h-[38px] text-xs font-black"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Wear Today
                  </Button>
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}

      <OutfitBuilderSheet
        open={isBuilderOpen}
        onOpenChange={setIsBuilderOpen}
        editingOutfit={editingOutfit}
        inventory={inventory}
        isSaving={saveOutfitMutation.isPending}
        onSave={(payload, id) => saveOutfitMutation.mutate({ payload, id })}
      />
    </div>
  );
};

export default OutfitPlannerView;
