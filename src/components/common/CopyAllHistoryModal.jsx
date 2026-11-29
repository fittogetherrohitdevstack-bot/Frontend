import React, { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { progressApi } from "../../api/endpoints";
import { Sheet } from "../ui/Sheet";
import { Button } from "../ui/Button";
import { Skeleton } from "../ui/Skeleton";
import { copyTextToClipboard } from "../../utils/dietFormat";
import { haptics } from "../../motion/Haptics";
import { toast } from "sonner";
import { motion, AnimatePresence } from "motion/react";
import {
  Copy,
  Check,
  Download,
  Sparkles,
  Dumbbell,
  UtensilsCrossed,
  Scale,
  Ruler,
  Calendar,
  FileText,
  FileCode,
  Layers,
  Share2,
} from "lucide-react";

const SCOPES = [
  { id: "all", label: "All History", icon: Layers, desc: "Workouts, Diet, Weight & Measurements" },
  { id: "workouts", label: "Workouts", icon: Dumbbell, desc: "Completed sessions, exercises & sets" },
  { id: "diet", label: "Diet Logs", icon: UtensilsCrossed, desc: "Daily meals, calories & macros" },
  { id: "weight", label: "Weight", icon: Scale, desc: "Daily weigh-ins & trends" },
  { id: "measurements", label: "Measurements", icon: Ruler, desc: "Chest, waist, arms & body parts" },
];

const FORMATS = [
  { id: "readable", label: "Notes / Share", icon: FileText },
  { id: "markdown", label: "Markdown", icon: Share2 },
  { id: "json", label: "Raw JSON", icon: FileCode },
];

const RANGES = [
  { id: "all", label: "All Time" },
  { id: "30d", label: "30 Days" },
  { id: "90d", label: "90 Days" },
  { id: "year", label: "1 Year" },
];

export const CopyAllHistoryModal = ({
  open,
  onOpenChange,
  initialScope = "all",
}) => {
  const [selectedScope, setSelectedScope] = useState(initialScope);
  const [selectedFormat, setSelectedFormat] = useState("readable");
  const [selectedRange, setSelectedRange] = useState("all");
  const [copiedRecently, setCopiedRecently] = useState(false);

  // Sync initial scope if updated
  React.useEffect(() => {
    if (open && initialScope) {
      setSelectedScope(initialScope);
    }
  }, [open, initialScope]);

  // Fetch all user history
  const { data: historyRes, isLoading, refetch, isFetching } = useQuery({
    queryKey: ["all-user-history", selectedRange],
    queryFn: async () => {
      const res = await progressApi.getAllHistory({ range: selectedRange });
      return res.data?.data;
    },
    enabled: open,
    staleTime: 60 * 1000,
  });

  const athlete = historyRes?.athlete || {};
  const stats = historyRes?.stats || {};
  const workouts = historyRes?.workouts || [];
  const diet = historyRes?.diet || [];
  const weight = historyRes?.weight || [];
  const measurements = historyRes?.measurements || [];

  // Construct target text based on Scope and Format
  const activeText = useMemo(() => {
    if (!historyRes) return "";

    // 1. JSON Format
    if (selectedFormat === "json") {
      let exportObj = {
        athlete,
        exportedAt: new Date().toISOString(),
        range: selectedRange,
      };

      if (selectedScope === "all") {
        exportObj = { ...exportObj, stats, workouts, diet, weight, measurements };
      } else if (selectedScope === "workouts") {
        exportObj = { ...exportObj, totalWorkouts: workouts.length, workouts };
      } else if (selectedScope === "diet") {
        exportObj = { ...exportObj, totalDietDays: diet.length, diet };
      } else if (selectedScope === "weight") {
        exportObj = { ...exportObj, totalWeightLogs: weight.length, weight };
      } else if (selectedScope === "measurements") {
        exportObj = { ...exportObj, totalMeasurementLogs: measurements.length, measurements };
      }

      return JSON.stringify(exportObj, null, 2);
    }

    // 2. Markdown Format
    if (selectedFormat === "markdown") {
      if (selectedScope === "all") {
        return historyRes.markdownText || "";
      }

      if (selectedScope === "workouts") {
        const md = [
          `# FitTogether Workout History`,
          `**Athlete:** ${athlete.name || "Athlete"}  `,
          `**Total Sessions:** ${workouts.length}  `,
          ``,
        ];
        if (workouts.length === 0) md.push(`*No workouts recorded.*`);
        for (const w of workouts) {
          md.push(`### ${w.date} — ${w.workoutName}`);
          md.push(`- **Duration:** ${w.durationMinutes} min | **Volume:** ${w.totalVolumeKg} kg | **Reps:** ${w.totalReps}`);
          if (w.notes) md.push(`- **Notes:** ${w.notes}`);
          md.push(``);
          md.push(`| Exercise | Performance |`);
          md.push(`| :--- | :--- |`);
          for (const ex of w.exercises) {
            md.push(`| **${ex.name}** | ${ex.setsSummary} |`);
          }
          md.push(``);
        }
        return md.join("\n");
      }

      if (selectedScope === "diet") {
        const md = [
          `# FitTogether Diet & Nutrition History`,
          `**Athlete:** ${athlete.name || "Athlete"}  `,
          `**Total Days Tracked:** ${diet.length}  `,
          ``,
        ];
        if (diet.length === 0) md.push(`*No diet logs recorded.*`);
        for (const d of diet) {
          md.push(`### ${d.date} — ${d.totalCalories} kcal (Protein: ${d.totalProtein}g, Water: ${d.waterMl}ml)`);
          for (const m of d.meals) {
            const items = (m.foods || []).map((f) => `${f.name} (${f.quantity}${f.unit})`).join(", ");
            md.push(`- **${m.mealName}** [${m.scheduledTime}]: ${items || "Empty"}`);
          }
          md.push(``);
        }
        return md.join("\n");
      }

      if (selectedScope === "weight") {
        const md = [
          `# FitTogether Weight History`,
          `**Athlete:** ${athlete.name || "Athlete"}  `,
          `**Total Weigh-Ins:** ${weight.length}  `,
          ``,
          `| Date | Weight (kg) | Time of Day | Note |`,
          `| :--- | :--- | :--- | :--- |`,
        ];
        for (const wt of weight) {
          md.push(`| ${wt.date} | ${wt.weightKg} kg | ${wt.timeOfDay} | ${wt.note || "-"} |`);
        }
        return md.join("\n");
      }

      if (selectedScope === "measurements") {
        const md = [
          `# FitTogether Body Measurements History`,
          `**Athlete:** ${athlete.name || "Athlete"}  `,
          `**Total Check-Ins:** ${measurements.length}  `,
          ``,
        ];
        for (const bm of measurements) {
          md.push(`### ${bm.date} (Week of ${bm.weekStart})`);
          md.push(`> ${bm.summaryText}`);
          if (bm.note) md.push(`*Note: ${bm.note}*`);
          md.push(``);
        }
        return md.join("\n");
      }
    }

    // 3. Readable Notes / WhatsApp Format
    if (selectedScope === "all") {
      return historyRes.summaryText || "";
    }

    if (selectedScope === "workouts") {
      const lines = [
        `🏋️ FITTOGETHER WORKOUT HISTORY`,
        `Athlete: ${athlete.name || "Athlete"} (${workouts.length} Sessions)`,
        `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
      ];
      if (workouts.length === 0) lines.push(`• No workouts recorded yet.`);
      for (const w of workouts) {
        lines.push(`• ${w.date} — ${w.workoutName} (${w.durationMinutes} min, ${w.totalVolumeKg} kg vol)`);
        for (const ex of w.exercises) {
          lines.push(`   - ${ex.name}: ${ex.setsSummary}`);
        }
        if (w.notes) lines.push(`   Note: ${w.notes}`);
      }
      lines.push(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
      return lines.join("\n");
    }

    if (selectedScope === "diet") {
      const lines = [
        `🥗 FITTOGETHER DIET HISTORY`,
        `Athlete: ${athlete.name || "Athlete"} (${diet.length} Days)`,
        `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
      ];
      if (diet.length === 0) lines.push(`• No daily diet logs recorded.`);
      for (const d of diet) {
        lines.push(`• ${d.date} — ${d.totalCalories} kcal (${d.totalProtein}g Protein | ${d.waterMl}ml Water)`);
        for (const m of d.meals) {
          const items = (m.foods || []).map((f) => `${f.name} (${f.quantity}${f.unit})`).join(", ");
          lines.push(`   - ${m.mealName} [${m.scheduledTime}]: ${items || "Empty"}`);
        }
      }
      lines.push(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
      return lines.join("\n");
    }

    if (selectedScope === "weight") {
      const lines = [
        `⚖️ FITTOGETHER WEIGHT HISTORY`,
        `Athlete: ${athlete.name || "Athlete"} (${weight.length} Weigh-Ins)`,
        `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
      ];
      if (weight.length === 0) lines.push(`• No weigh-in records.`);
      for (const wt of weight) {
        const noteStr = wt.note ? ` — "${wt.note}"` : "";
        lines.push(`• ${wt.date}: ${wt.weightKg} kg (${wt.timeOfDay})${noteStr}`);
      }
      lines.push(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
      return lines.join("\n");
    }

    if (selectedScope === "measurements") {
      const lines = [
        `📏 FITTOGETHER BODY MEASUREMENTS`,
        `Athlete: ${athlete.name || "Athlete"} (${measurements.length} Check-Ins)`,
        `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
      ];
      if (measurements.length === 0) lines.push(`• No body measurements recorded.`);
      for (const bm of measurements) {
        lines.push(`• ${bm.date} (Week of ${bm.weekStart}):`);
        lines.push(`   ${bm.summaryText}`);
        if (bm.note) lines.push(`   Note: ${bm.note}`);
      }
      lines.push(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
      return lines.join("\n");
    }

    return "";
  }, [historyRes, selectedScope, selectedFormat, selectedRange]);

  const [isPreviewExpanded, setIsPreviewExpanded] = useState(false);

  // One-Step 1-Click Copy Handler
  const handleCopyHistory = async () => {
    if (!activeText) return;
    try {
      await copyTextToClipboard(activeText);
      setCopiedRecently(true);
      haptics.goal();
      toast.success(
        selectedScope === "all"
          ? "All history copied to clipboard! Ready to paste 📋"
          : `${SCOPES.find((s) => s.id === selectedScope)?.label} copied to clipboard! 📋`
      );
      setTimeout(() => setCopiedRecently(false), 2500);
    } catch (e) {
      toast.error("Could not access clipboard automatically. Please select the preview text to copy.");
    }
  };

  // Download as file handler
  const handleDownloadFile = () => {
    if (!activeText) return;
    try {
      haptics.tick();
      const ext = selectedFormat === "json" ? "json" : "txt";
      const blob = new Blob([activeText], {
        type: selectedFormat === "json" ? "application/json" : "text/plain;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `fittogether_${selectedScope}_history_${new Date().toISOString().split("T")[0]}.${ext}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      toast.success("Fitness history file downloaded! 💾");
    } catch (e) {
      toast.error("Failed to generate download file");
    }
  };

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title="Copy & Export All Fitness History"
      description="Copy your workouts, diet, body measurements and weight logs in 1-click."
    >
      <div className="space-y-3.5 pb-20 sm:pb-6">
        {/* 1. Mobile-First Hero Action Card */}
        <div className="p-3.5 sm:p-4 rounded-3xl bg-gradient-to-br from-purple-600 via-indigo-600 to-purple-700 text-white shadow-lg space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5 fill-white" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-black tracking-tight truncate">
                  One-Step History Copy
                </h3>
                <p className="text-[11px] text-purple-100 font-medium truncate">
                  Copies complete history to clipboard
                </p>
              </div>
            </div>

            {/* Time range pills: 4 equal columns on mobile */}
            <div className="grid grid-cols-4 gap-1 bg-black/25 p-1 rounded-xl w-full sm:w-auto">
              {RANGES.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => {
                    haptics.tick();
                    setSelectedRange(r.id);
                  }}
                  className={`text-center px-1.5 py-1 rounded-lg text-[10px] font-black uppercase transition-all cursor-pointer min-h-[30px] flex items-center justify-center ${
                    selectedRange === r.id
                      ? "bg-white text-purple-900 shadow-xs"
                      : "text-purple-200 hover:text-white"
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          {/* Quick Metrics Strip: 4 equal cards */}
          <div className="grid grid-cols-4 gap-1.5 pt-0.5 text-center">
            <div className="p-1.5 sm:p-2 rounded-xl bg-white/10 backdrop-blur-xs min-w-0">
              <span className="text-[9px] sm:text-[10px] font-bold text-purple-200 block uppercase truncate">Workouts</span>
              <strong className="text-xs sm:text-sm font-black block truncate">{isLoading ? "..." : stats.totalWorkouts || 0}</strong>
            </div>
            <div className="p-1.5 sm:p-2 rounded-xl bg-white/10 backdrop-blur-xs min-w-0">
              <span className="text-[9px] sm:text-[10px] font-bold text-purple-200 block uppercase truncate">Diet</span>
              <strong className="text-xs sm:text-sm font-black block truncate">{isLoading ? "..." : stats.totalDietDays || 0}</strong>
            </div>
            <div className="p-1.5 sm:p-2 rounded-xl bg-white/10 backdrop-blur-xs min-w-0">
              <span className="text-[9px] sm:text-[10px] font-bold text-purple-200 block uppercase truncate">Weight</span>
              <strong className="text-xs sm:text-sm font-black block truncate">{isLoading ? "..." : stats.totalWeightLogs || 0}</strong>
            </div>
            <div className="p-1.5 sm:p-2 rounded-xl bg-white/10 backdrop-blur-xs min-w-0">
              <span className="text-[9px] sm:text-[10px] font-bold text-purple-200 block uppercase truncate">Body</span>
              <strong className="text-xs sm:text-sm font-black block truncate">{isLoading ? "..." : stats.totalMeasurementLogs || 0}</strong>
            </div>
          </div>

          {/* Primary Top 1-Click Action */}
          <Button
            size="lg"
            disabled={isLoading || !activeText}
            onClick={handleCopyHistory}
            className="w-full bg-white text-purple-900 hover:bg-purple-50 font-black text-xs sm:text-sm min-h-[48px] shadow-md justify-center active:scale-[0.98]"
          >
            {copiedRecently ? (
              <>
                <Check className="w-5 h-5 mr-1.5 stroke-[3] text-emerald-600 shrink-0" />
                <span>Copied All History to Clipboard!</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 mr-1.5 shrink-0" />
                <span className="truncate">
                  Copy {selectedScope === "all" ? "All History" : SCOPES.find((s) => s.id === selectedScope)?.label} in 1-Click
                </span>
              </>
            )}
          </Button>
        </div>

        {/* 2. Scope Filter Tabs: Edge-to-edge touch scrolling on mobile */}
        <div className="space-y-1.5">
          <label className="text-[11px] font-black uppercase tracking-wider text-slate-500 block px-0.5">
            Select Data To Copy
          </label>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none -mx-4 px-4 sm:mx-0 sm:px-0">
            {SCOPES.map((scope) => {
              const Icon = scope.icon;
              const isSelected = selectedScope === scope.id;
              return (
                <button
                  key={scope.id}
                  type="button"
                  onClick={() => {
                    haptics.tick();
                    setSelectedScope(scope.id);
                  }}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-2xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer shrink-0 min-h-[42px] border ${
                    isSelected
                      ? "bg-purple-600 text-white border-purple-600 shadow-xs"
                      : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{scope.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Output Format Options: 3 equal touch targets */}
        <div className="space-y-1.5">
          <label className="text-[11px] font-black uppercase tracking-wider text-slate-500 block px-0.5">
            Format Style
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            {FORMATS.map((fmt) => {
              const Icon = fmt.icon;
              const isSelected = selectedFormat === fmt.id;
              return (
                <button
                  key={fmt.id}
                  type="button"
                  onClick={() => {
                    haptics.tick();
                    setSelectedFormat(fmt.id);
                  }}
                  className={`flex items-center justify-center gap-1.5 px-2 py-2.5 rounded-2xl border text-xs font-bold transition-all cursor-pointer min-h-[44px] ${
                    isSelected
                      ? "bg-slate-900 border-slate-900 text-white shadow-xs"
                      : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{fmt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 4. Live Text Preview with Expand/Collapse toggle for mobile comfort */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between px-0.5">
            <button
              type="button"
              onClick={() => setIsPreviewExpanded(!isPreviewExpanded)}
              className="text-[11px] font-black uppercase tracking-wider text-purple-700 hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>{isPreviewExpanded ? "Collapse Preview" : "Expand Live Preview"}</span>
              <span className="text-[10px] text-slate-400">({activeText.length} chars)</span>
            </button>
            <span className="text-[10px] font-bold text-slate-500">
              Tap box to select all
            </span>
          </div>

          {isLoading ? (
            <Skeleton className="h-32 w-full rounded-2xl" />
          ) : (
            <pre
              onClick={(e) => {
                const range = document.createRange();
                range.selectNodeContents(e.currentTarget);
                const sel = window.getSelection();
                sel.removeAllRanges();
                sel.addRange(range);
                haptics.tick();
              }}
              className={`w-full overflow-y-auto p-3 rounded-2xl bg-slate-50 border border-slate-200 text-[11px] sm:text-xs text-slate-800 whitespace-pre-wrap font-mono leading-relaxed select-all transition-all ${
                isPreviewExpanded ? "max-h-72" : "max-h-28"
              }`}
            >
              {activeText || "No records found for this scope/range."}
            </pre>
          )}
        </div>

        {/* 5. Sticky Bottom Bar for Mobile Thumb Ergonomics */}
        <div className="sticky bottom-0 -mx-4 sm:-mx-6 -mb-6 px-4 sm:px-6 py-3 bg-white/95 backdrop-blur-md border-t border-slate-200/90 shadow-[0_-8px_24px_rgba(0,0,0,0.06)] flex flex-col sm:flex-row items-center gap-2 z-20">
          <Button
            type="button"
            variant="primary"
            disabled={isLoading || !activeText}
            onClick={handleCopyHistory}
            className="w-full sm:flex-1 min-h-[48px] justify-center font-black text-xs sm:text-sm shadow-md shadow-purple-600/20 active:scale-[0.98]"
          >
            {copiedRecently ? (
              <>
                <Check className="w-4 h-4 mr-1.5 stroke-[3] text-emerald-400" /> Copied to Clipboard!
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 mr-1.5" /> Copy Text to Clipboard
              </>
            )}
          </Button>

          <Button
            type="button"
            variant="outline"
            disabled={isLoading || !activeText}
            onClick={handleDownloadFile}
            className="w-full sm:w-auto min-h-[44px] justify-center font-bold text-xs text-slate-700 border-slate-200 hover:bg-slate-50"
          >
            <Download className="w-4 h-4 mr-1.5" /> Download File
          </Button>
        </div>
      </div>
    </Sheet>
  );
};

export default CopyAllHistoryModal;
