import { useState, useEffect, useRef, useCallback } from "react";

/**
 * useSpeechRecognition
 * Resilient Web Speech API abstraction optimized for mobile phones (Android Chrome & iOS Safari):
 * - Releases getUserMedia immediately to prevent hardware audio track contention
 * - Stale-closure prevention with ref-backed callbacks
 * - Live interim transcript tracking with silence auto-commit (1.2s debounce)
 * - Hardware-safe organic audioLevel animation while listening
 */
export function useSpeechRecognition({
  language = "en-IN",
  continuous = false,
  onFinalResult = null,
} = {}) {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [interimTranscript, setInterimTranscript] = useState("");
  const [error, setError] = useState(null);
  const [audioLevel, setAudioLevel] = useState(0); // 0 to 100 visual volume

  const recognitionRef = useRef(null);
  const animFrameRef = useRef(null);
  const isStartingRef = useRef(false);
  const latestTranscriptRef = useRef("");
  const hasSubmittedRef = useRef(false);
  const silenceTimerRef = useRef(null);
  const onFinalResultRef = useRef(onFinalResult);

  // Keep callback ref updated to prevent stale closures
  useEffect(() => {
    onFinalResultRef.current = onFinalResult;
  }, [onFinalResult]);

  // Check browser speech recognition support
  const isSupported =
    typeof window !== "undefined" &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

  // Organic visualizer animation that pulses while listening without hardware mic lock
  const startVisualPulse = useCallback(() => {
    let phase = 0;
    const pulse = () => {
      phase += 0.08;
      // If user is currently producing interim speech, pulse more vigorously
      const baseLevel = latestTranscriptRef.current ? 75 : 28;
      const variation = Math.round(Math.sin(phase) * 18);
      setAudioLevel(Math.max(10, Math.min(100, baseLevel + variation)));
      animFrameRef.current = requestAnimationFrame(pulse);
    };
    animFrameRef.current = requestAnimationFrame(pulse);
  }, []);

  const stopVisualPulse = useCallback(() => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    setAudioLevel(0);
  }, []);

  const stopListening = useCallback(() => {
    isStartingRef.current = false;
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (_) {}
    }
    stopVisualPulse();
    setIsListening(false);
  }, [stopVisualPulse]);

  const commitTranscript = useCallback(
    (text) => {
      if (!text || !text.trim() || hasSubmittedRef.current) return;
      hasSubmittedRef.current = true;
      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = null;
      }
      const clean = text.trim();
      setTranscript(clean);
      setInterimTranscript("");
      latestTranscriptRef.current = "";
      stopListening();
      onFinalResultRef.current?.(clean);
    },
    [stopListening]
  );

  const startListening = useCallback(async () => {
    if (!isSupported) {
      setError("unsupported");
      return;
    }

    if (isListening || isStartingRef.current) {
      return;
    }

    // Reset previous instance if lingering
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onstart = null;
        recognitionRef.current.onresult = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onend = null;
        recognitionRef.current.abort();
      } catch (_) {}
      recognitionRef.current = null;
    }

    setError(null);
    setInterimTranscript("");
    latestTranscriptRef.current = "";
    hasSubmittedRef.current = false;
    isStartingRef.current = true;

    // 1. Microphone permission trigger via getUserMedia
    // CRITICAL FOR MOBILE: Immediately release the hardware tracks so SpeechRecognition has 100% exclusive mic access!
    if (typeof navigator !== "undefined" && navigator.mediaDevices?.getUserMedia) {
      try {
        const testStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        testStream.getTracks().forEach((track) => track.stop());
      } catch (permErr) {
        isStartingRef.current = false;
        if (permErr.name === "NotAllowedError" || permErr.name === "PermissionDeniedError") {
          setError("Microphone permission blocked. Tap the address bar lock/tune icon to allow microphone.");
        } else {
          setError("Microphone error: " + (permErr.message || "Device unavailable"));
        }
        return;
      }
    }

    // 2. Initialize native SpeechRecognition
    try {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      const recognition = new SpeechRecognition();

      recognition.continuous = continuous;
      recognition.interimResults = true;
      recognition.lang = language || "en-IN";
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        isStartingRef.current = false;
        setIsListening(true);
        startVisualPulse();
      };

      recognition.onresult = (event) => {
        let interim = "";
        let final = "";

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const item = event.results[i];
          if (item.isFinal) {
            final += item[0].transcript;
          } else {
            interim += item[0].transcript;
          }
        }

        const candidate = (final || interim).trim();
        if (candidate) {
          latestTranscriptRef.current = candidate;
        }

        if (interim) {
          setInterimTranscript(interim);
        }

        // Reset silence timer on every new speech detection event
        if (silenceTimerRef.current) {
          clearTimeout(silenceTimerRef.current);
        }

        if (final && final.trim()) {
          commitTranscript(final.trim());
        } else if (candidate) {
          // If speaker pauses for 1200ms after interim speech, auto-commit
          silenceTimerRef.current = setTimeout(() => {
            if (latestTranscriptRef.current && !hasSubmittedRef.current) {
              commitTranscript(latestTranscriptRef.current);
            }
          }, 1200);
        }
      };

      recognition.onerror = (event) => {
        isStartingRef.current = false;
        const errType = event.error || "unknown";

        if (errType === "not-allowed" || errType === "permission-denied") {
          setError("Microphone permission blocked. Tap the address bar lock icon to allow microphone.");
        } else if (errType === "no-speech") {
          // If candidate text was captured before silence, commit it
          if (latestTranscriptRef.current && !hasSubmittedRef.current) {
            commitTranscript(latestTranscriptRef.current);
            return;
          }
          setError("No speech heard. Tap mic and speak clearly, or type below.");
        } else if (errType === "audio-capture") {
          setError("Microphone is currently unavailable or in use by another app.");
        } else if (errType === "network") {
          setError("Speech network connection issue. You can also type your command below.");
        } else if (errType === "language-not-supported") {
          // Fall back to device default language
          try {
            recognition.lang = navigator.language || "en-US";
            recognition.start();
            return;
          } catch (_) {
            setError("Language not supported by your browser. Please type below.");
          }
        } else {
          setError(errType);
        }
        stopListening();
      };

      recognition.onend = () => {
        isStartingRef.current = false;
        setIsListening(false);
        stopVisualPulse();

        // If recognition closed without isFinal being marked, but speech was captured, commit candidate
        if (!hasSubmittedRef.current && latestTranscriptRef.current) {
          commitTranscript(latestTranscriptRef.current);
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      isStartingRef.current = false;
      setError("Microphone access failed. Please tap mic again or type below.");
      stopVisualPulse();
      setIsListening(false);
    }
  }, [
    isSupported,
    isListening,
    continuous,
    language,
    commitTranscript,
    startVisualPulse,
    stopListening,
    stopVisualPulse,
  ]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
      }
      stopListening();
    };
  }, [stopListening]);

  return {
    isSupported,
    isListening,
    transcript,
    interimTranscript,
    audioLevel,
    error,
    startListening,
    stopListening,
    resetTranscript: () => {
      setTranscript("");
      setInterimTranscript("");
      setError(null);
    },
  };
}
