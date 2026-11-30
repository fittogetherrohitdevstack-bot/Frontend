import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "motion/react";
import {
  X,
  Mic,
  MicOff,
  Send,
  Volume2,
  VolumeX,
  Sparkles,
  Dumbbell,
  Timer,
  AlertCircle,
  HelpCircle,
  CornerDownLeft,
  Check,
  UtensilsCrossed,
  Moon,
  Plus,
  Settings,
  WifiOff,
} from "lucide-react";
import { useVoiceAssistant } from "../../context/VoiceAssistantContext";
import { VoiceWaveformVisualizer } from "./VoiceWaveformVisualizer";
import { VoiceActionCard } from "./VoiceActionCard";
import { VoiceSettingsModal } from "./VoiceSettingsModal";
import { haptics } from "../../motion/Haptics";

const SUGGESTED_CHIPS = [
  "💧 1 liter pani add kar",
  "⏱️ Rest timer 90s laga",
  "🏋️ 40 kg ke 10 reps",
  "✅ Set complete",
  "🥗 Aaj ka protein kitna hua?",
  "📈 Last bench press stats bata",
  "⏭️ Next exercise",
];

export const VoiceAssistantOverlay = () => {
  const {
    isOverlayOpen,
    closeOverlay,
    isListening,
    transcript,
    interimTranscript,
    audioLevel,
    recognitionError,
    isSupported,
    startListening,
    stopListening,
    toggleListening,
    isSpeaking,
    isMuted,
    toggleMute,
    stopSpeaking,
    messages,
    isProcessing,
    pendingAction,
    sendMessage,
    confirmAction,
    cancelPendingAction,
    clearHistory,
    activeTimer,
    startRestTimer,
    stopRestTimer,
    addRestTimerSeconds,
    selectedLanguage,
    updateLanguage,
  } = useVoiceAssistant();

  const [inputText, setInputText] = useState("");
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== "undefined" ? navigator.onLine : true
  );
  const messagesEndRef = useRef(null);

  // Network online/offline monitor
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Screen Wake Lock API: Keep screen awake during hands-free workout voice control
  useEffect(() => {
    let wakeLock = null;
    if (isOverlayOpen && "wakeLock" in navigator) {
      navigator.wakeLock
        .request("screen")
        .then((lock) => {
          wakeLock = lock;
        })
        .catch(() => {});
    }
    return () => {
      if (wakeLock) {
        wakeLock.release().catch(() => {});
      }
    };
  }, [isOverlayOpen]);

  // Auto-scroll chat to latest message
  useEffect(() => {
    if (isOverlayOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOverlayOpen, interimTranscript, pendingAction]);

  const handleSendText = (e) => {
    e.preventDefault();
    if (!inputText.trim() || isProcessing) return;
    const txt = inputText.trim();
    setInputText("");
    sendMessage(txt);
  };

  if (!isOverlayOpen) return null;

  const content = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="FitTogether Hinglish Voice Coach"
      className="fixed inset-0 z-[110] bg-slate-950/65 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-hidden select-none"
    >
      <motion.div
        initial={{ y: "100%", opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: "100%", opacity: 0 }}
        transition={{ type: "spring", damping: 28, stiffness: 300 }}
        className="w-full max-w-lg bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200/90 flex flex-col h-[90vh] sm:h-[82vh] overflow-hidden"
      >
        {/* 1. Header Bar */}
        <div className="p-4 sm:p-5 border-b border-slate-100 bg-slate-50/80 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-lime-400 text-slate-950 flex items-center justify-center font-bold shadow-md shadow-lime-400/20">
              <Sparkles className="w-5 h-5 stroke-[2.4]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-black text-slate-900 tracking-tight">
                  Voice Coach AI
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    haptics.tick();
                    const nextLang =
                      selectedLanguage === "en-IN"
                        ? "hi-IN"
                        : selectedLanguage === "hi-IN"
                        ? "en-US"
                        : "en-IN";
                    updateLanguage?.(nextLang);
                  }}
                  title="Tap to switch speech language (Hinglish, Hindi, English)"
                  className="text-[10px] font-black uppercase tracking-wider text-lime-800 bg-lime-100 hover:bg-lime-200 active:scale-95 px-2 py-0.5 rounded-full border border-lime-300 cursor-pointer transition-all"
                >
                  {selectedLanguage === "hi-IN"
                    ? "Hindi 🇮🇳"
                    : selectedLanguage === "en-US"
                    ? "English 🌐"
                    : "Hinglish 🇮🇳"}
                </button>
              </div>
              <p className="text-[11px] text-slate-500 font-medium">
                Hands-Free Gym Controller &amp; Contextual Coach
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {/* Settings & Privacy Modal Trigger */}
            <button
              type="button"
              onClick={() => {
                haptics.tick();
                setIsSettingsOpen(true);
              }}
              title="Voice Assistant Settings & Privacy"
              className="w-9 h-9 rounded-full bg-slate-200/80 hover:bg-slate-300 text-slate-700 flex items-center justify-center cursor-pointer transition-colors"
            >
              <Settings className="w-4 h-4" />
            </button>

            {/* Audio Speech Mute/Unmute */}
            <button
              type="button"
              onClick={() => {
                haptics.tick();
                toggleMute();
              }}
              title={isMuted ? "Unmute Spoken Responses" : "Mute Spoken Responses"}
              className="w-9 h-9 rounded-full bg-slate-200/80 hover:bg-slate-300 text-slate-700 flex items-center justify-center cursor-pointer transition-colors"
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            {/* Close Overlay */}
            <button
              type="button"
              onClick={closeOverlay}
              className="w-9 h-9 rounded-full bg-slate-200/80 hover:bg-slate-300 text-slate-700 flex items-center justify-center cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Offline Mode Banner */}
        {!isOnline && (
          <div className="mx-4 mt-2 p-2.5 rounded-2xl bg-amber-50 border border-amber-200/90 text-[11px] font-bold text-amber-900 flex items-center gap-2 shrink-0">
            <WifiOff className="w-4 h-4 text-amber-600 shrink-0" />
            <span>Offline Mode: AI speech processing requires internet. Manual gym &amp; diet tracking remain fully active.</span>
          </div>
        )}

        {/* 2. Central Visualizer & Live Listening Waveform */}
        <div className="p-4 bg-gradient-to-b from-slate-50/50 to-white flex flex-col items-center shrink-0 border-b border-slate-100">
          <VoiceWaveformVisualizer
            isListening={isListening}
            isProcessing={isProcessing}
            isSpeaking={isSpeaking}
            audioLevel={audioLevel}
            error={recognitionError}
            onClick={toggleListening}
          />

          {/* Live Status / Transcript Pill */}
          <div className="min-h-[30px] flex items-center justify-center text-center px-4 max-w-sm mt-1">
            {recognitionError ? (
              <span className="text-xs text-rose-600 font-bold flex items-center gap-1 text-center">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {recognitionError === "unsupported"
                  ? "Voice input not supported in this browser. Please open in Chrome/Safari or type below."
                  : recognitionError === "not-allowed"
                  ? "Mic permission blocked. Tap the address bar lock icon to allow microphone."
                  : typeof recognitionError === "string"
                  ? recognitionError
                  : "Tap mic and speak again, or type below."}
              </span>
            ) : isListening ? (
              <span className="text-xs font-black text-lime-700 bg-lime-50 px-3 py-1 rounded-full border border-lime-200 animate-pulse">
                {interimTranscript || "Listening... Bolna shuru karein"}
              </span>
            ) : isProcessing ? (
              <span className="text-xs font-bold text-purple-700 bg-purple-50 px-3 py-1 rounded-full border border-purple-200 animate-pulse">
                Thinking &amp; verifying context...
              </span>
            ) : isSpeaking ? (
              <span className="text-xs font-bold text-cyan-700 bg-cyan-50 px-3 py-1 rounded-full border border-cyan-200 flex items-center gap-1.5">
                <Volume2 className="w-3.5 h-3.5 animate-pulse" />
                Speaking reply... (Tap mic to interrupt)
              </span>
            ) : (
              <span className="text-xs text-slate-400 font-medium">
                Tap microphone to speak or choose a quick prompt below
              </span>
            )}
          </div>
        </div>

        {/* Active Rest Timer Banner (Global across app) */}
        {activeTimer && activeTimer.seconds > 0 && (
          <div className="mx-4 my-2 p-2.5 bg-gradient-to-r from-cyan-50 to-blue-50 border border-cyan-200/90 rounded-2xl flex items-center justify-between shadow-xs shrink-0">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-cyan-500 text-white flex items-center justify-center font-bold shadow-xs animate-pulse">
                <Timer className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[10px] uppercase font-black tracking-wider text-cyan-800 block">
                  Rest Timer Running
                </span>
                <span className="text-sm font-black text-slate-900 tabular-nums">
                  {Math.floor(activeTimer.seconds / 60)}:{(activeTimer.seconds % 60).toString().padStart(2, "0")} remaining
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => addRestTimerSeconds(30)}
                className="px-2 py-1 text-[11px] font-bold bg-white hover:bg-cyan-100 text-cyan-800 rounded-lg border border-cyan-200 transition-colors cursor-pointer"
              >
                +30s
              </button>
              <button
                type="button"
                onClick={stopRestTimer}
                className="px-2 py-1 text-[11px] font-bold bg-rose-100 hover:bg-rose-200 text-rose-700 rounded-lg border border-rose-200 transition-colors cursor-pointer"
              >
                Stop
              </button>
            </div>
          </div>
        )}

        {/* 3. Scrollable Conversation Feed */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 overscroll-contain">
          {messages.map((m) => {
            const isUser = m.role === "user";
            return (
              <div
                key={m.id}
                className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl p-3 text-xs leading-relaxed ${
                    isUser
                      ? "bg-slate-900 text-white rounded-br-xs font-medium shadow-xs"
                      : m.isError
                      ? "bg-rose-50 text-rose-800 border border-rose-200 rounded-bl-xs"
                      : "bg-slate-100 text-slate-800 rounded-bl-xs border border-slate-200/80 font-medium"
                  }`}
                >
                  <p>{m.text}</p>
                </div>

                {!isUser && m.action && (
                  <div className="mt-1 flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-50 border border-slate-200 text-[10px] font-bold text-slate-700">
                    <Sparkles className="w-3 h-3 text-lime-600 shrink-0" />
                    <span>
                      {m.action.intent === "START_REST_TIMER" && `⏱️ Timer: ${m.action.entities?.seconds || 60}s Started`}
                      {m.action.intent === "LOG_EXERCISE_SET" && `🎯 Set: ${m.action.entities?.weight}kg × ${m.action.entities?.reps} reps`}
                      {m.action.intent === "START_WORKOUT" && `💥 Workout: ${m.action.entities?.workoutName}`}
                      {m.action.intent === "COMPLETE_SET" && `✅ Set Completed`}
                      {m.action.intent === "LOG_MEAL" && `🥗 Meal: ${m.action.entities?.foodDescription}`}
                      {m.action.intent === "LOG_SLEEP" && `🌙 Sleep: ${m.action.entities?.durationHours}h`}
                      {m.action.intent === "LOG_WATER" && `💧 Water: ${m.action.entities?.amountMl >= 1000 ? (m.action.entities?.amountMl / 1000) + "L" : m.action.entities?.amountMl + "ml"}`}
                    </span>
                  </div>
                )}

                <span className="text-[9px] text-slate-400 mt-1 px-1">
                  {new Date(m.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </span>
              </div>
            );
          })}

          {/* Pending Action Confirmation Card */}
          <AnimatePresence>
            {pendingAction && (
              <VoiceActionCard
                action={pendingAction}
                onConfirm={confirmAction}
                onCancel={cancelPendingAction}
                isProcessing={isProcessing}
              />
            )}
          </AnimatePresence>

          <div ref={messagesEndRef} />
        </div>

        {/* 4. Suggested Quick Prompt Chips (Horizontal Scroll) */}
        <div className="px-3 pt-2 pb-1 bg-slate-50 border-t border-slate-100 shrink-0 overflow-x-auto scrollbar-none">
          <div className="flex items-center gap-1.5 w-max">
            {SUGGESTED_CHIPS.map((chip, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  haptics.tick();
                  sendMessage(chip.replace(/^[^\w\s]+/g, "").trim());
                }}
                className="shrink-0 px-2.5 py-1 rounded-full bg-white hover:bg-lime-50 text-slate-700 hover:text-slate-900 border border-slate-200/90 hover:border-lime-300 text-[11px] font-bold transition-colors cursor-pointer"
              >
                {chip}
              </button>
            ))}
          </div>
        </div>

        {/* 5. Bottom Form Input & Fallback Controls */}
        <form
          onSubmit={handleSendText}
          className="p-3 sm:p-4 bg-white border-t border-slate-100 shrink-0 flex items-center gap-2 safe-bottom"
        >
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSendText(e);
              }
            }}
            placeholder="Type Hinglish voice command or query..."
            className="flex-1 min-h-[44px] px-3.5 rounded-2xl bg-slate-100 border border-slate-200/80 text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-lime-400 focus:bg-white"
          />

          <button
            type="button"
            onClick={toggleListening}
            title={isListening ? "Stop Listening" : "Start Voice Input"}
            className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 cursor-pointer transition-all ${
              isListening
                ? "bg-rose-500 text-white shadow-md animate-pulse"
                : "bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200"
            }`}
          >
            {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>

          <button
            type="submit"
            disabled={!inputText.trim() || isProcessing}
            title="Send Message"
            className="w-11 h-11 rounded-2xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-lime-400 flex items-center justify-center shrink-0 shadow-md cursor-pointer transition-all active:scale-95"
          >
            <Send className="w-4 h-4 stroke-[2.5]" />
          </button>
        </form>
      </motion.div>

      {/* Settings & Privacy Modal */}
      <VoiceSettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onClearHistory={clearHistory}
      />
    </div>
  );

  return typeof document !== "undefined" ? createPortal(content, document.body) : null;
};
