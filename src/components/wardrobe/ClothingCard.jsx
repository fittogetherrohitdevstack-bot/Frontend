import React from "react";
import { ClothingThumb } from "./ClothingThumb";
import { LaundryStatusBadge } from "./LaundryStatusBadge";
import { Check } from "lucide-react";

export const ClothingCard = ({
  item,
  onClick,
  selected = false,
  selectable = false,
  footer = null,
}) => {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onClick?.(item)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick?.(item);
        }
      }}
      className={`group text-left bg-white rounded-3xl border p-2 transition-all cursor-pointer flex flex-col min-w-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-lime-500 ${
        selected
          ? "border-slate-900 ring-2 ring-lime-400 shadow-md"
          : "border-slate-200/90 hover:border-slate-300 shadow-xs hover:shadow-sm"
      }`}
    >
      <ClothingThumb
        src={item.image?.url}
        alt={item.name}
        colorHex={item.colorHex}
        aspectClass="aspect-[4/5]"
        roundedClass="rounded-2xl"
      >
        <div className="absolute top-2 right-2">
          <LaundryStatusBadge status={item.laundryStatus} compact />
        </div>

        {selectable && (
          <div
            className={`absolute top-2 left-2 w-6 h-6 rounded-full border flex items-center justify-center shadow-xs transition-colors ${
              selected
                ? "bg-slate-900 border-slate-900 text-lime-400"
                : "bg-white/90 border-slate-300 text-transparent"
            }`}
          >
            <Check className="w-3.5 h-3.5 stroke-[3]" />
          </div>
        )}
      </ClothingThumb>

      <div className="px-1 pt-2.5 pb-1 flex-1 flex flex-col gap-0.5 min-w-0">
        <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 truncate leading-snug">
          {item.name}
        </h3>
        <div className="flex items-center justify-between gap-1 text-[11px] font-medium text-slate-500 min-w-0">
          <span className="truncate">
            {item.category} · {item.color}
          </span>
          <span className="shrink-0 font-bold text-slate-700 tabular-nums">
            {item.totalWears || 0}w
          </span>
        </div>
        {footer && <div className="pt-2 mt-auto">{footer}</div>}
      </div>
    </div>
  );
};

export default ClothingCard;
