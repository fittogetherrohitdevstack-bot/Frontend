import React, { useState, useEffect, useMemo } from "react";
import { Sheet } from "../ui/Sheet";
import { Button } from "../ui/Button";
import { Switch } from "../ui/Switch";
import { ClothingCard } from "./ClothingCard";
import { OCCASIONS, SEASONS } from "./wardrobeConstants";
import { AlertTriangle, X } from "lucide-react";

export const OutfitBuilderSheet = ({
  open,
  onOpenChange,
  editingOutfit = null,
  inventory = [],
  onSave,
  isSaving = false,
}) => {
  const [name, setName] = useState("");
  const [occasion, setOccasion] = useState("Casual");
  const [activityType, setActivityType] = useState("");
  const [season, setSeason] = useState("All season");
  const [notes, setNotes] = useState("");
  const [plannedDate, setPlannedDate] = useState("");
  const [selectedIds, setSelectedIds] = useState([]);
  const [showUncleanOverride, setShowUncleanOverride] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (open) {
      if (editingOutfit) {
        const ids = (editingOutfit.items || []).map((i) => String(i._id || i));
        const hasUnclean = (editingOutfit.items || []).some(
          (i) => typeof i === "object" && i.laundryStatus && i.laundryStatus !== "Clean"
        );
        setName(editingOutfit.name || "");
        setOccasion(editingOutfit.occasion || "Casual");
        setActivityType(editingOutfit.activityType || "");
        setSeason(editingOutfit.season || "All season");
        setNotes(editingOutfit.notes || "");
        setPlannedDate(editingOutfit.plannedDates?.[0] || "");
        setSelectedIds(ids);
        setShowUncleanOverride(hasUnclean);
      } else {
        setName("");
        setOccasion("Casual");
        setActivityType("");
        setSeason("All season");
        setNotes("");
        setPlannedDate("");
        setSelectedIds([]);
        setShowUncleanOverride(false);
      }
      setErrorMsg("");
    }
  }, [open, editingOutfit]);

  const displayedItems = useMemo(() => {
    if (showUncleanOverride) return inventory;
    return inventory.filter((it) => it.laundryStatus === "Clean" || selectedIds.includes(String(it._id)));
  }, [inventory, showUncleanOverride, selectedIds]);

  const selectedUncleanItems = useMemo(
    () =>
      inventory.filter(
        (it) => selectedIds.includes(String(it._id)) && it.laundryStatus !== "Clean"
      ),
    [inventory, selectedIds]
  );

  const toggleItem = (item) => {
    const id = String(item._id);
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
    if (errorMsg) setErrorMsg("");
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg("Give this outfit a name.");
      return;
    }
    if (selectedIds.length === 0) {
      setErrorMsg("Select at least one clothing item.");
      return;
    }

    onSave?.(
      {
        name: name.trim(),
        items: selectedIds,
        occasion,
        activityType: activityType.trim(),
        season,
        notes: notes.trim(),
        plannedDates: plannedDate ? [plannedDate] : editingOutfit?.plannedDates || [],
        allowUnclean: showUncleanOverride && selectedUncleanItems.length > 0,
      },
      editingOutfit?._id || null
    );
  };

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={editingOutfit ? "Edit Outfit" : "Create Outfit"}
      description="Clean items are shown by default so every planned outfit is ready to wear."
    >
      <form onSubmit={handleSubmit} className="space-y-4 pt-1 pb-5">
        <div className="space-y-1">
          <label className="block text-xs font-bold text-slate-700" htmlFor="outfit-name">
            Outfit Name *
          </label>
          <input
            id="outfit-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Push Day Gym Kit"
            maxLength={100}
            className="w-full h-11 px-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-medium text-slate-900 focus:outline-none focus:bg-white focus:border-slate-900"
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          <div className="space-y-1">
            <label className="block text-xs font-bold text-slate-700">Occasion</label>
            <select
              value={occasion}
              onChange={(e) => setOccasion(e.target.value)}
              className="w-full h-11 px-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-medium text-slate-900"
            >
              {OCCASIONS.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label className="block text-xs font-bold text-slate-700">Season</label>
            <select
              value={season}
              onChange={(e) => setSeason(e.target.value)}
              className="w-full h-11 px-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-medium text-slate-900"
            >
              {SEASONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1 col-span-2 sm:col-span-1">
            <label className="block text-xs font-bold text-slate-700">Plan Date</label>
            <input
              type="date"
              value={plannedDate}
              onChange={(e) => setPlannedDate(e.target.value)}
              className="w-full h-11 px-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-medium text-slate-900"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <input
            type="text"
            value={activityType}
            onChange={(e) => setActivityType(e.target.value)}
            placeholder="Activity type (optional, e.g. Upper Body)"
            className="h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium"
          />
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Outfit notes (optional)"
            className="h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium"
          />
        </div>

        {/* Manual Override Toggle for Non-Clean Items */}
        <div className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-200/90">
          <div className="min-w-0">
            <p className="text-xs font-bold text-slate-800">
              Show Dirty / Washing / Drying items
            </p>
            <p className="text-[11px] text-slate-500">
              Manual override if you plan ahead for laundry day.
            </p>
          </div>
          <Switch checked={showUncleanOverride} onCheckedChange={setShowUncleanOverride} />
        </div>

        {selectedUncleanItems.length > 0 && (
          <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-900 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
            <span>
              Warning: Includes non-clean items:{" "}
              {selectedUncleanItems.map((i) => `${i.name} (${i.laundryStatus})`).join(", ")}.
            </span>
          </div>
        )}

        {/* Item Picker Grid */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-wider text-slate-500">
              Select Items ({selectedIds.length} picked)
            </span>
          </div>
          {displayedItems.length === 0 ? (
            <p className="text-xs text-slate-500 p-4 rounded-2xl bg-slate-50 text-center">
              No Clean items available. Toggle override above or mark laundry Clean first.
            </p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-72 overflow-y-auto pr-0.5">
              {displayedItems.map((item) => (
                <ClothingCard
                  key={item._id}
                  item={item}
                  selectable
                  selected={selectedIds.includes(String(item._id))}
                  onClick={toggleItem}
                />
              ))}
            </div>
          )}
        </div>

        {errorMsg && (
          <p className="text-xs font-bold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2 flex items-center gap-1.5">
            <X className="w-3.5 h-3.5 shrink-0" /> {errorMsg}
          </p>
        )}

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
          <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} className="min-h-[44px]">
            Cancel
          </Button>
          <Button type="submit" variant="primary" isLoading={isSaving} className="min-h-[44px] font-black px-5">
            {editingOutfit ? "Save Outfit" : "Create Outfit"}
          </Button>
        </div>
      </form>
    </Sheet>
  );
};

export default OutfitBuilderSheet;
