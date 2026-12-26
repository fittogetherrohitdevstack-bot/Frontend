import React from "react";
import { LAUNDRY_STATUS_STYLES } from "./wardrobeConstants";

export const LaundryStatusBadge = ({ status = "Clean", compact = false, className = "" }) => {
  const style = LAUNDRY_STATUS_STYLES[status] || LAUNDRY_STATUS_STYLES.Clean;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border font-bold whitespace-nowrap ${
        compact ? "px-1.5 py-0.5 text-[10px] leading-none" : "px-2 py-0.5 text-[11px] leading-tight"
      } ${style.pill} ${className}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${style.dot}`} />
      <span>{status}</span>
    </span>
  );
};

export default LaundryStatusBadge;
