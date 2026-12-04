import { useEffect, useRef, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Send, X, MessageSquare, RotateCw, Check, ArrowRight } from "lucide-react";
import SaarthiAiCrest from "../ui/SaarthiAiCrest";
import { sendAiMessage, confirmAiWorkflow } from "../../services/aiService";
import RobotHero, { ROBOT_ASSETS } from "./RobotHero";
import { getInitialGreeting, getRandomMessage } from "./robotMessages";

const SUGGESTIONS = [
  {
    icon: "📄",
    label: "Summarize learner progress",
    prompt: "Summarize learner progress across the platform.",
  },
  {
    icon: "🔍",
    label: "Find inactive learners",
    prompt: "Find inactive learners and suggest actions.",
  },
  {
    icon: "📅",
    label: "What meetings do I have today?",
    prompt: "What meetings do I have scheduled for today?",
  },
];

const AUTO_MESSAGE_INTERVAL_MS = 30000; // 30 seconds

const AiChatCard = ({ context, isLight = false }) => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [mood, setMood] = useState("idle");
  const [gesture, setGesture] = useState(null);
  const [talking, setTalking] = useState(false);
  const [autoMessage, setAutoMessage] = useState("");

  const adminName = context?.adminName || "L&D Lead";

  const timerRef = useRef(null);
  const autoMessageIntervalRef = useRef(null);
  const gestureTimeoutRef = useRef(null);
  const listeningTimeoutRef = useRef(null);
  const errorResetTimeoutRef = useRef(null);
  const listRef = useRef(null);

  // Trigger a new message from the 85+ message bank
  const triggerRandomMessage = useCallback(() => {
    const next = getRandomMessage(adminName);
    setAutoMessage(next.text);
    setGesture(next.gesture || "talking1");
    setMood(next.mood || "happy");

    if (gestureTimeoutRef.current) clearTimeout(gestureTimeoutRef.current);
    gestureTimeoutRef.current = setTimeout(() => {
      setGesture(null);
      setMood("idle");
    }, 2800);
  }, [adminName]);

  // Initial greeting on dashboard mount + 30-second recurring timer
  useEffect(() => {
    const greeting = getInitialGreeting(adminName);
    setAutoMessage(greeting.text);
    setGesture(greeting.gesture);
    setMood(greeting.mood);

    gestureTimeoutRef.current = setTimeout(() => {
      setGesture(null);
      setMood("idle");
    }, 3000);

    // Auto-messages every 30 seconds
    autoMessageIntervalRef.current = setInterval(() => {
      // Don't interrupt if user is actively chatting or open
      if (!talking && !open) {
        triggerRandomMessage();
      }
    }, AUTO_MESSAGE_INTERVAL_MS);

    return () => {
      if (autoMessageIntervalRef.current) clearInterval(autoMessageIntervalRef.current);
      if (gestureTimeoutRef.current) clearTimeout(gestureTimeoutRef.current);
    };
  }, [adminName, talking, open, triggerRandomMessage]);

  /* Cleanup intervals and timeouts on unmount */
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (listeningTimeoutRef.current) clearTimeout(listeningTimeoutRef.current);
      if (errorResetTimeoutRef.current) clearTimeout(errorResetTimeoutRef.current);
    };
  }, []);

  /* Auto-scroll on new message */
  useEffect(() => {
    listRef.current?.scrollTo({ top: 99999, behavior: "smooth" });
  }, [messages, open]);

  /* Typewriter streaming effect while robot changes expressions */
  const speak = (text, meta = {}) => {
    setMood("happy");
    setGesture("talking1");
    setTalking(true);
    setMessages((m) => [...m, { role: "ai", text: "", streaming: true, ...meta }]);
    let i = 0;
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      i += 2;
      setMessages((m) => {
        const c = [...m];
        c[c.length - 1] = {
          role: "ai",
          text: text.slice(0, i),
          streaming: i < text.length,
          ...meta,
        };
        return c;
      });
      if (i >= text.length) {
        clearInterval(timerRef.current);
        setMood("idle");
        setGesture(null);
        setTalking(false);
      }
    }, 22);
  };

  /* Send prompt to AI backend */
  const ask = async (prompt) => {
    if (!prompt.trim()) return;
    setInput("");
    setOpen(true);
    setMessages((m) => [...m, { role: "user", text: prompt }]);

    setMood("thinking");
    setGesture(null);
    setTalking(false);

    try {
      const resp = await sendAiMessage(
        [
          ...messages.map((m) => ({
            role: m.role === "ai" ? "assistant" : "user",
            content: m.text,
          })),
          { role: "user", content: prompt },
        ],
        context,
      );

      setMood("listening");
      listeningTimeoutRef.current = setTimeout(() => {
        speak(resp.text, {
          needs_consent: resp.needs_consent,
          action_id: resp.action_id,
          out_of_scope: resp.out_of_scope,
          redirect_to: resp.redirect_to,
          redirect_label: resp.redirect_label,
        });
      }, 250);
    } catch (err) {
      console.error("AI chat error:", err);
      setMood("error");
      setTalking(false);
      errorResetTimeoutRef.current = setTimeout(() => {
        speak("I encountered an issue connecting to the AI service. Please try again.");
      }, 400);
    }
  };

  return (
    <div
      className={
        isLight
          ? "rounded-[22px] bg-gradient-to-br from-[#EEE9FE] via-[#F4F1FF] to-[#E6E3FC] border-2 border-[#A5B4FC] border-t-[4px] border-t-[#4F46E5] shadow-[0_8px_26px_-10px_rgba(67,56,202,0.25)] p-5 h-full min-h-[350px] flex flex-col justify-between relative overflow-hidden"
          : "neon-card glow-pulse p-5 h-full min-h-[350px] flex flex-col justify-between"
      }
    >
      {isLight && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-20 w-56 h-56 rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(99,102,241,0.12) 0%, rgba(14,165,233,0.06) 55%, transparent 72%)",
          }}
        />
      )}

      {/* Top section: robot on the LEFT, heading + suggestions + button on RIGHT */}
      <div className="grid grid-cols-1 sm:grid-cols-[200px_1fr] items-center sm:items-start gap-4 relative z-10">
        {/* Left Side: RobotHero with dynamic animated expressions & gestures */}
        <div className="flex flex-col items-center">
          <RobotHero
            mood={mood}
            gesture={gesture}
            talking={talking}
            size={200}
            onClick={triggerRandomMessage}
            interactive={true}
          />
          <span
            className={`text-[10px] mt-1 cursor-pointer transition select-none ${
              isLight
                ? "text-indigo-600/80 hover:text-indigo-700 font-semibold"
                : "text-cyan-300/60 hover:text-cyan-300"
            }`}
            onClick={triggerRandomMessage}
          >
            ✦ Click robot to interact
          </span>
        </div>

        {/* Right Side: Header, Live Speech Bubble, Suggestions, and Toggle Button */}
        <div className="flex-1 min-w-0 w-full flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <h3 className={`text-lg font-bold flex items-center gap-2 ${isLight ? "text-[#0F172A]" : "text-white"}`}>
                Ask Saarthi AI
                <SaarthiAiCrest size={16} className={isLight ? "text-indigo-600" : "text-fuchsia-400"} />
              </h3>
              <span
                className={`text-[10px] px-2 py-0.5 rounded-full font-medium border flex items-center gap-1.5 ${
                  isLight
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live Co-Pilot
              </span>
            </div>

            {/* Floating Live Speech Bubble — Updates every 30s */}
            <div
              className="mt-2.5 p-3 rounded-2xl transition-all duration-300 border"
              style={
                isLight
                  ? {
                      background: "linear-gradient(135deg, #EEF2FF 0%, #F8FAFC 100%)",
                      borderColor: "#C7D2FE",
                    }
                  : {
                      background:
                        "linear-gradient(135deg, rgba(30, 27, 75, 0.75) 0%, rgba(15, 15, 26, 0.85) 100%)",
                      borderColor: "rgba(139, 92, 246, 0.35)",
                      boxShadow: "0 8px 24px -10px rgba(139, 92, 246, 0.35)",
                    }
              }
            >
              <div className="flex items-center justify-between mb-1">
                <span
                  className={`text-[10px] font-semibold tracking-wide flex items-center gap-1 ${
                    isLight ? "text-indigo-700" : "text-cyan-300"
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full animate-ping ${
                      isLight ? "bg-indigo-500" : "bg-cyan-400"
                    }`}
                  />
                  Saarthi Live Note
                </span>
                <button
                  type="button"
                  onClick={triggerRandomMessage}
                  className={`text-[10px] flex items-center gap-1 transition cursor-pointer ${
                    isLight
                      ? "text-slate-500 hover:text-indigo-700"
                      : "text-purple-200/60 hover:text-white"
                  }`}
                  title="Cycle to next auto-message"
                >
                  <RotateCw size={10} />
                  <span>Next</span>
                </button>
              </div>
              <p
                className={`text-xs font-medium leading-relaxed ${
                  isLight ? "text-[#1E1B4B]" : "text-purple-100"
                }`}
              >
                "{autoMessage}"
              </p>
            </div>

            {/* 3 Quick Suggestion Buttons */}
            <div className="mt-3 space-y-1.5">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s.label}
                  type="button"
                  onClick={() => ask(s.prompt)}
                  className={`w-full text-left text-xs rounded-xl border px-3 py-2 transition-all flex items-center gap-2 cursor-pointer ${
                    isLight
                      ? "text-[#1E1B4B] font-semibold border-[#C4B5FD] bg-white/85 hover:bg-[#E0E7FF] hover:border-[#6366F1]"
                      : "text-purple-100 border-purple-500/30 bg-purple-500/10 hover:bg-purple-500/25 hover:border-purple-400/60 hover:shadow-[0_0_14px_rgba(139,92,246,0.35)]"
                  }`}
                >
                  <span>{s.icon}</span>
                  <span className="truncate">{s.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Action toggle button */}
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            className={`mt-3 w-full rounded-xl py-2.5 text-xs font-semibold text-white transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              isLight
                ? "bg-[#1E1B4B] hover:bg-[#312E81] shadow-sm"
                : "bg-gradient-to-r from-fuchsia-600 via-purple-600 to-indigo-600 shadow-[0_0_20px_rgba(192,38,211,0.45)] hover:brightness-110 hover:scale-[1.01]"
            }`}
          >
            <MessageSquare size={13} />
            <span>{open ? "Close conversation" : "Chat with Saarthi AI →"}</span>
          </button>
        </div>
      </div>

      {/* Chat Conversation Panel (Shown when open) */}
      {open && (
        <div
          className={`mt-4 pt-3 border-t flex-1 flex flex-col min-h-[220px] relative z-10 ${
            isLight ? "border-[#E2E8F0]" : "border-purple-500/20"
          }`}
        >
          {/* Scrollable message stream */}
          <div
            ref={listRef}
            className="flex-1 overflow-y-auto pr-1 space-y-2 max-h-[240px]"
          >
            {messages.map((m, i) => (
              <div
                key={i}
                className={`text-xs rounded-xl px-3 py-2 leading-relaxed ${
                  isLight
                    ? m.role === "user"
                      ? "bg-[#EEF2FF] text-[#1E1B4B] border border-[#C7D2FE] ml-6"
                      : "bg-[#F8FAFC] text-[#0F172A] border border-[#E2E8F0] mr-6"
                    : m.role === "user"
                    ? "bg-cyan-500/15 text-cyan-100 border border-cyan-500/30 ml-6"
                    : "bg-purple-500/15 text-purple-100 border border-purple-500/30 mr-6"
                }`}
              >
                <div className="space-y-2">
                  <div>
                    {m.text}
                    {m.streaming && <span className="animate-pulse">▍</span>}
                  </div>
                  {!m.streaming && m.out_of_scope && m.redirect_to && (
                    <button
                      type="button"
                      onClick={() => navigate(m.redirect_to)}
                      className="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 font-black text-[11px] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span>{m.redirect_label || "Open Workspace"}</span>
                      <ArrowRight size={11} />
                    </button>
                  )}
                  {!m.streaming && m.needs_consent && m.action_id && !m.resolved && (
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={async () => {
                          const d = await confirmAiWorkflow(m.action_id, true);
                          setMessages((prev) =>
                            prev.map((item, idx) =>
                              idx === i ? { ...item, resolved: "approved", text: d?.reply || item.text } : item
                            )
                          );
                        }}
                        className="px-2.5 py-1 rounded-lg bg-emerald-500 text-white font-black text-[11px] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Check size={11} /> Approve &amp; Execute
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await confirmAiWorkflow(m.action_id, false);
                          setMessages((prev) =>
                            prev.map((item, idx) =>
                              idx === i ? { ...item, resolved: "cancelled" } : item
                            )
                          );
                        }}
                        className={`px-2.5 py-1 rounded-lg font-bold text-[11px] cursor-pointer ${
                          isLight
                            ? "bg-slate-200 text-slate-700"
                            : "bg-white/10 text-slate-200"
                        }`}
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Input field */}
          <div className="mt-3 flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && ask(input)}
              placeholder="Ask anything, e.g. what meetings do I have today?"
              className={`flex-1 rounded-xl border px-3 py-2 text-xs outline-none transition ${
                isLight
                  ? "bg-[#F8FAFC] border-[#CBD5E1] text-[#0F172A] placeholder-slate-400 focus:border-indigo-500 focus:bg-white"
                  : "bg-black/50 border-purple-500/30 text-white placeholder-purple-300/50 focus:border-cyan-400/60 focus:shadow-[0_0_12px_rgba(34,211,238,0.25)]"
              }`}
            />
            <button
              type="button"
              onClick={() => ask(input)}
              className={`rounded-xl border px-3 transition flex items-center justify-center cursor-pointer ${
                isLight
                  ? "bg-indigo-600 hover:bg-indigo-700 border-indigo-600 text-white"
                  : "bg-cyan-500/20 border-cyan-400/40 text-cyan-300 hover:bg-cyan-400/30"
              }`}
              aria-label="Send message"
            >
              <Send size={14} />
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className={`rounded-xl border px-2 transition flex items-center justify-center cursor-pointer ${
                isLight
                  ? "bg-slate-100 border-slate-300 text-slate-600 hover:bg-slate-200"
                  : "bg-white/5 border-white/10 text-purple-200 hover:bg-white/10"
              }`}
              aria-label="Close chat"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default AiChatCard;
