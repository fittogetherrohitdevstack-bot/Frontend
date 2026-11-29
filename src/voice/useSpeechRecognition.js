import { useState, useEffect, useRef, useCallback } from "react";

/**
 * useSpeechRecognition
 * Resilient Web Speech API abstraction with real audio volume waveform extraction
 */
export function useSpeechRecognition({
  language = "hi-IN",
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
  const startAudioAnalyser = useCallback(async () => {
    try {
      if (!navigator.mediaDevices?.getUserMedia) return;
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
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
        // Normalize roughly between 0 and 100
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
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (_) {}
    }
    cleanupAudioAnalyser();
    setIsListening(false);
  }, [cleanupAudioAnalyser]);

  const startListening = useCallback(() => {
    if (!isSupported) {
      setError("unsupported");
      return;
    }

    if (isListening || isStartingRef.current) {
      return;
    }

    setError(null);
    setInterimTranscript("");
    isStartingRef.current = true;

    try {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      const recognition = new SpeechRecognition();

      recognition.continuous = continuous;
      recognition.interimResults = true;
      recognition.lang = language || "hi-IN";
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        isStartingRef.current = false;
        setIsListening(true);
        startAudioAnalyser();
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

        if (interim) {
          setInterimTranscript(interim);
        }

        if (final) {
          const cleanFinal = final.trim();
          setTranscript(cleanFinal);
          setInterimTranscript("");
          onFinalResult?.(cleanFinal);
        }
      };

      recognition.onerror = (event) => {
        isStartingRef.current = false;
        const errType = event.error || "unknown";
        if (errType === "not-allowed" || errType === "permission-denied") {
          setError("not-allowed");
        } else if (errType === "no-speech") {
          setError("no-speech");
        } else if (errType === "network") {
          setError("network");
        } else {
          setError(errType);
        }
        stopListening();
      };

      recognition.onend = () => {
        isStartingRef.current = false;
        setIsListening(false);
        cleanupAudioAnalyser();
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      isStartingRef.current = false;
      setError("start-failed");
      cleanupAudioAnalyser();
      setIsListening(false);
    }
  }, [isSupported, isListening, continuous, language, onFinalResult, startAudioAnalyser, stopListening, cleanupAudioAnalyser]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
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
