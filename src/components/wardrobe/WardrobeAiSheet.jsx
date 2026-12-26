import React, { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Sheet } from "../ui/Sheet";
import { Button } from "../ui/Button";
import { wardrobeApi } from "../../api/endpoints";
import { LaundryStatusBadge } from "./LaundryStatusBadge";
import { OCCASIONS, SEASONS } from "./wardrobeConstants";
import { Wand2, Sparkles, Plus, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { haptics } from "../../motion/Haptics";

const QUICK_PROMPTS = [
  "Suggest a clean gym outfit",
  "Casual everyday combo",
  "Smart office look",
  "Which clothes are underused?",
  "Best color combinations from my closet",
];

export const WardrobeAiSheet = ({ open, onOpenChange, onOutfitSaved }) => {
  const queryClient = useQueryClient();
  const [prompt, setPrompt] = useState("");
  const [occasion, setOccasion] = useState("");
  const [season, setSeason] = useState("");
  const [result, setResult] = useState(null);

  const suggestMutation = useMutation({
    mutationFn: (payload) => wardrobeApi.getAiSuggestions(payload),
    onSuccess: (res) => {
      haptics.tick();
      setResult(res.data?.data);
    },
    onError: (err) => toast.error(err.response?.data?.message || "Assistant is unavailable right now."),
  });

  const saveOutfitMutation = useMutation({
    mutationFn: (suggestion) =>
      wardrobeApi.createOutfit({
        name: suggestion.title,
        occasion: OCCASIONS.includes(suggestion.occasion) ? suggestion.occasion : "Casual",
        season: season || "All season",
        items: suggestion.itemIds,
        notes: suggestion.reason,
        allowUnclean: Boolean(suggestion.hasUncleanItems),
      }),
    onSuccess: () => {
      haptics.goal();
      toast.success("Suggested outfit saved to Outfits!");
      queryClient.invalidateQueries({ queryKey: ["wardrobe-outfits"] });
      onOutfitSaved?.();
    },
    onError: (err) => toast.error(err.response?.data?.message || "Could not save outfit."),
  });

  const runSuggest = (customPrompt) => {
    const q = customPrompt !== undefined ? customPrompt : prompt;
    setPrompt(q);
    suggestMutation.mutate({ prompt: q, occasion, season });
  };

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title="Wardrobe Assistant"
      description="Grounded strictly in clothes you actually own — prefers Clean items."
    >
      <div className="space-y-4 pt-1 pb-5">
        <div className="flex flex-wrap gap-1.5">
          {QUICK_PROMPTS.map((q) => (
            <button
              key={q}
              type="button"
              disabled={suggestMutation.isPending}
              onClick={() => runSuggest(q)}
              className="px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800 cursor-pointer"
            >
              {q}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <select
            aria-label="Preferred occasion"
            value={occasion}
            onChange={(e) => setOccasion(e.target.value)}
            className="h-10 px-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800"
          >
            <option value="">Any Occasion</option>
            {OCCASIONS.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
          <select
            aria-label="Preferred season"
            value={season}
            onChange={(e) => setSeason(e.target.value)}
            className="h-10 px-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800"
          >
            <option value="">Any Season</option>
            {SEASONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ask about outfits, colors, or underused items..."
            className="flex-1 h-11 px-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-900"
          />
          <Button
            type="button"
            variant="primary"
            isLoading={suggestMutation.isPending}
            onClick={() => runSuggest(prompt)}
            className="min-h-[44px] font-black shrink-0"
          >
            <Wand2 className="w-4 h-4 mr-1" /> Ask
          </Button>
        </div>

        {result && (
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs text-slate-700 leading-relaxed space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-black text-slate-900 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-lime-600" /> Recommendation
                </span>
                <span className="text-[10px] font-bold uppercase text-slate-400">
                  {result.source === "gemini" ? "Gemini AI" : "Smart Rule Match"}
                </span>
              </div>
              <p>{result.summary}</p>
            </div>

            {(result.suggestions || []).map((sug, idx) => (
              <div
                key={`${sug.title}-${idx}`}
                className="p-3 rounded-2xl bg-white border border-slate-200 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-black text-slate-900">{sug.title}</h4>
                    <p className="text-[11px] text-slate-500">{sug.reason}</p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    isLoading={saveOutfitMutation.isPending}
                    onClick={() => saveOutfitMutation.mutate(sug)}
                    className="min-h-[36px] text-[11px] font-black shrink-0"
                  >
                    <Plus className="w-3 h-3 mr-1" /> Save
                  </Button>
                </div>

                {sug.hasUncleanItems && (
                  <p className="text-[11px] font-semibold text-amber-800 bg-amber-50 px-2.5 py-1 rounded-xl flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> Includes non-clean item(s)
                  </p>
                )}

                <div className="flex flex-wrap gap-1.5">
                  {(sug.items || []).map((it) => (
                    <span
                      key={it._id}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800"
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-slate-300"
                        style={{ backgroundColor: it.colorHex || "#94A3B8" }}
                      />
                      {it.name}
                      <LaundryStatusBadge status={it.laundryStatus} compact />
                    </span>
                  ))}
                </div>
              </div>
            ))}

            {(result.underusedItems || []).length > 0 && (
              <div className="space-y-1.5">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-500">
                  Underused Items
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {result.underusedItems.map((it) => (
                    <span
                      key={it._id}
                      className="px-2.5 py-1 rounded-xl bg-slate-100 text-[11px] font-semibold text-slate-700"
                    >
                      {it.name} ({it.totalWears}w · {it.laundryStatus})
                    </span>
                  ))}
                </div>
              </div>
            )}

            {(result.tips || []).length > 0 && (
              <ul className="space-y-1 text-xs text-slate-600 list-disc pl-4">
                {result.tips.map((tip, i) => (
                  <li key={i}>{tip}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </Sheet>
  );
};

export default WardrobeAiSheet;
