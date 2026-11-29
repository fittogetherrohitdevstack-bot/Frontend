import { useState, useEffect, useRef, useCallback } from "react";

/**
 * useSpeechSynthesis
 * Browser speech synthesis abstraction with Indian English/Hindi voice optimization and scrubbing
 */
export function useSpeechSynthesis({
  preferredLanguage = "en-IN",
  defaultRate = 1.05,
} = {}) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [availableVoices, setAvailableVoices] = useState([]);
  const [selectedVoice, setSelectedVoice] = useState(null);

  const utteranceRef = useRef(null);

  const isSupported =
    typeof window !== "undefined" && Boolean(window.speechSynthesis);

  // Load and match Indian English / Hindi voices
  const populateVoices = useCallback(() => {
    if (!isSupported) return;
    const voices = window.speechSynthesis.getVoices() || [];
    setAvailableVoices(voices);

    // Prioritize en-IN or hi-IN voices
    const indianVoice = voices.find(
      (v) =>
        v.lang === "en-IN" ||
        v.lang.startsWith("en-IN") ||
        v.name.includes("India") ||
        v.name.includes("Ravi") ||
        v.name.includes("Neerja")
    );

    const hindiVoice = voices.find((v) => v.lang === "hi-IN" || v.lang.startsWith("hi"));

    const fallbackVoice = voices.find((v) => v.lang.startsWith("en")) || voices[0];

    setSelectedVoice(indianVoice || hindiVoice || fallbackVoice || null);
  }, [isSupported]);

  useEffect(() => {
    if (!isSupported) return;
    populateVoices();
    window.speechSynthesis.onvoiceschanged = populateVoices;
    return () => {
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, [isSupported, populateVoices]);

  const stop = useCallback(() => {
    if (!isSupported) return;
    try {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    } catch (_) {}
  }, [isSupported]);

  const speak = useCallback(
    (text) => {
      if (!isSupported || isMuted || !text || typeof text !== "string") return;

      // Stop any active speech first
      stop();

      // Clean text for speech: strip emojis, URLs, asterisks, markdown
      const cleaned = text
        .replace(/https?:\/\/\S+/gi, "")
        .replace(/[*_#`~>]/g, "")
        .replace(/([\u2700-\u27BF]|[\uE000-\uF8FF]|\uD83C[\uDC00-\uDFFF]|\uD83D[\uDC00-\uDFFF]|[\u2011-\u26FF]|\uD83E[\uDD10-\uDDFF])/g, "")
        .trim();

      if (!cleaned) return;

      try {
        const utterance = new SpeechSynthesisUtterance(cleaned);
        if (selectedVoice) {
          utterance.voice = selectedVoice;
        }
        utterance.rate = defaultRate;
        utterance.pitch = 1.0;

        utterance.onstart = () => setIsSpeaking(true);
        utterance.onend = () => setIsSpeaking(false);
        utterance.onerror = () => setIsSpeaking(false);

        utteranceRef.current = utterance;
        window.speechSynthesis.speak(utterance);
      } catch (_) {
        setIsSpeaking(false);
      }
    },
    [isSupported, isMuted, selectedVoice, defaultRate, stop]
  );

  return {
    isSupported,
    isSpeaking,
    isMuted,
    setIsMuted,
    toggleMute: () => setIsMuted((prev) => !prev),
    speak,
    stop,
    availableVoices,
  };
}
