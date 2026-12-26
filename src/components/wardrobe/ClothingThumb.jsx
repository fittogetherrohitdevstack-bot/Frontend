import React, { useState } from "react";
import { Shirt } from "lucide-react";

export const ClothingThumb = ({
  src,
  alt = "Clothing item",
  colorHex = "#94A3B8",
  className = "",
  aspectClass = "aspect-[4/5]",
  roundedClass = "rounded-2xl",
  showColorDot = true,
  children,
}) => {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(src) && !failed;

  return (
    <div
      className={`relative overflow-hidden bg-slate-100 border border-slate-200/80 ${aspectClass} ${roundedClass} ${className}`}
    >
      {showImage ? (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      ) : (
        <div
          className="w-full h-full flex flex-col items-center justify-center gap-1.5 select-none"
          style={{
            background: `linear-gradient(145deg, ${colorHex}18 0%, #F1F5F9 100%)`,
          }}
        >
          <Shirt
            className="w-8 h-8 stroke-[1.7]"
            style={{ color: colorHex === "#F8FAFC" ? "#64748B" : colorHex }}
          />
        </div>
      )}

      {showColorDot && (
        <span
          title={alt}
          aria-hidden="true"
          className="absolute bottom-2 left-2 w-3.5 h-3.5 rounded-full border border-white shadow-sm ring-1 ring-slate-900/10"
          style={{ backgroundColor: colorHex || "#94A3B8" }}
        />
      )}

      {children}
    </div>
  );
};

export default ClothingThumb;
