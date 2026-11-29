import React from "react";
import { motion } from "motion/react";
import { Mic, Sparkles } from "lucide-react";
import { useVoiceAssistant } from "../../context/VoiceAssistantContext";
import { haptics } from "../../motion/Haptics";

export const VoiceAssistantFloatingTrigger = ({ hasActiveWorkout = false }) => {
  const { isOverlayOpen, openOverlay, isListening, toggleListening } = useVoiceAssistant();

  // If overlay is already open, hide the floating trigger to prevent duplicate buttons
  if (isOverlayOpen) return null;

  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.9 }}
      whileHover={{ scale: 1.05 }}
      onClick={() => {
        haptics.tick();
        openOverlay();
      }}
      title="Open Voice Coach AI"
      className={`fixed ${
        hasActiveWorkout ? "bottom-34" : "bottom-20"
      } right-3.5 sm:bottom-6 sm:right-6 z-40 flex items-center gap-2 p-2.5 sm:px-4 sm:py-3 rounded-full bg-slate-900 text-white shadow-xl shadow-slate-900/25 border border-slate-700/80 cursor-pointer group active:scale-95 transition-all`}
    >
      <div className="relative">
        <div className="w-8 h-8 rounded-full bg-lime-400 text-slate-950 flex items-center justify-center font-bold shadow-xs">
          <Mic className="w-4 h-4 stroke-[2.5]" />
        </div>
        {isListening && (
          <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-rose-500 animate-ping" />
        )}
      </div>

      <div className="hidden sm:flex flex-col text-left">
        <span className="text-[11px] font-black text-white leading-tight flex items-center gap-1">
          Voice Coach
          <Sparkles className="w-3 h-3 text-lime-400" />
        </span>
        <span className="text-[9px] text-lime-300 font-bold leading-none">Hinglish AI</span>
      </div>
    </motion.button>
  );
};
