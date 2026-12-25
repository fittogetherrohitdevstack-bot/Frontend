import React, { useMemo, useState } from "react";
import { Sheet } from "../ui/Sheet";
import { Button } from "../ui/Button";
import { Switch } from "../ui/Switch";
import {
  FileJson,
  Copy,
  Check,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  Clock,
} from "lucide-react";
import { copyTextToClipboard } from "../../utils/dietFormat";
import {
  getSampleCareJson,
  generateCareAiPrompt,
  parseCareRoutineJson,
} from "../../utils/careJsonFormat";
import { toast } from "sonner";
import { haptics } from "../../motion/Haptics";

export const CareJsonImportSheet = ({
  open,
  onOpenChange,
  domain = "skin",
  onImportRoutines,
  isImporting = false,
}) => {
  const isSkin = domain === "skin";
  const [jsonText, setJsonText] = useState("");
  const [aiNotes, setAiNotes] = useState("");
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [replaceExistingOfSameType, setReplaceExistingOfSameType] = useState(false);

  const parsed = useMemo(() => {
    if (!jsonText.trim()) return null;
    return parseCareRoutineJson(jsonText, domain);
  }, [jsonText, domain]);

  const handleLoadSample = () => {
    setJsonText(getSampleCareJson(domain));
    haptics.tap?.();
    toast.info(`Loaded sample ${isSkin ? "skincare" : "hair care"} JSON — edit or import directly!`);
  };

  const handleCopyPrompt = async () => {
    try {
      await copyTextToClipboard(generateCareAiPrompt(domain, aiNotes));
      setCopiedPrompt(true);
      haptics.goal();
      toast.success("AI JSON prompt copied! Paste it into ChatGPT, Gemini, or Claude.");
      setTimeout(() => setCopiedPrompt(false), 2500);
    } catch (_) {
      toast.error("Could not access clipboard automatically");
    }
  };

  const handleSubmit = () => {
    if (!parsed?.ok) return;
    onImportRoutines?.(
      {
        routines: parsed.routines,
        replaceExistingOfSameType,
      },
      () => {
        setJsonText("");
        onOpenChange(false);
      }
    );
  };

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={`Import ${isSkin ? "Skin Care" : "Hair Care"} JSON`}
      description="Paste your custom routine JSON or ChatGPT / Gemini JSON reply"
    >
      <div className="space-y-4 pt-1 pb-4">
        {/* Quick Sample & AI Prompt Helpers */}
        <div
          className={`p-3 rounded-2xl border space-y-2.5 ${
            isSkin
              ? "bg-purple-50/70 border-purple-200/80"
              : "bg-teal-50/70 border-teal-200/80"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span
              className={`text-[11px] font-black uppercase tracking-wider ${
                isSkin ? "text-purple-900" : "text-teal-900"
              }`}
            >
              Quick Template & AI Prompt
            </span>
            <button
              type="button"
              onClick={handleLoadSample}
              className="text-xs font-extrabold underline text-slate-800 hover:text-slate-950 min-h-[36px] px-1 cursor-pointer"
            >
              Load Sample JSON
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={aiNotes}
              onChange={(e) => setAiNotes(e.target.value)}
              placeholder={
                isSkin
                  ? "Optional: e.g. oily acne skin, budget friendly"
                  : "Optional: e.g. wavy dry hair, twice-week wash"
              }
              className="flex-1 min-h-[42px] px-3 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-900 focus:outline-none focus:border-slate-400"
            />
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={handleCopyPrompt}
              className="min-h-[42px] text-xs font-extrabold shrink-0"
            >
              {copiedPrompt ? (
                <>
                  <Check className="w-3.5 h-3.5 mr-1.5 text-emerald-600" /> Prompt Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 mr-1.5" /> Copy AI Prompt
                </>
              )}
            </Button>
          </div>
        </div>

        {/* JSON Textarea */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor={`care-json-input-${domain}`}
              className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5"
            >
              <FileJson className="w-4 h-4 text-slate-500" /> Paste Routine JSON
            </label>
            {jsonText && (
              <button
                type="button"
                onClick={() => setJsonText("")}
                className="text-xs font-bold text-slate-500 hover:text-slate-800 min-h-[32px] px-2 cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>

          <textarea
            id={`care-json-input-${domain}`}
            rows={7}
            value={jsonText}
            onChange={(e) => setJsonText(e.target.value)}
            placeholder={
              domain === "hair"
                ? 'Paste `{ "routines": [ { "name": "Wash Day", "routineType": "wash_day", "steps": [...] } ] }`'
                : 'Paste `{ "routines": [ { "name": "Morning AM", "routineType": "am", "steps": [...] } ] }`'
            }
            className="w-full p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-900 focus:outline-none focus:border-slate-400 focus:bg-white"
          />
        </div>

        {/* Validation Error */}
        {parsed && !parsed.ok && (
          <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-semibold flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{parsed.error}</span>
          </div>
        )}

        {/* Valid Parsed Preview */}
        {parsed?.ok && (
          <div className="p-3.5 rounded-2xl bg-emerald-50/75 border border-emerald-200 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-black text-emerald-900 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Ready to Import
              </span>
              <span className="text-[11px] font-bold text-emerald-800 bg-emerald-200/70 px-2.5 py-0.5 rounded-full">
                {parsed.routines.length} Routine{parsed.routines.length === 1 ? "" : "s"} ·{" "}
                {parsed.totalSteps} Steps
              </span>
            </div>

            <div className="space-y-2 max-h-48 overflow-y-auto pr-0.5">
              {parsed.routines.map((rt, idx) => (
                <div
                  key={`${rt.name}-${idx}`}
                  className="p-2.5 rounded-xl bg-white border border-emerald-200/80 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-slate-900 truncate">
                      {rt.name}
                    </span>
                    <span className="text-[10px] font-bold uppercase text-slate-500 flex items-center gap-1 shrink-0">
                      <Clock className="w-3 h-3" /> {rt.timeOfDay} · {rt.routineType.replace("_", " ")}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {rt.steps.map((s, sIdx) => (
                      <span
                        key={sIdx}
                        className="px-2 py-0.5 rounded-lg bg-slate-100 text-[11px] font-semibold text-slate-700"
                      >
                        {sIdx + 1}. {s.name}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between gap-3 pt-1 border-t border-emerald-200/70">
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-800">
                  Pause existing active routines of same type
                </p>
                <p className="text-[11px] text-slate-500">
                  Turn off to keep your existing routines active too.
                </p>
              </div>
              <Switch
                checked={replaceExistingOfSameType}
                onCheckedChange={setReplaceExistingOfSameType}
              />
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
          <Button
            type="button"
            variant="ghost"
            onClick={() => onOpenChange(false)}
            className="min-h-[44px]"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="primary"
            disabled={!parsed?.ok}
            isLoading={isImporting}
            onClick={handleSubmit}
            className="min-h-[44px] font-black"
          >
            <Sparkles className="w-4 h-4 mr-1.5" />
            {parsed?.ok
              ? `Import ${parsed.routines.length} Routine${parsed.routines.length === 1 ? "" : "s"}`
              : "Import JSON"}
          </Button>
        </div>
      </div>
    </Sheet>
  );
};

export default CareJsonImportSheet;
