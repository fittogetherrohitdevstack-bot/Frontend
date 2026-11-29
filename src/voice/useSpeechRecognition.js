import { useState, useEffect, useRef, useCallback } from "react";

/**
 * useSpeechRecognition
 * Resilient Web Speech API abstraction with:
 * - Native microphone permission prompting via getUserMedia
 * - Stale-closure prevention with ref-backed callbacks
 * - Silence auto-commit timeout (1.2s debounce)
 * - Real decibel waveform audio level analysis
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
  const [audioLevel, setAudioLevel] = useState(0); // 0 to 100 real decibel volume

  const recognitionRef = useRef(null);
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const mediaStreamRef = useRef(null);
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

  // Cleanup Web Audio stream & analyser
  const cleanupAudioAnalyser = useCallback(() => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== "closed") {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    setAudioLevel(0);
  }, []);

  // Initialize Web Audio API to calculate real decibel audio level
  const startAudioAnalyserWithStream = useCallback((stream) => {
    try {
      if (!stream) return;
      mediaStreamRef.current = stream;

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;

      const ctx = new AudioCtx();
      audioContextRef.current = ctx;

      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.5;
      source.connect(analyser);
      analyserRef.current = analyser;

      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const updateLevel = () => {
        if (!analyserRef.current) return;
        analyserRef.current.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
          sum += dataArray[i];
        }
        const avg = sum / dataArray.length;
        const normalized = Math.min(100, Math.round((avg / 128) * 100));
        setAudioLevel(normalized);

        animFrameRef.current = requestAnimationFrame(updateLevel);
      };

      updateLevel();
    } catch (_) {
      // Audio level visualizer failure is non-fatal
    }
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
    cleanupAudioAnalyser();
    setIsListening(false);
  }, [cleanupAudioAnalyser]);

  const commitTranscript = useCallback((text) => {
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
  }, [stopListening]);

  const startListening = useCallback(async () => {
    if (!isSupported) {
      setError("unsupported");
      return;
    }

    if (isListening || isStartingRef.current) {
      return;
    }

    // Abort any old recognition instance before starting anew
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch (_) {}
      recognitionRef.current = null;
    }

    setError(null);
    setInterimTranscript("");
    latestTranscriptRef.current = "";
    hasSubmittedRef.current = false;
    isStartingRef.current = true;

    // 1. Explicit microphone permission check & stream acquisition
    let micStream = null;
    try {
      if (navigator.mediaDevices?.getUserMedia) {
        micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      }
    } catch (permErr) {
      isStartingRef.current = false;
      if (permErr.name === "NotAllowedError" || permErr.name === "PermissionDeniedError") {
        setError("Microphone permission denied. Allow mic access in your browser site settings.");
      } else {
        setError("Microphone access failed: " + (permErr.message || "Device unavailable"));
      }
      return;
    }

    // 2. Initialize SpeechRecognition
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
        if (micStream) {
          startAudioAnalyserWithStream(micStream);
        }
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

        // Reset silence timer on every speech event
        if (silenceTimerRef.current) {
          clearTimeout(silenceTimerRef.current);
        }

        if (final && final.trim()) {
          commitTranscript(final.trim());
        } else if (candidate) {
          // If speaker pauses for 1400ms after interim speech, auto-commit
          silenceTimerRef.current = setTimeout(() => {
            if (latestTranscriptRef.current && !hasSubmittedRef.current) {
              commitTranscript(latestTranscriptRef.current);
            }
          }, 1400);
        }
      };

      recognition.onerror = (event) => {
        isStartingRef.current = false;
        const errType = event.error || "unknown";

        if (errType === "not-allowed" || errType === "permission-denied") {
          setError("Microphone permission denied. Please allow mic in browser settings.");
        } else if (errType === "no-speech") {
          // Non-fatal if we already have captured text
          if (latestTranscriptRef.current && !hasSubmittedRef.current) {
            commitTranscript(latestTranscriptRef.current);
            return;
          }
          setError("No speech detected. Tap mic and speak again, or type below.");
        } else if (errType === "network") {
          setError("Speech network connection issue. You can also type your command below.");
        } else if (errType === "language-not-supported") {
          // Fall back to default browser language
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
        cleanupAudioAnalyser();

        // If recognition closed without isFinal being marked, but speech was captured, commit candidate
        if (!hasSubmittedRef.current && latestTranscriptRef.current) {
          commitTranscript(latestTranscriptRef.current);
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      isStartingRef.current = false;
      setError("Microphone access failed. Please ensure permissions are granted.");
      cleanupAudioAnalyser();
      setIsListening(false);
    }
  }, [
    isSupported,
    isListening,
    continuous,
    language,
    commitTranscript,
    startAudioAnalyserWithStream,
    stopListening,
    cleanupAudioAnalyser,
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
