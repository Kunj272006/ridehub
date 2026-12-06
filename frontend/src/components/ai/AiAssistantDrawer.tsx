import React, { useState, useRef, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { Sparkles, X, Send, StopCircle, User, AlertCircle } from "lucide-react";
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
          className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 bg-[#FFFFFF]/95 hover:bg-[#FFFFFF] backdrop-blur-md text-[#172B45] w-12 h-12 sm:w-auto sm:h-auto sm:pl-2 sm:pr-4 sm:py-2 rounded-full shadow-[0_10px_28px_rgba(37,99,235,0.22)] border border-[#D4E1F0] flex items-center justify-center gap-2.5 transition-all hover:-translate-y-0.5 cursor-pointer group"
          aria-label="Open RideHub AI Assistant"
        >
          <span className="w-8 h-8 rounded-full bg-gradient-to-br from-[#2563EB] to-[#1D4ED8] text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform shrink-0">
            <Sparkles className="w-4 h-4" />
          </span>
          <span className="hidden sm:flex items-center gap-1.5">
            <span className="font-heading font-bold text-xs text-[#172B45]">RideHub AI</span>
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-[#DBEAFE] text-[#2563EB]">
              Help
            </span>
          </span>
        </button>
      )}

      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="RideHub AI Assistant"
          className="fixed bottom-4 right-4 left-4 sm:left-auto sm:bottom-6 sm:right-6 z-50 sm:w-full sm:max-w-md bg-[#FFFFFF] rounded-2xl border border-[#D4E1F0] shadow-2xl overflow-hidden flex flex-col h-[520px] max-h-[82vh]"
        >
          {/* Header */}
          <div
            className="text-white px-4 py-3.5 flex items-center justify-between border-b border-white/10"
            style={{
              background: "linear-gradient(135deg, #172B45 0%, #1E3A8A 65%, #2563EB 100%)",
            }}
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-white/15 text-white flex items-center justify-center border border-white/20">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-heading font-bold text-sm">RideHub Concierge</h3>
                <p className="text-[11px] text-blue-100">Routes, fares, KYC &amp; trip support</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close RideHub AI Assistant"
              className="text-blue-100 hover:text-white p-1.5 rounded-lg hover:bg-white/15 transition-colors cursor-pointer"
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
          <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-[#F8FBFF]">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-2.5 text-xs ${
                  msg.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                {msg.role === "assistant" && (
                  <div className="w-7 h-7 rounded-full bg-[#DBEAFE] text-[#2563EB] flex items-center justify-center shrink-0 border border-[#D4E1F0] mt-0.5">
                    <Sparkles className="w-3.5 h-3.5" />
                  </div>
                )}

                <div
                  className={`max-w-[80%] p-3 rounded-2xl text-xs leading-relaxed ${
                    msg.role === "user"
                      ? "bg-[#2563EB] text-white font-medium rounded-br-sm"
                      : msg.isError
                        ? "bg-red-50 text-[#DC2626] border border-red-200 rounded-bl-sm"
                        : "bg-[#FFFFFF] text-[#172B45] border border-[#D4E1F0] rounded-bl-sm shadow-xs"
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
                  <div className="w-7 h-7 rounded-full bg-[#172B45] text-white flex items-center justify-center shrink-0 mt-0.5">
                    <User className="w-3.5 h-3.5" />
                  </div>
                )}
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* Suggested Chips */}
          <div className="p-2.5 bg-[#FFFFFF] border-t border-[#D4E1F0] flex flex-wrap gap-1.5">
            {SUGGESTED_QUESTIONS.map((q) => (
              <button
                type="button"
                key={q}
                onClick={() => handleSend(q)}
                disabled={isStreaming}
                className="text-[11px] bg-[#EAF2FC] hover:bg-[#DBEAFE] text-[#172B45] hover:text-[#2563EB] border border-[#D4E1F0] px-2.5 py-1 rounded-full transition-colors cursor-pointer"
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
            className="p-3 bg-[#FFFFFF] border-t border-[#D4E1F0] flex items-center gap-2"
          >
            <label htmlFor="ai-assistant-input" className="sr-only">
              Ask RideHub Assistant
            </label>
            <input
              id="ai-assistant-input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about routes, refunds, or KYC..."
              disabled={isStreaming}
              className="flex-1 bg-[#F8FBFF] border border-[#D4E1F0] rounded-xl px-3 py-2 text-xs text-[#172B45] placeholder:text-[#52677F] focus:outline-none focus:border-[#2563EB]"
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
