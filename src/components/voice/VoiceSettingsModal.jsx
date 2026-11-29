import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  X,
  Volume2,
  VolumeX,
  Sliders,
  ShieldCheck,
  Trash2,
  Check,
  Sparkles,
  Smartphone,
  Globe,
} from "lucide-react";
import { Button } from "../ui/Button";
import { voiceApi } from "../../api/endpoints";
import { haptics } from "../../motion/Haptics";
import { toast } from "sonner";

export const VoiceSettingsModal = ({ isOpen, onClose, onClearHistory }) => {
  const [settings, setSettings] = useState({
    autoSpeak: true,
    voiceLanguage: "en-IN",
    speechRate: 1.05,
    hapticsEnabled: true,
  });
  const [isSaving, setIsSaving] = useState(false);
  const [isClearing, setIsClearing] = useState(false);

  useEffect(() => {
    if (isOpen) {
      voiceApi
        .getSettings()
        .then((res) => {
          const s = res.data?.data?.settings;
          if (s) {
            setSettings({
              autoSpeak: s.autoSpeak ?? true,
              voiceLanguage: s.voiceName || "en-IN",
              speechRate: 1.05,
              hapticsEnabled: s.hapticsEnabled ?? true,
            });
          }
        })
        .catch(() => {});
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSave = async () => {
    setIsSaving(true);
    haptics.selection();
    try {
      await voiceApi.updateSettings({
        autoSpeak: settings.autoSpeak,
        voiceName: settings.voiceLanguage,
        hapticsEnabled: settings.hapticsEnabled,
      });
      toast.success("Voice settings saved! ✅");
      onClose();
    } catch (_) {
      toast.error("Failed to save settings");
    } finally {
      setIsSaving(false);
    }
  };

  const handleClearHistory = async () => {
    if (!window.confirm("Kya aap saari voice chat history delete karna chahte hain?")) return;
    setIsClearing(true);
    haptics.tick();
    try {
      await voiceApi.clearHistory();
      onClearHistory?.();
      toast.success("Voice history cleared cleanly 🧹");
      onClose();
    } catch (_) {
      toast.error("Could not clear voice history");
    } finally {
      setIsClearing(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Voice Assistant Settings"
      className="fixed inset-0 z-[120] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto select-none"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 16 }}
        className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200/90 overflow-hidden flex flex-col max-h-[85vh]"
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-lime-400 text-slate-950 flex items-center justify-center font-bold">
              <Sliders className="w-4 h-4 stroke-[2.5]" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900">Voice Coach Settings</h3>
              <p className="text-[11px] text-slate-500 font-medium">Preferences &amp; Privacy</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-200/80 hover:bg-slate-300 text-slate-600 flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1 text-xs">
          {/* 1. Spoken Audio Responses */}
          <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-cyan-100 text-cyan-700 flex items-center justify-center">
                {settings.autoSpeak ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </div>
              <div>
                <span className="font-bold text-slate-900 block">Spoken Audio Responses</span>
                <span className="text-[10px] text-slate-500">Read assistant replies out loud</span>
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.autoSpeak}
              onChange={(e) => setSettings({ ...settings, autoSpeak: e.target.checked })}
              className="w-5 h-5 accent-lime-500 cursor-pointer rounded"
            />
          </div>

          {/* 2. Voice Accent / Language */}
          <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-slate-600" />
              <span className="font-bold text-slate-900">Speech Language Accent</span>
            </div>
            <select
              value={settings.voiceLanguage}
              onChange={(e) => setSettings({ ...settings, voiceLanguage: e.target.value })}
              className="w-full p-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-lime-400"
            >
              <option value="en-IN">Indian English &amp; Hinglish (en-IN)</option>
              <option value="hi-IN">Hindi Native (hi-IN)</option>
              <option value="en-US">Standard English (en-US)</option>
              <option value="en-GB">British English (en-GB)</option>
            </select>
          </div>

          {/* 3. Haptic Feedback */}
          <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center">
                <Smartphone className="w-4 h-4" />
              </div>
              <div>
                <span className="font-bold text-slate-900 block">Haptic Vibrations</span>
                <span className="text-[10px] text-slate-500">Vibrate on mic start, stops, and saves</span>
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.hapticsEnabled}
              onChange={(e) => setSettings({ ...settings, hapticsEnabled: e.target.checked })}
              className="w-5 h-5 accent-lime-500 cursor-pointer rounded"
            />
          </div>

          {/* 4. Privacy & Security Assurance */}
          <div className="p-3 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 space-y-1.5">
            <div className="flex items-center gap-2 text-emerald-800 font-bold">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Zero-Storage Audio Privacy</span>
            </div>
            <p className="text-[11px] text-emerald-700 leading-relaxed">
              Your voice is transcribed locally in real-time. Raw audio recordings are never stored on servers or sold. Voice transcripts are completely private to you and never shared with your squad.
            </p>
          </div>

          {/* 5. Clear History */}
          <button
            type="button"
            disabled={isClearing}
            onClick={handleClearHistory}
            className="w-full p-2.5 rounded-2xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            Clear Voice Conversation History
          </button>
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={onClose}
            className="flex-1 text-xs font-bold min-h-[40px] cursor-pointer"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            isLoading={isSaving}
            onClick={handleSave}
            className="flex-1 text-xs font-black min-h-[40px] shadow-sm cursor-pointer"
          >
            <Check className="w-4 h-4 mr-1" />
            Save Preferences
          </Button>
        </div>
      </motion.div>
    </div>
  );
};
