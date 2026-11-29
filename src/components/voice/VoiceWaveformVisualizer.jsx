import React from "react";
import { motion } from "motion/react";
import { Mic, Volume2, Sparkles, AlertCircle } from "lucide-react";

/**
 * VoiceWaveformVisualizer
 * Renders an energetic listening orb that dynamically reacts to real microphone decibel levels (audioLevel)
 */
export const VoiceWaveformVisualizer = ({
  isListening = false,
  isProcessing = false,
  isSpeaking = false,
  audioLevel = 0, // 0 to 100
  error = null,
  onClick = null,
}) => {
  // Normalize scale factor based on real audio level
  const scaleFactor = isListening ? 1 + (audioLevel / 100) * 0.45 : 1;
  const pulseRings = [0.8, 1.2, 1.6];

  let stateColor = "from-lime-400 via-emerald-500 to-teal-500";
  let glowColor = "rgba(132, 204, 22, 0.35)";

  if (error) {
    stateColor = "from-rose-500 via-red-600 to-rose-700";
    glowColor = "rgba(244, 63, 94, 0.4)";
  } else if (isProcessing) {
    stateColor = "from-indigo-500 via-purple-600 to-violet-700";
    glowColor = "rgba(124, 58, 237, 0.4)";
  } else if (isSpeaking) {
    stateColor = "from-cyan-400 via-sky-500 to-indigo-600";
    glowColor = "rgba(6, 182, 212, 0.4)";
  }

  return (
    <div className="relative flex items-center justify-center w-36 h-36 my-2">
      {/* 1. Animated Concentric Sound Wave Rings */}
      {isListening && (
        <>
          {pulseRings.map((factor, idx) => (
            <motion.div
              key={idx}
              initial={{ scale: 0.9, opacity: 0.7 }}
              animate={{
                scale: factor * scaleFactor,
                opacity: [0.6, 0.15, 0],
              }}
              transition={{
                duration: 1.4,
                repeat: Infinity,
                delay: idx * 0.35,
                ease: "easeOut",
              }}
              style={{ borderColor: glowColor }}
              className="absolute inset-0 rounded-full border-2 pointer-events-none"
            />
          ))}
        </>
      )}

      {/* 2. Processing Spinner Orbit */}
      {isProcessing && (
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
          className="absolute inset-0 rounded-full border-2 border-dashed border-purple-400/80 pointer-events-none"
        />
      )}

      {/* 3. Central Interactive Voice Sphere */}
      <motion.button
        type="button"
        whileTap={{ scale: 0.92 }}
        animate={{ scale: scaleFactor }}
        transition={{ type: "spring", stiffness: 350, damping: 25 }}
        onClick={onClick}
        title={isListening ? "Listening... Tap to stop" : "Tap to speak"}
        style={{ boxShadow: `0 10px 40px ${glowColor}` }}
        className={`w-24 h-24 rounded-full bg-gradient-to-tr ${stateColor} text-white flex items-center justify-center relative cursor-pointer shadow-xl transition-colors z-10`}
      >
        {error ? (
          <AlertCircle className="w-9 h-9 stroke-[2.2] animate-bounce" />
        ) : isProcessing ? (
          <Sparkles className="w-9 h-9 stroke-[2.2] animate-pulse" />
        ) : isSpeaking ? (
          <Volume2 className="w-9 h-9 stroke-[2.2] animate-pulse" />
        ) : (
          <Mic className={`w-9 h-9 stroke-[2.2] ${isListening ? "animate-pulse" : ""}`} />
        )}
      </motion.button>
    </div>
  );
};
