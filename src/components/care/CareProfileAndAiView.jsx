import React, { useState, useEffect } from "react";
import { GlassCard } from "../ui/GlassCard";
import { Button } from "../ui/Button";
import { Sheet } from "../ui/Sheet";
import { Sparkles, Save, ShieldAlert, Check, Trash2, Plus } from "lucide-react";
import { haptics } from "../../motion/Haptics";
import { toast } from "sonner";

const SKIN_TYPES = [
  { id: "oily", label: "Oily" },
  { id: "dry", label: "Dry" },
  { id: "combination", label: "Combination" },
  { id: "normal", label: "Normal" },
  { id: "sensitive", label: "Sensitive" },
  { id: "unsure", label: "Unsure" },
];

const SKIN_CONCERNS = [
  "Acne / Breakouts",
  "Dryness",
  "Oiliness",
  "Dullness",
  "Uneven Tone",
  "Dark Spots",
  "Redness",
  "Large Pores",
];

const SKIN_SENSITIVITIES = [
  "Fragrance",
  "Salicylic Acid (BHA)",
  "Vitamin C",
  "Niacinamide",
  "Retinol / Retinoids",
  "Benzoyl Peroxide",
];

const SCALP_TYPES = [
  { id: "oily", label: "Oily" },
  { id: "dry", label: "Dry" },
  { id: "balanced", label: "Balanced" },
  { id: "sensitive", label: "Sensitive" },
  { id: "flaky_dandruff", label: "Flaky / Dandruff" },
  { id: "unsure", label: "Unsure" },
];

const HAIR_TYPES = [
  { id: "straight", label: "Straight" },
  { id: "wavy", label: "Wavy" },
  { id: "curly", label: "Curly" },
  { id: "coily", label: "Coily" },
  { id: "fine", label: "Fine" },
  { id: "thick", label: "Thick" },
  { id: "unsure", label: "Unsure" },
];

const HAIR_CONCERNS = [
  "Hair Fall / Thinning",
  "Dandruff / Flakes",
  "Frizz / Dryness",
  "Oily Scalp",
  "Split Ends / Breakage",
  "Slow Growth",
  "Heat / Color Damage",
  "Dullness",
];

const HAIR_SENSITIVITIES = [
  "Sulfates",
  "Silicones",
  "Fragrance",
  "Essential Oils",
  "Parabens",
  "Alcohol / Drying Sprays",
];

export const CareProfileAndAiView = ({
  domain = "skin",
  profile,
  onSaveProfile,
  onGenerateAiRoutine,
  onApplyAiRoutines,
  aiPreview,
  setAiPreview,
  isSavingProfile = false,
  isGeneratingAi = false,
  isApplyingAi = false,
}) => {
  const isSkin = domain === "skin";

  // Shared + Skin / Hair specific fields
  const [skinType, setSkinType] = useState("unsure");
  const [scalpType, setScalpType] = useState("unsure");
  const [hairType, setHairType] = useState("unsure");
  const [porosity, setPorosity] = useState("unsure");
  const [washFrequency, setWashFrequency] = useState("unspecified");
  const [sunExposure, setSunExposure] = useState("unspecified");

  const [concerns, setConcerns] = useState([]);
  const [allergies, setAllergies] = useState([]);
  const [customAllergy, setCustomAllergy] = useState("");
  const [currentProducts, setCurrentProducts] = useState("");
  const [preferredDurationMinutes, setPreferredDurationMinutes] = useState(5);
  const [preferredStepCount, setPreferredStepCount] = useState(4);
  const [budgetPreference, setBudgetPreference] = useState("unspecified");

  const [reviewRoutines, setReviewRoutines] = useState([]);
  const [replaceExisting, setReplaceExisting] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setSkinType(profile.skinType || "unsure");
    setScalpType(profile.scalpType || "unsure");
    setHairType(profile.hairType || "unsure");
    setPorosity(profile.porosity || "unsure");
    setWashFrequency(profile.washFrequency || "unspecified");
    setSunExposure(profile.sunExposure || "unspecified");
    setConcerns(profile.concerns || []);
    setAllergies(profile.allergiesOrSensitivities || []);
    setCurrentProducts(profile.currentProducts || "");
    setPreferredDurationMinutes(profile.preferredDurationMinutes || 5);
    setPreferredStepCount(profile.preferredStepCount || 4);
    setBudgetPreference(profile.budgetPreference || "unspecified");
  }, [profile]);

  useEffect(() => {
    if (aiPreview) {
      const list = [
        aiPreview.amRoutine && { ...aiPreview.amRoutine, selected: true },
        aiPreview.washDayRoutine && { ...aiPreview.washDayRoutine, selected: true },
        aiPreview.pmRoutine && { ...aiPreview.pmRoutine, selected: true },
        aiPreview.weeklyRoutine && { ...aiPreview.weeklyRoutine, selected: true },
      ].filter(Boolean);
      setReviewRoutines(JSON.parse(JSON.stringify(list)));
    }
  }, [aiPreview]);

  const buildPayload = () =>
    isSkin
      ? {
          skinType,
          concerns,
          allergiesOrSensitivities: allergies,
          currentProducts: currentProducts.trim(),
          sunExposure,
          preferredDurationMinutes: Number(preferredDurationMinutes) || 5,
          preferredStepCount: Number(preferredStepCount) || 4,
          budgetPreference,
          onboardingCompleted: true,
        }
      : {
          scalpType,
          hairType,
          porosity,
          washFrequency,
          concerns,
          allergiesOrSensitivities: allergies,
          currentProducts: currentProducts.trim(),
          preferredDurationMinutes: Number(preferredDurationMinutes) || 5,
          preferredStepCount: Number(preferredStepCount) || 4,
          budgetPreference,
          onboardingCompleted: true,
        };

  const handleSave = (e) => {
    e.preventDefault();
    haptics.selection();
    onSaveProfile?.(buildPayload());
  };

  const handleGenerateClick = async () => {
    haptics.goal();
    const payload = buildPayload();
    await onSaveProfile?.(payload, { silent: true });
    onGenerateAiRoutine?.(payload);
  };

  const concernOptions = isSkin ? SKIN_CONCERNS : HAIR_CONCERNS;
  const sensitivityOptions = isSkin ? SKIN_SENSITIVITIES : HAIR_SENSITIVITIES;

  return (
    <div className="space-y-4">
      <GlassCard className="p-4 sm:p-5 rounded-3xl bg-white/95 border-slate-200/90 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base sm:text-lg font-black text-slate-900">
              {isSkin ? "Skin Profile & Preferences" : "Hair & Scalp Profile"}
            </h2>
            <p className="text-xs text-slate-500">
              Optional questions — skip what you aren&apos;t sure about so AI tailors safely.
            </p>
          </div>
          <Button
            type="button"
            variant="primary"
            isLoading={isGeneratingAi}
            onClick={handleGenerateClick}
            className="text-xs font-black min-h-[42px] shadow-md shadow-purple-600/20"
          >
            <Sparkles className="w-4 h-4 mr-1.5" /> Generate My{" "}
            {isSkin ? "Skin" : "Hair"} Routine with AI
          </Button>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          {isSkin ? (
            <div className="space-y-1.5">
              <label className="text-xs font-black uppercase text-slate-500 block">
                Skin Type
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                {SKIN_TYPES.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setSkinType(st.id)}
                    className={`py-2 px-2 rounded-xl text-xs font-extrabold border cursor-pointer transition-all ${
                      skinType === st.id
                        ? "bg-purple-600 text-white border-purple-600"
                        : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              <div className="space-y-1.5">
                <label className="text-xs font-black uppercase text-slate-500 block">
                  Scalp Type
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                  {SCALP_TYPES.map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setScalpType(st.id)}
                      className={`py-2 px-2 rounded-xl text-xs font-extrabold border cursor-pointer transition-all ${
                        scalpType === st.id
                          ? "bg-teal-600 text-white border-teal-600"
                          : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-black uppercase text-slate-500 block">
                  Hair Texture / Type
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-7 gap-1.5">
                  {HAIR_TYPES.map((ht) => (
                    <button
                      key={ht.id}
                      type="button"
                      onClick={() => setHairType(ht.id)}
                      className={`py-2 px-2 rounded-xl text-xs font-extrabold border cursor-pointer transition-all ${
                        hairType === ht.id
                          ? "bg-teal-600 text-white border-teal-600"
                          : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      {ht.label}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Concerns */}
          <div className="space-y-1.5">
            <label className="text-xs font-black uppercase text-slate-500 block">
              Main Concerns (Optional)
            </label>
            <div className="flex flex-wrap gap-1.5">
              {concernOptions.map((c) => {
                const active = concerns.includes(c);
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() =>
                      setConcerns((prev) =>
                        active ? prev.filter((x) => x !== c) : [...prev, c]
                      )
                    }
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                      active
                        ? "bg-indigo-600 text-white border-indigo-600"
                        : "bg-slate-50 text-slate-700 border-slate-200"
                    }`}
                  >
                    {c}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sensitivities / Avoid */}
          <div className="space-y-1.5">
            <label className="text-xs font-black uppercase text-slate-500 block">
              Ingredients to Avoid / Sensitivities (Optional)
            </label>
            <div className="flex flex-wrap gap-1.5">
              {sensitivityOptions.map((a) => {
                const active = allergies.includes(a);
                return (
                  <button
                    key={a}
                    type="button"
                    onClick={() =>
                      setAllergies((prev) =>
                        active ? prev.filter((x) => x !== a) : [...prev, a]
                      )
                    }
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                      active
                        ? "bg-rose-600 text-white border-rose-600"
                        : "bg-slate-50 text-slate-700 border-slate-200"
                    }`}
                  >
                    {a}
                  </button>
                );
              })}
            </div>
            <div className="flex gap-2 pt-1">
              <input
                type="text"
                placeholder="Add another allergy or ingredient to avoid..."
                value={customAllergy}
                onChange={(e) => setCustomAllergy(e.target.value)}
                className="flex-1 h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  const clean = customAllergy.trim();
                  if (clean && !allergies.includes(clean)) {
                    setAllergies((a) => [...a, clean]);
                    setCustomAllergy("");
                  }
                }}
                className="px-3 h-9 rounded-xl bg-slate-900 text-white text-xs font-black cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Preferences Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {isSkin ? (
              <div>
                <label className="text-[11px] font-black uppercase text-slate-500 block mb-1">
                  Sun Exposure
                </label>
                <select
                  value={sunExposure}
                  onChange={(e) => setSunExposure(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800"
                >
                  <option value="unspecified">Skip / Unspecified</option>
                  <option value="low">Mostly Indoors</option>
                  <option value="moderate">Moderate Daily</option>
                  <option value="high">High Outdoors</option>
                </select>
              </div>
            ) : (
              <div>
                <label className="text-[11px] font-black uppercase text-slate-500 block mb-1">
                  Wash Frequency
                </label>
                <select
                  value={washFrequency}
                  onChange={(e) => setWashFrequency(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800"
                >
                  <option value="unspecified">Skip / Unspecified</option>
                  <option value="daily">Daily</option>
                  <option value="alternate_days">Every 2 Days</option>
                  <option value="twice_weekly">Twice a Week</option>
                  <option value="weekly">Once a Week</option>
                </select>
              </div>
            )}

            <div>
              <label className="text-[11px] font-black uppercase text-slate-500 block mb-1">
                Max Steps per Routine
              </label>
              <input
                type="number"
                min="2"
                max="8"
                value={preferredStepCount}
                onChange={(e) => setPreferredStepCount(Number(e.target.value) || 4)}
                className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-black text-slate-900"
              />
            </div>

            <div>
              <label className="text-[11px] font-black uppercase text-slate-500 block mb-1">
                Budget Preference
              </label>
              <select
                value={budgetPreference}
                onChange={(e) => setBudgetPreference(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800"
              >
                <option value="unspecified">Any / Unspecified</option>
                <option value="budget">Budget Friendly</option>
                <option value="mid_range">Mid Range</option>
                <option value="flexible">Flexible</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-black uppercase text-slate-500 block mb-1">
                Current Products (Optional)
              </label>
              <input
                type="text"
                value={currentProducts}
                onChange={(e) => setCurrentProducts(e.target.value)}
                placeholder={
                  isSkin
                    ? "e.g. Gentle Cleanser, SPF 50..."
                    : "e.g. Mild Shampoo, Rosemary Oil..."
                }
                className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs"
              />
            </div>
            <div>
              <label className="text-[11px] font-black uppercase text-slate-500 block mb-1">
                Preferred Routine Time (Minutes)
              </label>
              <input
                type="number"
                min="1"
                max="30"
                value={preferredDurationMinutes}
                onChange={(e) => setPreferredDurationMinutes(Number(e.target.value) || 5)}
                className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-black"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <Button
              type="submit"
              variant="secondary"
              isLoading={isSavingProfile}
              className="flex-1 min-h-[44px] justify-center text-xs font-black"
            >
              <Save className="w-4 h-4 mr-1.5" /> Save Profile
            </Button>
            <Button
              type="button"
              variant="primary"
              isLoading={isGeneratingAi}
              onClick={handleGenerateClick}
              className="flex-1 min-h-[44px] justify-center text-xs font-black"
            >
              <Sparkles className="w-4 h-4 mr-1.5" /> Save &amp; Generate AI Routine
            </Button>
          </div>
        </form>
      </GlassCard>

      {/* AI Generated Review & Approval Sheet */}
      <Sheet
        open={Boolean(aiPreview)}
        onOpenChange={(open) => {
          if (!open) setAiPreview(null);
        }}
        title={`Review Your AI ${isSkin ? "Skincare" : "Hair Care"} Plan`}
        description="Edit steps or uncheck any routine before approving. Past daily history is always preserved."
      >
        {aiPreview && (
          <div className="space-y-4 pb-8">
            <div className="p-3 rounded-2xl bg-purple-50 border border-purple-200 text-xs text-purple-950 font-medium space-y-1.5">
              <p className="font-black">{aiPreview.rationale}</p>
              {(aiPreview.safetyNotes || []).map((n, idx) => (
                <p key={idx} className="text-[11px] flex items-start gap-1.5 text-purple-900">
                  <ShieldAlert className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                  <span>{n}</span>
                </p>
              ))}
            </div>

            {reviewRoutines.map((r, rIdx) => (
              <div
                key={rIdx}
                className={`p-3.5 rounded-2xl border space-y-2.5 ${
                  r.selected
                    ? "bg-white border-purple-300"
                    : "bg-slate-50 border-slate-200 opacity-60"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <label className="flex items-center gap-2 font-black text-sm text-slate-900 cursor-pointer flex-1 min-w-0">
                    <input
                      type="checkbox"
                      checked={Boolean(r.selected)}
                      onChange={(e) => {
                        const val = e.target.checked;
                        setReviewRoutines((prev) =>
                          prev.map((item, i) =>
                            i === rIdx ? { ...item, selected: val } : item
                          )
                        );
                      }}
                      className="w-4 h-4 rounded text-purple-600"
                    />
                    <input
                      type="text"
                      value={r.name}
                      onChange={(e) => {
                        const v = e.target.value;
                        setReviewRoutines((prev) =>
                          prev.map((item, i) => (i === rIdx ? { ...item, name: v } : item))
                        );
                      }}
                      className="bg-transparent font-black text-sm text-slate-900 focus:outline-none border-b border-transparent focus:border-purple-400 flex-1 min-w-0"
                    />
                  </label>
                  <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 shrink-0">
                    {String(r.routineType).replace("_", " ")}
                  </span>
                </div>

                <div className="space-y-2">
                  {(r.steps || []).map((st, sIdx) => (
                    <div
                      key={sIdx}
                      className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <input
                          type="text"
                          value={st.name}
                          onChange={(e) => {
                            const v = e.target.value;
                            setReviewRoutines((prev) =>
                              prev.map((rt, ri) =>
                                ri === rIdx
                                  ? {
                                      ...rt,
                                      steps: rt.steps.map((stepObj, si) =>
                                        si === sIdx ? { ...stepObj, name: v } : stepObj
                                      ),
                                    }
                                  : rt
                              )
                            );
                          }}
                          className="font-black text-slate-900 bg-white px-2 py-1 rounded-lg border border-slate-200 flex-1 min-w-0"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setReviewRoutines((prev) =>
                              prev.map((rt, ri) =>
                                ri === rIdx
                                  ? { ...rt, steps: rt.steps.filter((_, si) => si !== sIdx) }
                                  : rt
                              )
                            )
                          }
                          className="w-7 h-7 rounded-lg text-rose-500 hover:bg-rose-50 flex items-center justify-center shrink-0 cursor-pointer"
                          title="Remove suggested step"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      {st.whyIncluded && (
                        <p className="text-[11px] text-slate-600">
                          <strong>Why:</strong> {st.whyIncluded}
                        </p>
                      )}
                      {st.usageGuidance && (
                        <p className="text-[10px] text-slate-500">{st.usageGuidance}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}

            <label className="flex items-center gap-2 text-xs font-bold text-slate-700 p-2.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={replaceExisting}
                onChange={(e) => setReplaceExisting(e.target.checked)}
                className="w-4 h-4 rounded text-purple-600"
              />
              <span>
                Pause previously active routines of matching types (keeps all past history)
              </span>
            </label>

            <div className="grid grid-cols-2 gap-2.5">
              <Button
                type="button"
                variant="outline"
                onClick={() => setAiPreview(null)}
                className="min-h-[44px] justify-center text-xs font-bold"
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="primary"
                isLoading={isApplyingAi}
                onClick={() => {
                  const approved = reviewRoutines.filter(
                    (r) => r.selected && (r.steps || []).length > 0
                  );
                  if (approved.length === 0) {
                    toast.error("Keep at least one routine with steps to save.");
                    return;
                  }
                  onApplyAiRoutines?.(approved, replaceExisting);
                }}
                className="min-h-[44px] justify-center text-xs font-black"
              >
                <Check className="w-4 h-4 mr-1.5 stroke-[3]" /> Approve &amp; Save
              </Button>
            </div>
          </div>
        )}
      </Sheet>
    </div>
  );
};

export default CareProfileAndAiView;
