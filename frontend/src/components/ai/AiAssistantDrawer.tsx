import React, { useState, useRef, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { Bot, X, Send, StopCircle, User, AlertCircle } from "lucide-react";
import { streamAssistantReply } from "../../api/ai";

interface Message {
  id: string;
  role: "user" | "assistant";
  text: string;
  isError?: boolean;
}

const SUGGESTED_QUESTIONS = [
  "What is the refund if I cancel tomorrow?",
  "How does the HubX 30-day partner trial work?",
  "How do loyalty points & hotel coupons work?",
  "Can I extend my active ride mid-trip?",
];

export const AiAssistantDrawer: React.FC = () => {
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "msg-welcome",
      role: "assistant",
      text: "Hello! Ask me about RideHub cancellation refunds, HubX partner plans, loyalty points, or mid-ride extensions.",
    },
  ]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [unavailableMsg, setUnavailableMsg] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const msgCounterRef = useRef(1);

  // Hide floating FAB during checkout routes so it never obstructs primary Pay CTA on small mobile
  const isCheckoutRoute = location.pathname.startsWith("/book/");

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen]);

  if (isCheckoutRoute) {
    return null;
  }

  const nextId = (prefix: string) => {
    msgCounterRef.current += 1;
    return `${prefix}-${msgCounterRef.current}`;
  };

  const handleSend = async (questionText?: string) => {
    const textToSend = (questionText || input).trim();
    if (!textToSend || isStreaming) return;

    const userMsg: Message = {
      id: nextId("u"),
      role: "user",
      text: textToSend,
    };

    const assistantMsgId = nextId("a");
    const assistantMsg: Message = {
      id: assistantMsgId,
      role: "assistant",
      text: "",
    };

    setMessages((prev) => [...prev, userMsg, assistantMsg]);
    if (!questionText) setInput("");
    setIsStreaming(true);
    setUnavailableMsg(null);

    const historyForApi = messages
      .filter((m) => m.text && !m.isError)
      .map((m) => ({ role: m.role, text: m.text }));

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      await streamAssistantReply(
        textToSend,
        historyForApi,
        (chunk) => {
          setMessages((prev) =>
            prev.map((msg) => (msg.id === assistantMsgId ? { ...msg, text: msg.text + chunk } : msg))
          );
        },
        controller.signal
      );
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === assistantMsgId ? { ...msg, text: msg.text || "Response stopped." } : msg
          )
        );
      } else {
        const msgText =
          err instanceof Error
            ? err.message
            : "RideHub AI Assistant is currently unavailable.";
        setUnavailableMsg(msgText);
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === assistantMsgId
              ? {
                  ...msg,
                  isError: true,
                  text: `AI Service Unavailable: ${msgText}`,
                }
              : msg
          )
        );
      }
    } finally {
      abortControllerRef.current = null;
      setIsStreaming(false);
    }
  };

  const handleStop = () => {
    abortControllerRef.current?.abort();
    setIsStreaming(false);
  };

  return (
    <>
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 bg-[#0F172A] hover:bg-slate-800 text-white w-11 h-11 sm:w-auto sm:h-auto sm:px-4 sm:py-2.5 rounded-full shadow-lg border border-slate-700 flex items-center justify-center gap-2 transition-transform hover:scale-103 cursor-pointer"
          aria-label="Open RideHub AI Assistant"
        >
          <Bot className="w-5 h-5 text-[#60A5FA]" />
          <span className="hidden sm:inline font-heading font-bold text-xs">Ask AI</span>
        </button>
      )}

      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="RideHub AI Assistant"
          className="fixed bottom-4 right-4 left-4 sm:left-auto sm:bottom-6 sm:right-6 z-50 sm:w-full sm:max-w-md bg-white rounded-2xl border border-[#E2E8F0] shadow-2xl overflow-hidden flex flex-col h-[520px] max-h-[82vh]"
        >
          {/* Header */}
          <div className="bg-[#0F172A] text-white px-4 py-3.5 flex items-center justify-between border-b border-slate-800">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#2563EB]/20 text-[#60A5FA] flex items-center justify-center border border-[#2563EB]/40">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-heading font-bold text-sm">RideHub Assistant</h3>
                <p className="text-[11px] text-slate-300">Platform policy & rental guide</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close RideHub AI Assistant"
              className="text-slate-300 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {unavailableMsg && (
            <div className="px-4 py-2 bg-amber-50 border-b border-amber-200 text-amber-800 text-[11px] flex items-center gap-2">
              <AlertCircle size={14} className="shrink-0" />
              <span>{unavailableMsg}</span>
            </div>
          )}

          {/* Messages */}
          <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-[#F8FAFC]">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-2.5 text-xs ${
                  msg.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                {msg.role === "assistant" && (
                  <div className="w-7 h-7 rounded-lg bg-blue-50 text-[#2563EB] flex items-center justify-center shrink-0 border border-blue-200 mt-0.5">
                    <Bot className="w-4 h-4" />
                  </div>
                )}

                <div
                  className={`max-w-[80%] p-3 rounded-2xl text-xs leading-relaxed ${
                    msg.role === "user"
                      ? "bg-[#2563EB] text-white font-medium rounded-br-sm"
                      : msg.isError
                        ? "bg-red-50 text-[#DC2626] border border-red-200 rounded-bl-sm"
                        : "bg-white text-[#0F172A] border border-[#E2E8F0] rounded-bl-sm shadow-xs"
                  }`}
                >
                  {msg.text ? (
                    <p className="whitespace-pre-wrap">{msg.text}</p>
                  ) : (
                    <div className="flex items-center gap-1 py-1" aria-label="Generating response">
                      <span className="w-2 h-2 bg-[#2563EB] rounded-full animate-bounce" />
                      <span className="w-2 h-2 bg-[#2563EB] rounded-full animate-bounce [animation-delay:0.15s]" />
                      <span className="w-2 h-2 bg-[#2563EB] rounded-full animate-bounce [animation-delay:0.3s]" />
                    </div>
                  )}
                </div>

                {msg.role === "user" && (
                  <div className="w-7 h-7 rounded-lg bg-[#0F172A] text-white flex items-center justify-center shrink-0 mt-0.5">
                    <User className="w-4 h-4" />
                  </div>
                )}
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* Suggested Chips */}
          <div className="p-2.5 bg-white border-t border-[#E2E8F0] flex flex-wrap gap-1.5">
            {SUGGESTED_QUESTIONS.map((q) => (
              <button
                type="button"
                key={q}
                onClick={() => handleSend(q)}
                disabled={isStreaming}
                className="text-[11px] bg-[#F8FAFC] hover:bg-blue-50 hover:text-[#2563EB] text-[#64748B] border border-[#E2E8F0] px-2.5 py-1 rounded-full transition-colors cursor-pointer"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSend();
            }}
            className="p-3 bg-white border-t border-[#E2E8F0] flex items-center gap-2"
          >
            <label htmlFor="ai-assistant-input" className="sr-only">
              Ask RideHub Assistant
            </label>
            <input
              id="ai-assistant-input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about refunds, HubX, or bookings..."
              disabled={isStreaming}
              className="flex-1 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl px-3 py-2 text-xs text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:border-[#2563EB]"
            />

            {isStreaming ? (
              <button
                type="button"
                onClick={handleStop}
                aria-label="Stop response generation"
                className="bg-[#DC2626] hover:bg-red-700 text-white p-2 rounded-xl cursor-pointer"
              >
                <StopCircle className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim()}
                aria-label="Send message"
                className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white p-2 rounded-xl disabled:opacity-50 cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            )}
          </form>
        </div>
      )}
    </>
  );
};
