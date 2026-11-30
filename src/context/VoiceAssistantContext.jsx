import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from "react";
import { useSpeechRecognition } from "../voice/useSpeechRecognition";
import { useSpeechSynthesis } from "../voice/useSpeechSynthesis";
import {
  normalizeHinglishTranscript,
  isAffirmativeConfirmation,
  isNegativeCancellation,
} from "../voice/HinglishNormalizer";
import { voiceApi } from "../api/endpoints";
import { haptics } from "../motion/Haptics";
import { toast } from "sonner";

const VoiceAssistantContext = createContext(null);

export const VoiceAssistantProvider = ({ children }) => {
  const [isOverlayOpen, setIsOverlayOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);
  const [selectedLanguage, setSelectedLanguage] = useState(() => {
    return (typeof window !== "undefined" && localStorage.getItem("ft_voice_lang")) || "en-IN";
  });
  const [messages, setMessages] = useState([
    {
      id: "init",
      role: "assistant",
      text: "Namaste! Main aapka FitTogether Voice Coach hoon. 'Rest timer laga', '40 kg ke 10 reps', ya koi bhi fitness sawal pucho!",
      spokenText: "Namaste! Main aapka FitTogether voice coach hoon.",
      timestamp: new Date(),
    },
  ]);

  // Registered workout direct control handlers from LiveWorkoutTracker
  const workoutHandlerRef = useRef(null);

  const registerWorkoutHandler = useCallback((handlers) => {
    workoutHandlerRef.current = handlers;
  }, []);

  const unregisterWorkoutHandler = useCallback(() => {
    workoutHandlerRef.current = null;
  }, []);

  const speech = useSpeechSynthesis({
    preferredLanguage: "en-IN",
    defaultRate: 1.05,
  });

  const clearHistory = useCallback(async () => {
    try {
      await voiceApi.clearHistory();
    } catch (_) {}
    setMessages([
      {
        id: "init",
        role: "assistant",
        text: "Namaste! Main aapka FitTogether Voice Coach hoon. 'Rest timer laga', '40 kg ke 10 reps', ya koi bhi fitness sawal pucho!",
        spokenText: "Namaste! Main aapka FitTogether voice coach hoon.",
        timestamp: new Date(),
      },
    ]);
    setPendingAction(null);
  }, []);

  // Direct Rest Timer state (works globally across whole app & syncs with active workout)
  const [activeTimer, setActiveTimer] = useState(null); // { seconds: number, total: number, isRunning: boolean }

  const startRestTimer = useCallback((seconds = 60) => {
    const s = Number(seconds) || 60;
    if (workoutHandlerRef.current?.onStartRestTimer) {
      workoutHandlerRef.current.onStartRestTimer(s);
    }
    setActiveTimer({ seconds: s, total: s, isRunning: true });
    toast.info(`Rest timer started: ${s}s ⏱️`);
  }, []);

  const stopRestTimer = useCallback(() => {
    if (workoutHandlerRef.current?.onStopRestTimer) {
      workoutHandlerRef.current.onStopRestTimer();
    }
    setActiveTimer(null);
    toast.info("Rest timer stopped");
  }, []);

  const addRestTimerSeconds = useCallback((secs = 30) => {
    setActiveTimer((prev) => {
      if (!prev) return { seconds: secs, total: secs, isRunning: true };
      const nextSecs = prev.seconds + secs;
      return { ...prev, seconds: nextSecs, total: Math.max(prev.total, nextSecs) };
    });
    toast.info(`+${secs}s added to rest timer`);
  }, []);

  // Global Rest Timer countdown interval
  useEffect(() => {
    if (!activeTimer || !activeTimer.isRunning || activeTimer.seconds <= 0) return;

    const interval = setInterval(() => {
      setActiveTimer((prev) => {
        if (!prev || !prev.isRunning) return null;
        if (prev.seconds <= 1) {
          haptics.goal();
          toast.info("Rest timer complete! Ready for next set 💪");
          speech.speak("Rest complete! Agla set shuru karein.");
          return null;
        }
        return { ...prev, seconds: prev.seconds - 1 };
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [activeTimer, speech]);

  // Execute or confirm action
  const confirmAction = useCallback(async (action) => {
    if (!action) return;
    setIsProcessing(true);
    haptics.selection();

    try {
      // 1. If direct workout handler is active, dispatch locally first for instant feedback
      if (workoutHandlerRef.current) {
        if (action.intent === "LOG_EXERCISE_SET") {
          workoutHandlerRef.current.onLogSet?.(action.entities);
        } else if (action.intent === "START_REST_TIMER") {
          startRestTimer(action.entities.seconds || 60);
        } else if (action.intent === "STOP_REST_TIMER") {
          stopRestTimer();
        } else if (action.intent === "COMPLETE_SET") {
          workoutHandlerRef.current.onCompleteSet?.();
        } else if (action.intent === "PAUSE_WORKOUT") {
          workoutHandlerRef.current.onPauseWorkout?.();
        } else if (action.intent === "RESUME_WORKOUT") {
          workoutHandlerRef.current.onResumeWorkout?.();
        }
      } else {
        if (action.intent === "START_REST_TIMER") {
          startRestTimer(action.entities.seconds || 60);
        } else if (action.intent === "STOP_REST_TIMER") {
          stopRestTimer();
        }
      }

      // 2. Commit action to backend
      const res = await voiceApi.confirmAction({ action });
      const messageText = res.data?.data?.message || "Action executed successfully! ✅";

      if (action.intent === "LOG_WATER") {
        if (typeof window !== "undefined") {
          window.dispatchEvent(
            new CustomEvent("fit:water-updated", {
              detail: { amountMl: action.entities?.amountMl },
            })
          );
        }
      }

      haptics.goal();
      toast.success(messageText);

      setMessages((prev) => [
        ...prev,
        {
          id: `act_${Date.now()}`,
          role: "assistant",
          text: messageText,
          spokenText: messageText.replace(/[!🎯🏆🥗🌙✅]/g, ""),
          timestamp: new Date(),
          isSuccess: true,
        },
      ]);

      speech.speak(messageText);
      setPendingAction(null);
    } catch (err) {
      haptics.warning();
      const errMsg = err.response?.data?.message || "Action execution failed";
      toast.error(errMsg);
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: "assistant",
          text: `Error: ${errMsg}`,
          timestamp: new Date(),
          isError: true,
        },
      ]);
    } finally {
      setIsProcessing(false);
    }
  }, [speech]);

  const cancelPendingAction = useCallback(() => {
    haptics.tick();
    setPendingAction(null);
    const cancelMsg = "Action cancelled. Kuch aur command dena chahein toh bolein.";
    setMessages((prev) => [
      ...prev,
      {
        id: `can_${Date.now()}`,
        role: "assistant",
        text: cancelMsg,
        spokenText: "Action cancelled.",
        timestamp: new Date(),
      },
    ]);
    speech.speak("Action cancelled.");
  }, [speech]);

  // Handle incoming user message (voice or manual typed)
  const processMessage = useCallback(
    async (rawText) => {
      if (!rawText || !rawText.trim() || isProcessing) return;

      const userText = rawText.trim();
      haptics.selection();

      // Check if user is confirming or cancelling an existing pending action
      if (pendingAction) {
        if (isAffirmativeConfirmation(userText)) {
          confirmAction(pendingAction);
          return;
        } else if (isNegativeCancellation(userText)) {
          cancelPendingAction();
          return;
        }
      }

      // Append user message to conversation list
      const userMsgId = `usr_${Date.now()}`;
      setMessages((prev) => [
        ...prev,
        {
          id: userMsgId,
          role: "user",
          text: userText,
          timestamp: new Date(),
        },
      ]);

      setIsProcessing(true);
      speech.stop(); // Stop any active assistant speech when new prompt is entered

      try {
        const normalized = normalizeHinglishTranscript(userText);

        // Send to backend
        const res = await voiceApi.sendMessage({
          message: normalized,
          language: "hinglish",
          workoutState: workoutHandlerRef.current?.getLiveWorkoutState?.() || null,
        });

        const data = res.data?.data;
        if (!data) throw new Error("No response from voice service");

        const { intent, entities, reply, spokenReply, requiresConfirmation, proposedAction } = data;

        // Fast client dispatch for timer and instant workout commands
        if (intent === "START_REST_TIMER" && entities.seconds) {
          startRestTimer(entities.seconds);
        } else if (intent === "STOP_REST_TIMER") {
          stopRestTimer();
        }

        if (workoutHandlerRef.current) {
          if (intent === "COMPLETE_SET") {
            workoutHandlerRef.current.onCompleteSet?.();
          } else if (intent === "PAUSE_WORKOUT") {
            workoutHandlerRef.current.onPauseWorkout?.();
          } else if (intent === "RESUME_WORKOUT") {
            workoutHandlerRef.current.onResumeWorkout?.();
          } else if (intent === "NEXT_EXERCISE") {
            workoutHandlerRef.current.onNextExercise?.();
          } else if (intent === "PREVIOUS_EXERCISE") {
            workoutHandlerRef.current.onPreviousExercise?.();
          }
        }

        // Add assistant reply to message feed
        setMessages((prev) => [
          ...prev,
          {
            id: `asst_${Date.now()}`,
            role: "assistant",
            text: reply,
            spokenText: spokenReply || reply,
            timestamp: new Date(),
            action: proposedAction,
          },
        ]);

        if (requiresConfirmation && proposedAction) {
          setPendingAction(proposedAction);
        } else {
          setPendingAction(null);
        }

        if (intent === "LOG_WATER") {
          haptics.goal();
          if (typeof window !== "undefined") {
            window.dispatchEvent(
              new CustomEvent("fit:water-updated", {
                detail: { amountMl: entities?.amountMl },
              })
            );
          }
        }

        // Speak response out loud if audio not muted
        if (spokenReply) {
          speech.speak(spokenReply);
        }
      } catch (err) {
        haptics.warning();
        const fallbackErr =
          err.response?.data?.message || "Could not process voice command. Please try again.";
        setMessages((prev) => [
          ...prev,
          {
            id: `err_${Date.now()}`,
            role: "assistant",
            text: fallbackErr,
            spokenText: "Kuch gadbad ho gayi. Kripya dobara bolein.",
            timestamp: new Date(),
            isError: true,
          },
        ]);
        speech.speak("Kuch gadbad ho gayi. Kripya dobara bolein.");
      } finally {
        setIsProcessing(false);
      }
    },
    [isProcessing, pendingAction, confirmAction, cancelPendingAction, speech]
  );

  // Initialize Speech Recognition Hook
  const recognition = useSpeechRecognition({
    language: selectedLanguage,
    continuous: false,
    onFinalResult: (finalText) => {
      processMessage(finalText);
    },
  });

  const updateLanguage = useCallback((lang) => {
    setSelectedLanguage(lang);
    if (typeof window !== "undefined") {
      localStorage.setItem("ft_voice_lang", lang);
    }
    toast.info(`Voice recognition language: ${lang === "hi-IN" ? "Hindi 🇮🇳" : lang === "en-US" ? "English 🌐" : "Hinglish 🇮🇳"}`);
  }, []);

  const toggleListening = useCallback(() => {
    haptics.tick();
    if (recognition.isListening) {
      recognition.stopListening();
    } else {
      speech.stop();
      setIsOverlayOpen(true);
      recognition.startListening();
    }
  }, [recognition, speech]);

  return (
    <VoiceAssistantContext.Provider
      value={{
        isOverlayOpen,
        setIsOverlayOpen,
        openOverlay: () => {
          haptics.tick();
          setIsOverlayOpen(true);
        },
        closeOverlay: () => {
          haptics.tick();
          recognition.stopListening();
          speech.stop();
          setIsOverlayOpen(false);
        },
        // Speech Recognition
        isListening: recognition.isListening,
        transcript: recognition.transcript,
        interimTranscript: recognition.interimTranscript,
        audioLevel: recognition.audioLevel,
        recognitionError: recognition.error,
        isSupported: recognition.isSupported,
        selectedLanguage,
        updateLanguage,
        startListening: () => {
          speech.stop();
          recognition.startListening();
        },
        stopListening: recognition.stopListening,
        toggleListening,
        // Speech Synthesis
        isSpeaking: speech.isSpeaking,
        isMuted: speech.isMuted,
        toggleMute: speech.toggleMute,
        stopSpeaking: speech.stop,
        // Conversation & Actions
        messages,
        isProcessing,
        pendingAction,
        sendMessage: processMessage,
        confirmAction,
        cancelPendingAction,
        clearHistory,
        // Rest Timer State
        activeTimer,
        startRestTimer,
        stopRestTimer,
        addRestTimerSeconds,
        // Active Workout Integration
        registerWorkoutHandler,
        unregisterWorkoutHandler,
      }}
    >
      {children}
    </VoiceAssistantContext.Provider>
  );
};

export const useVoiceAssistant = () => {
  const context = useContext(VoiceAssistantContext);
  if (!context) {
    throw new Error("useVoiceAssistant must be used within a VoiceAssistantProvider");
  }
  return context;
};
