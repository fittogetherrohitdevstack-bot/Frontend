import React, { useState, useEffect, useRef } from "react";
import { Sheet } from "../ui/Sheet";
import { Button } from "../ui/Button";
import { Upload, X, Trash2, Shirt } from "lucide-react";
import { compressAndStripExif } from "../../utils/imageCompression";
import {
  PREDEFINED_CATEGORIES,
  PREDEFINED_COLORS,
  USAGE_TYPES,
  SEASONS,
  LAUNDRY_STATUSES,
} from "./wardrobeConstants";
import { toast } from "sonner";

const getInitialForm = (item) => {
  if (!item) {
    return {
      name: "",
      category: "T-shirts",
      customCategory: "",
      subCategory: "",
      color: "Black",
      customColor: "",
      colorHex: "#111827",
      secondaryColor: "",
      brand: "",
      size: "",
      usageType: "Casual",
      season: "All season",
      laundryStatus: "Clean",
      purchaseDate: "",
      purchasePrice: "",
      notes: "",
    };
  }
  const isPredefCat = PREDEFINED_CATEGORIES.includes(item.category);
  const predefCol = PREDEFINED_COLORS.find(
    (c) => c.name.toLowerCase() === String(item.color || "").toLowerCase()
  );

  return {
    name: item.name || "",
    category: isPredefCat ? item.category : "__custom__",
    customCategory: isPredefCat ? "" : item.category || "",
    subCategory: item.subCategory || "",
    color: predefCol ? predefCol.name : "__custom__",
    customColor: predefCol ? "" : item.color || "",
    colorHex: item.colorHex || predefCol?.hex || "#94A3B8",
    secondaryColor: item.secondaryColor || "",
    brand: item.brand || "",
    size: item.size || "",
    usageType: item.usageType || "Casual",
    season: item.season || "All season",
    laundryStatus: item.laundryStatus || "Clean",
    purchaseDate: item.purchaseDate ? String(item.purchaseDate).slice(0, 10) : "",
    purchasePrice:
      item.purchasePrice !== null && item.purchasePrice !== undefined
        ? String(item.purchasePrice)
        : "",
    notes: item.notes || "",
  };
};

export const ClothingFormSheet = ({
  open,
  onOpenChange,
  editingItem = null,
  onSubmit,
  isSaving = false,
}) => {
  const fileInputRef = useRef(null);
  const [form, setForm] = useState(() => getInitialForm(editingItem));
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(editingItem?.image?.url || "");
  const [removeImage, setRemoveImage] = useState(false);
  const [isCompressing, setIsCompressing] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (open) {
      setForm(getInitialForm(editingItem));
      setImageFile(null);
      setPreviewUrl(editingItem?.image?.url || "");
      setRemoveImage(false);
      setErrorMsg("");
    }
  }, [open, editingItem]);

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const setField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errorMsg) setErrorMsg("");
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const validTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    if (!validTypes.includes(file.type.toLowerCase())) {
      toast.error("Please select a JPEG, PNG, or WebP image.");
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      toast.error("Image is too large (max 12 MB before compression).");
      return;
    }

    setIsCompressing(true);
    try {
      let processed = file;
      try {
        processed = await compressAndStripExif(file, 0.9, 1200);
      } catch (_) {
        processed = file;
      }
      if (previewUrl && previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
      setImageFile(processed);
      setPreviewUrl(URL.createObjectURL(processed));
      setRemoveImage(false);
    } catch (_) {
      toast.error("Could not read the selected photo.");
    } finally {
      setIsCompressing(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleClearImage = () => {
    if (previewUrl && previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrl);
    }
    setImageFile(null);
    setPreviewUrl("");
    setRemoveImage(Boolean(editingItem?.image?.url));
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    const name = form.name.trim();
    const category =
      form.category === "__custom__" ? form.customCategory.trim() : form.category;
    const color =
      form.color === "__custom__" ? form.customColor.trim() : form.color;

    if (!name) {
      setErrorMsg("Please enter a name for this item.");
      return;
    }
    if (!category) {
      setErrorMsg("Please choose or enter a category.");
      return;
    }
    if (!color) {
      setErrorMsg("Please choose or enter a color.");
      return;
    }
    if (form.purchasePrice !== "" && (Number.isNaN(Number(form.purchasePrice)) || Number(form.purchasePrice) < 0)) {
      setErrorMsg("Purchase price must be 0 or higher.");
      return;
    }

    const fd = new FormData();
    fd.append("name", name);
    fd.append("category", category);
    fd.append("subCategory", form.subCategory.trim());
    fd.append("color", color);
    fd.append("colorHex", form.colorHex || "#94A3B8");
    fd.append("secondaryColor", form.secondaryColor.trim());
    fd.append("brand", form.brand.trim());
    fd.append("size", form.size.trim());
    fd.append("usageType", form.usageType);
    fd.append("season", form.season);
    fd.append("laundryStatus", form.laundryStatus);
    fd.append("purchaseDate", form.purchaseDate || "");
    fd.append("purchasePrice", form.purchasePrice || "");
    fd.append("notes", form.notes.trim());

    if (imageFile) {
      fd.append("image", imageFile, imageFile.name || "clothing.jpg");
    } else if (removeImage) {
      fd.append("removeImage", "true");
    }

    onSubmit?.(fd, editingItem?._id || null);
  };

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={editingItem ? "Edit Clothing Item" : "Add Clothing Item"}
      description="Upload a photo and record details for quick tracking"
    >
      <form onSubmit={handleFormSubmit} className="space-y-4 pt-1 pb-5">
        {/* Image Upload & Preview */}
        <div className="flex items-center gap-3.5">
          <div className="w-24 h-28 rounded-2xl bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center relative">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="Clothing preview"
                className="w-full h-full object-cover"
              />
            ) : (
              <Shirt className="w-8 h-8 text-slate-400" />
            )}
          </div>
          <div className="flex-1 min-w-0 space-y-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="hidden"
            />
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                isLoading={isCompressing}
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[40px] text-xs font-bold"
              >
                <Upload className="w-3.5 h-3.5 mr-1.5" />
                {previewUrl ? "Replace Photo" : "Upload Photo"}
              </Button>
              {previewUrl && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={handleClearImage}
                  className="min-h-[40px] text-xs font-bold text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="w-3.5 h-3.5 mr-1" /> Remove
                </Button>
              )}
            </div>
            <p className="text-[11px] text-slate-500 leading-snug">
              JPEG, PNG, or WebP up to 8 MB. Stored securely via Cloudinary.
            </p>
          </div>
        </div>

        {/* Name */}
        <div className="space-y-1">
          <label className="block text-xs font-bold text-slate-700" htmlFor="wardrobe-name">
            Item Name *
          </label>
          <input
            id="wardrobe-name"
            type="text"
            value={form.name}
            onChange={(e) => setField("name", e.target.value)}
            placeholder="e.g. Black Dry-Fit Gym Tee"
            maxLength={100}
            required
            className="w-full h-11 px-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-medium text-slate-900 focus:outline-none focus:bg-white focus:border-slate-900"
          />
        </div>

        {/* Category & Subcategory */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="block text-xs font-bold text-slate-700" htmlFor="wardrobe-cat">
              Category *
            </label>
            <select
              id="wardrobe-cat"
              value={form.category}
              onChange={(e) => setField("category", e.target.value)}
              className="w-full h-11 px-3 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-medium text-slate-900 focus:outline-none focus:bg-white focus:border-slate-900"
            >
              {PREDEFINED_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
              <option value="__custom__">+ Custom Category</option>
            </select>
            {form.category === "__custom__" && (
              <input
                type="text"
                value={form.customCategory}
                onChange={(e) => setField("customCategory", e.target.value)}
                placeholder="Type custom category"
                maxLength={50}
                className="w-full h-10 mt-1.5 px-3 rounded-xl bg-white border border-slate-300 text-xs font-medium text-slate-900 focus:outline-none focus:border-slate-900"
              />
            )}
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-bold text-slate-700" htmlFor="wardrobe-subcat">
              Sub-category (optional)
            </label>
            <input
              id="wardrobe-subcat"
              type="text"
              value={form.subCategory}
              onChange={(e) => setField("subCategory", e.target.value)}
              placeholder="e.g. Oversized, Slim fit"
              maxLength={60}
              className="w-full h-11 px-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-medium text-slate-900 focus:outline-none focus:bg-white focus:border-slate-900"
            />
          </div>
        </div>

        {/* Color Selector + Custom Picker */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-bold text-slate-700">Primary Color *</label>
            <span className="text-[11px] font-semibold text-slate-500">
              {form.color === "__custom__" ? form.customColor || "Custom" : form.color}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {PREDEFINED_COLORS.map((col) => {
              const active = form.color === col.name;
              return (
                <button
                  key={col.name}
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      color: col.name,
                      colorHex: col.hex,
                    }))
                  }
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border text-[11px] font-bold cursor-pointer transition-all ${
                    active
                      ? "bg-slate-900 text-white border-slate-900"
                      : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <span
                    className="w-3 h-3 rounded-full border border-slate-300/70 shrink-0"
                    style={{ backgroundColor: col.hex }}
                  />
                  <span>{col.name}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setField("color", "__custom__")}
              className={`px-2.5 py-1.5 rounded-full border text-[11px] font-bold cursor-pointer ${
                form.color === "__custom__"
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-700 border-dashed border-slate-300 hover:bg-slate-50"
              }`}
            >
              + Custom
            </button>
          </div>
          {form.color === "__custom__" && (
            <div className="flex items-center gap-2 pt-1">
              <input
                type="color"
                aria-label="Custom color picker"
                value={form.colorHex || "#64748B"}
                onChange={(e) => setField("colorHex", e.target.value)}
                className="w-11 h-10 rounded-xl border border-slate-200 p-0.5 cursor-pointer bg-white shrink-0"
              />
              <input
                type="text"
                value={form.customColor}
                onChange={(e) => setField("customColor", e.target.value)}
                placeholder="Color name (e.g. Olive Green)"
                maxLength={40}
                className="flex-1 h-10 px-3 rounded-xl bg-white border border-slate-300 text-xs font-medium text-slate-900 focus:outline-none focus:border-slate-900"
              />
            </div>
          )}
        </div>

        {/* Usage, Season, Laundry Status */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="space-y-1">
            <label className="block text-xs font-bold text-slate-700" htmlFor="wardrobe-usage">
              Usage
            </label>
            <select
              id="wardrobe-usage"
              value={form.usageType}
              onChange={(e) => setField("usageType", e.target.value)}
              className="w-full h-11 px-3 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-medium text-slate-900 focus:outline-none focus:bg-white focus:border-slate-900"
            >
              {USAGE_TYPES.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-bold text-slate-700" htmlFor="wardrobe-season">
              Season
            </label>
            <select
              id="wardrobe-season"
              value={form.season}
              onChange={(e) => setField("season", e.target.value)}
              className="w-full h-11 px-3 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-medium text-slate-900 focus:outline-none focus:bg-white focus:border-slate-900"
            >
              {SEASONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-bold text-slate-700" htmlFor="wardrobe-status">
              Status
            </label>
            <select
              id="wardrobe-status"
              value={form.laundryStatus}
              onChange={(e) => setField("laundryStatus", e.target.value)}
              className="w-full h-11 px-3 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-medium text-slate-900 focus:outline-none focus:bg-white focus:border-slate-900"
            >
              {LAUNDRY_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Brand, Size, Secondary Color */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div className="space-y-1">
            <label className="block text-xs font-bold text-slate-700" htmlFor="wardrobe-brand">
              Brand
            </label>
            <input
              id="wardrobe-brand"
              type="text"
              value={form.brand}
              onChange={(e) => setField("brand", e.target.value)}
              placeholder="Nike, Uniqlo..."
              maxLength={80}
              className="w-full h-11 px-3 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-medium text-slate-900 focus:outline-none focus:bg-white focus:border-slate-900"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-xs font-bold text-slate-700" htmlFor="wardrobe-size">
              Size
            </label>
            <input
              id="wardrobe-size"
              type="text"
              value={form.size}
              onChange={(e) => setField("size", e.target.value)}
              placeholder="M, 32, UK 9"
              maxLength={30}
              className="w-full h-11 px-3 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-medium text-slate-900 focus:outline-none focus:bg-white focus:border-slate-900"
            />
          </div>
          <div className="space-y-1 col-span-2 sm:col-span-1">
            <label className="block text-xs font-bold text-slate-700" htmlFor="wardrobe-scolor">
              2nd Color
            </label>
            <input
              id="wardrobe-scolor"
              type="text"
              value={form.secondaryColor}
              onChange={(e) => setField("secondaryColor", e.target.value)}
              placeholder="Optional"
              maxLength={40}
              className="w-full h-11 px-3 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-medium text-slate-900 focus:outline-none focus:bg-white focus:border-slate-900"
            />
          </div>
        </div>

        {/* Purchase Info (Optional) */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="block text-xs font-bold text-slate-700" htmlFor="wardrobe-price">
              Price (₹ optional)
            </label>
            <input
              id="wardrobe-price"
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              value={form.purchasePrice}
              onChange={(e) => setField("purchasePrice", e.target.value)}
              placeholder="e.g. 1499"
              className="w-full h-11 px-3 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-medium text-slate-900 focus:outline-none focus:bg-white focus:border-slate-900"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-xs font-bold text-slate-700" htmlFor="wardrobe-pdate">
              Purchase Date
            </label>
            <input
              id="wardrobe-pdate"
              type="date"
              value={form.purchaseDate}
              onChange={(e) => setField("purchaseDate", e.target.value)}
              className="w-full h-11 px-3 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-medium text-slate-900 focus:outline-none focus:bg-white focus:border-slate-900"
            />
          </div>
        </div>

        {/* Notes */}
        <div className="space-y-1">
          <label className="block text-xs font-bold text-slate-700" htmlFor="wardrobe-notes">
            Notes
          </label>
          <textarea
            id="wardrobe-notes"
            rows={2}
            value={form.notes}
            onChange={(e) => setField("notes", e.target.value)}
            placeholder="Care instructions, fit notes, occasion..."
            maxLength={500}
            className="w-full p-3 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-medium text-slate-900 focus:outline-none focus:bg-white focus:border-slate-900"
          />
        </div>

        {errorMsg && (
          <p className="text-xs font-bold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2 flex items-center gap-1.5">
            <X className="w-3.5 h-3.5 shrink-0" /> {errorMsg}
          </p>
        )}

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
            type="submit"
            variant="primary"
            isLoading={isSaving || isCompressing}
            className="min-h-[44px] font-black px-5"
          >
            {editingItem ? "Save Changes" : "Add to Wardrobe"}
          </Button>
        </div>
      </form>
    </Sheet>
  );
};

export default ClothingFormSheet;
