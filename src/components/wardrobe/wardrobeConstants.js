export const PREDEFINED_CATEGORIES = [
  "T-shirts",
  "Shirts",
  "Jeans",
  "Trousers",
  "Shorts",
  "Joggers",
  "Hoodies",
  "Jackets",
  "Sweaters",
  "Innerwear",
  "Socks",
  "Shoes",
  "Accessories",
  "Other",
];

export const USAGE_TYPES = ["Gym", "Casual", "Formal", "Sports", "Home", "Travel", "Other"];

export const SEASONS = ["Summer", "Winter", "Monsoon", "All season"];

export const LAUNDRY_STATUSES = ["Clean", "Dirty", "Washing", "Drying"];

export const OCCASIONS = ["Gym", "Casual", "Office", "Party", "Travel", "Home", "Sports", "Other"];

export const PREDEFINED_COLORS = [
  { name: "Black", hex: "#111827" },
  { name: "White", hex: "#F8FAFC" },
  { name: "Grey", hex: "#64748B" },
  { name: "Red", hex: "#EF4444" },
  { name: "Blue", hex: "#3B82F6" },
  { name: "Navy", hex: "#1E3A8A" },
  { name: "Green", hex: "#10B981" },
  { name: "Yellow", hex: "#FACC15" },
  { name: "Orange", hex: "#F97316" },
  { name: "Pink", hex: "#EC4899" },
  { name: "Purple", hex: "#8B5CF6" },
  { name: "Brown", hex: "#78350F" },
  { name: "Beige", hex: "#D6C6A5" },
  { name: "Multicolor", hex: "#94A3B8" },
  { name: "Other", hex: "#CBD5E1" },
];

export const LAUNDRY_STATUS_STYLES = {
  Clean: {
    pill: "bg-emerald-50 text-emerald-700 border-emerald-200",
    dot: "bg-emerald-500",
    nextStatus: "Dirty",
    nextActionLabel: "Mark Dirty",
  },
  Dirty: {
    pill: "bg-amber-50 text-amber-800 border-amber-200",
    dot: "bg-amber-500",
    nextStatus: "Washing",
    nextActionLabel: "Start Washing",
  },
  Washing: {
    pill: "bg-sky-50 text-sky-700 border-sky-200",
    dot: "bg-sky-500",
    nextStatus: "Drying",
    nextActionLabel: "Mark Drying",
  },
  Drying: {
    pill: "bg-indigo-50 text-indigo-700 border-indigo-200",
    dot: "bg-indigo-500",
    nextStatus: "Clean",
    nextActionLabel: "Mark Clean",
  },
};

export const formatShortDate = (val) => {
  if (!val) return "Never";
  const str = typeof val === "string" && /^\d{4}-\d{2}-\d{2}$/.test(val) ? `${val}T12:00:00Z` : val;
  const d = new Date(str);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: d.getUTCFullYear() !== new Date().getUTCFullYear() ? "numeric" : undefined,
  });
};

export const formatCurrency = (val) => {
  if (val === null || val === undefined || !Number.isFinite(Number(val))) return "—";
  return `₹${Number(val).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
};
