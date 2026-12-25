import React, { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { GlassCard } from "../ui/GlassCard";
import { Button } from "../ui/Button";
import { Sparkles, Send, ShieldAlert, Bot, User } from "lucide-react";
import { haptics } from "../../motion/Haptics";
import { toast } from "sonner";

const SKIN_PROMPTS = [
  "Why is this step included?",
  "What is the purpose of sunscreen?",
  "Explain my morning routine",
  "Can I simplify my routine?",
  "Help me understand my skincare ingredients",
];

const HAIR_PROMPTS = [
  "Why is pre-wash oiling helpful?",
  "How often should I wash my hair?",
  "Explain my wash day routine",
  "Can I simplify my hair routine?",
  "How do I reduce overnight friction and breakage?",
];

export const CareAiAssistantView = ({
  domain = "skin",
  apiClient,
  hasProfile,
  onOpenAiGenerator,
}) => {
  const isSkin = domain === "skin";
  const prompts = isSkin ? SKIN_PROMPTS : HAIR_PROMPTS;
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: isSkin
        ? "Hi! Ask me anything about your saved skincare routine, product order, ingredient safety, or how to simplify your daily steps."
        : "Hi! Ask me anything about your scalp & hair care schedule, wash days, oiling frequency, or gentle breakage prevention.",
      disclaimer: null,
    },
  ]);

  const askMutation = useMutation({
    mutationFn: (q) => apiClient.askAssistant({ question: q }),
    onSuccess: (res) => {
      const data = res.data?.data;
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: data?.answer || "Unable to respond right now.",
          disclaimer: data?.disclaimer,
        },
      ]);
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || "Assistant temporarily unavailable");
    },
  });

  const handleSend = (promptText = question) => {
    const clean = String(promptText || "").trim();
    if (!clean || askMutation.isPending) return;
    haptics.tick();
    setMessages((prev) => [...prev, { role: "user", text: clean }]);
    if (promptText === question) setQuestion("");
    askMutation.mutate(clean);
  };

  return (
    <div className="space-y-4">
      <GlassCard
        className={`p-4 rounded-3xl border space-y-2.5 ${
          isSkin
            ? "bg-gradient-to-br from-purple-50 via-white to-indigo-50 border-purple-200/80"
            : "bg-gradient-to-br from-teal-50 via-white to-emerald-50 border-teal-200/80"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div
              className={`w-9 h-9 rounded-2xl text-white flex items-center justify-center shrink-0 ${
                isSkin ? "bg-purple-600" : "bg-teal-600"
              }`}
            >
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-black text-slate-900">
                AI {isSkin ? "Skin Care" : "Hair Care"} Assistant
              </h3>
              <p className="text-[11px] font-medium text-slate-600">
                {hasProfile
                  ? `Personalized with your saved ${isSkin ? "skin" : "hair"} profile & active routines`
                  : `Complete your ${isSkin ? "Skin" : "Hair"} Profile for personalized guidance`}
              </p>
            </div>
          </div>

          <Button
            size="sm"
            variant="secondary"
            onClick={onOpenAiGenerator}
            className="text-xs font-black min-h-[38px]"
          >
            <Sparkles className="w-3.5 h-3.5 mr-1 text-purple-600" /> Generate Routine
          </Button>
        </div>

        <div className="p-2.5 rounded-2xl bg-amber-50/90 border border-amber-200/80 text-[11px] text-amber-950 font-medium flex items-start gap-2">
          <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span>
            Educational guidance only — never diagnoses conditions or prescribes medical treatments.
            Consult a licensed dermatologist for persistent or severe symptoms.
          </span>
        </div>
      </GlassCard>

      <div className="flex flex-wrap gap-1.5">
        {prompts.map((q) => (
          <button
            key={q}
            type="button"
            disabled={askMutation.isPending}
            onClick={() => handleSend(q)}
            className="px-3 py-1.5 rounded-2xl bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 text-xs font-bold text-slate-700 cursor-pointer transition-colors"
          >
            {q}
          </button>
        ))}
      </div>

      <GlassCard className="p-3.5 sm:p-4 rounded-3xl bg-white/95 border-slate-200/90 space-y-3">
        <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1">
          {messages.map((m, i) => (
            <div
              key={i}
              className={`flex items-start gap-2 ${
                m.role === "user" ? "justify-end" : "justify-start"
              }`}
            >
              {m.role === "assistant" && (
                <div
                  className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                    isSkin
                      ? "bg-purple-100 text-purple-700"
                      : "bg-teal-100 text-teal-700"
                  }`}
                >
                  <Bot className="w-4 h-4" />
                </div>
              )}
              <div
                className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                  m.role === "user"
                    ? isSkin
                      ? "bg-purple-600 text-white font-semibold"
                      : "bg-teal-600 text-white font-semibold"
                    : "bg-slate-50 border border-slate-200/80 text-slate-800 font-medium"
                }`}
              >
                {(m.text || "").split(/(\*\*[^*]+\*\*)/g).map((part, idx) =>
                  part.startsWith("**") && part.endsWith("**") ? (
                    <strong key={idx} className="font-bold text-slate-900">
                      {part.slice(2, -2)}
                    </strong>
                  ) : (
                    part
                  )
                )}
                {m.disclaimer && (
                  <p className="text-[10px] text-slate-400 mt-2 pt-1.5 border-t border-slate-200/80">
                    {m.disclaimer}
                  </p>
                )}
              </div>
              {m.role === "user" && (
                <div className="w-7 h-7 rounded-xl bg-slate-200 text-slate-700 flex items-center justify-center shrink-0 mt-0.5">
                  <User className="w-4 h-4" />
                </div>
              )}
            </div>
          ))}
          {askMutation.isPending && (
            <div className="text-xs font-bold text-slate-500 animate-pulse px-2">
              Thinking about your routine...
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend(question);
          }}
          className="flex items-center gap-2 pt-2 border-t border-slate-100"
        >
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={`Ask about your ${isSkin ? "skincare" : "hair care"} steps or ingredients...`}
            className="flex-1 h-11 px-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs sm:text-sm font-medium text-slate-900 focus:outline-none focus:border-purple-400"
          />
          <Button
            type="submit"
            variant="primary"
            aria-label="Send message"
            isLoading={askMutation.isPending}
            className="min-h-[44px] px-4 rounded-2xl shrink-0"
          >
            <Send className="w-4 h-4" />
          </Button>
        </form>
      </GlassCard>
    </div>
  );
};

export default CareAiAssistantView;
