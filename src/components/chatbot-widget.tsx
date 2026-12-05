"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  MessageSquare,
  X,
  Send,
  Bot,
  User,
  Play,
  ExternalLink,
  ChevronDown,
  Film,
  MapPin,
  RefreshCcw,
} from "lucide-react";
import chatbotData from "@/lib/chatbotData.json";
import { matchChatbotFaq, type BotMatchResponse } from "@/lib/chatbotMatcher";

type BotResponse = BotMatchResponse;

interface Message {
  id: string;
  role: "bot" | "user";
  response: BotResponse;
  time: string;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "";

async function fetchBotResponse(message: string): Promise<BotResponse | null> {
  if (!API_URL) return null;
  try {
    const res = await fetch(`${API_URL}/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return {
      text: data.answer ?? chatbotData.defaultResponse,
      video: data.video_url ?? undefined,
      link: data.navigation_link ?? undefined,
    };
  } catch {
    return null;
  }
}

function formatTime() {
  return new Date().toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

// ── Message Bubble ─────────────────────────────────────────────────────

function BotBubble({ response }: { response: BotResponse }) {
  const [videoOpen, setVideoOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  const supabaseBaseUrl =
    "https://rvamuonqnsbnqdgpskir.supabase.co/storage/v1/object/public/guide-videos";
  const videoSrc =
    supabaseBaseUrl && response.video
      ? `${supabaseBaseUrl}/${response.video}`
      : null;

  return (
    <div className="flex flex-col gap-2 w-full">
      <div className="px-4 py-3 rounded-2xl rounded-tl-sm bg-muted/60 dark:bg-zinc-900/90 text-foreground text-[13px] leading-relaxed border border-border/70 shadow-xs">
        {response.text}
      </div>

      {response.video && (
        <div className="rounded-2xl overflow-hidden border border-border/70 bg-card/80 shadow-xs">
          <button
            onClick={() => {
              setVideoOpen(!videoOpen);
              if (videoOpen && videoRef.current) videoRef.current.pause();
            }}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 hover:bg-muted/60 transition-colors"
          >
            <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0 border border-primary/15">
              {videoOpen ? (
                <ChevronDown size={14} className="text-primary" />
              ) : (
                <Film size={14} className="text-primary" />
              )}
            </div>
            <div className="flex-1 text-left min-w-0">
              <p className="text-xs font-semibold text-foreground truncate">
                {response.videoLabel || "Watch Navigation Video"}
              </p>
              <p className="text-[10px] font-medium text-muted-foreground mt-0.5">
                {videoOpen ? "Click to collapse" : "Step-by-step campus guide"}
              </p>
            </div>
            <Play
              size={12}
              className={`text-primary transition-opacity flex-shrink-0 ${
                videoOpen ? "opacity-0" : "opacity-80"
              }`}
            />
          </button>

          <AnimatePresence>
            {videoOpen && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.25, ease: "easeInOut" }}
                className="overflow-hidden"
              >
                <div className="p-3 bg-muted/20 border-t border-border/50">
                  {videoSrc ? (
                    <div className="space-y-2.5">
                      <div className="relative rounded-xl overflow-hidden border border-border bg-black">
                        <video
                          ref={videoRef}
                          src={videoSrc}
                          controls
                          className="w-full aspect-video object-contain"
                        />
                      </div>
                      <a
                        href={videoSrc}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary text-primary-foreground text-[11px] font-semibold hover:opacity-90 transition-opacity w-full"
                      >
                        <ExternalLink size={12} />
                        Open Video in New Tab
                      </a>
                    </div>
                  ) : (
                    <div className="w-full aspect-video rounded-xl bg-muted/50 flex flex-col items-center justify-center border border-border/50 gap-2 p-4">
                      <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center">
                        <MapPin size={16} className="text-primary" />
                      </div>
                      <p className="text-xs font-semibold text-foreground">
                        Navigation Video
                      </p>
                      <p className="text-[11px] text-muted-foreground text-center leading-relaxed">
                        Video will be available once uploaded to storage.
                      </p>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {response.link && (
        <a
          href={response.link}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border/80 bg-card text-foreground text-xs font-semibold hover:border-primary/50 hover:text-primary hover:bg-primary/5 transition-all w-fit shadow-xs"
        >
          <ExternalLink size={12} className="text-primary" />
          {response.linkLabel || "Open Page"}
        </a>
      )}
    </div>
  );
}

// ── Suggestion Chips ───────────────────────────────────────────────────

function SuggestionChips({ onSelect }: { onSelect: (q: string) => void }) {
  const suggestions = (chatbotData.suggestions as string[]) || [];
  return (
    <div className="px-4 pb-3 flex flex-wrap gap-1.5">
      {suggestions.map((s) => (
        <button
          key={s}
          onClick={() => onSelect(s)}
          className="px-3 py-1.5 rounded-full text-[11px] font-medium bg-muted/70 border border-border/70 text-foreground hover:bg-primary hover:text-primary-foreground hover:border-primary transition-colors whitespace-nowrap"
        >
          {s}
        </button>
      ))}
    </div>
  );
}

// ── Main Widget ──────────────────────────────────────────────────────────

export function ChatbotWidget() {
  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [hintDismissed, setHintDismissed] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "bot",
      response: { text: chatbotData.greeting },
      time: formatTime(),
    },
  ]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  const resetChat = () => {
    setMessages([
      {
        id: "welcome-" + Date.now(),
        role: "bot",
        response: { text: chatbotData.greeting },
        time: formatTime(),
      },
    ]);
    setShowSuggestions(true);
    setInput("");
  };

  useEffect(() => {
    if (open && !minimized && scrollRef.current) {
      scrollRef.current.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [messages, open, minimized, typing]);

  const sendMessage = (text?: string) => {
    const msgText = (text || input).trim();
    if (!msgText) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: "user",
      response: { text: msgText },
      time: formatTime(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setTyping(true);
    setShowSuggestions(false);

    const delay = 320 + Math.random() * 180;
    setTimeout(async () => {
      const apiResponse = await fetchBotResponse(msgText);
      const botMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: "bot",
        response: apiResponse ?? matchChatbotFaq(msgText),
        time: formatTime(),
      };
      setMessages((prev) => [...prev, botMsg]);
      setTyping(false);
    }, delay);
  };

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-40">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="fixed bottom-22 right-5 w-[calc(100vw-2.5rem)] sm:w-[24.5rem] bg-background/95 dark:bg-zinc-950/95 backdrop-blur-2xl rounded-3xl overflow-hidden shadow-[0_24px_64px_-16px_rgba(0,0,0,0.28)] flex flex-col border border-border z-40"
            style={{
              height: minimized ? "68px" : "540px",
              maxHeight: "75vh",
            }}
          >
            {/* Header */}
            <div className="px-4 py-3.5 flex items-center justify-between flex-shrink-0 border-b border-border/80 bg-muted/30 gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative w-9 h-9 rounded-xl bg-primary text-primary-foreground flex items-center justify-center shadow-sm flex-shrink-0">
                  <Bot size={18} />
                  <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-background" />
                </div>
                <div className="min-w-0 flex flex-col">
                  <p className="text-sm font-semibold text-foreground leading-tight truncate">
                    AIMS Assistant
                  </p>
                  <p className="text-[11px] font-medium text-muted-foreground truncate">
                    Campus &amp; Navigation Guide
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1 flex-shrink-0">
                <button
                  onClick={resetChat}
                  className="w-8 h-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors flex items-center justify-center"
                  title="Restart Chat"
                  aria-label="Restart Chat"
                >
                  <RefreshCcw size={14} />
                </button>
                <button
                  onClick={() => setMinimized(!minimized)}
                  className="w-8 h-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors flex items-center justify-center"
                  title={minimized ? "Expand" : "Minimize"}
                  aria-label={minimized ? "Expand" : "Minimize"}
                >
                  <ChevronDown
                    size={16}
                    className={`transition-transform duration-200 ${
                      minimized ? "rotate-180" : ""
                    }`}
                  />
                </button>
                <button
                  onClick={() => setOpen(false)}
                  className="w-8 h-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors flex items-center justify-center"
                  title="Close Chat"
                  aria-label="Close Chat"
                >
                  <X size={15} />
                </button>
              </div>
            </div>

            {!minimized && (
              <div className="flex-1 min-h-0 flex flex-col">
                {/* Messages */}
                <div
                  ref={scrollRef}
                  className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden p-4 space-y-4"
                >
                  {messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex gap-2.5 ${
                        msg.role === "user" ? "flex-row-reverse" : "flex-row"
                      }`}
                    >
                      <div
                        className={`w-7 h-7 rounded-lg flex-shrink-0 flex items-center justify-center mt-0.5 border ${
                          msg.role === "bot"
                            ? "bg-primary/10 border-primary/20 text-primary"
                            : "bg-muted border-border text-muted-foreground"
                        }`}
                      >
                        {msg.role === "bot" ? (
                          <Bot size={13} />
                        ) : (
                          <User size={13} />
                        )}
                      </div>
                      <div
                        className={`max-w-[80%] flex flex-col gap-1 ${
                          msg.role === "user" ? "items-end" : "items-start"
                        }`}
                      >
                        {msg.role === "bot" ? (
                          <BotBubble response={msg.response} />
                        ) : (
                          <div className="px-3.5 py-2.5 rounded-2xl rounded-tr-sm bg-primary text-primary-foreground text-[13px] font-medium leading-relaxed shadow-xs">
                            {msg.response.text}
                          </div>
                        )}
                        <span className="text-[10px] font-medium text-muted-foreground/70 px-1">
                          {msg.time}
                        </span>
                      </div>
                    </div>
                  ))}

                  {typing && (
                    <div className="flex gap-2.5 items-start">
                      <div className="w-7 h-7 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center mt-0.5 text-primary">
                        <Bot size={13} />
                      </div>
                      <div className="px-3.5 py-2.5 rounded-2xl rounded-tl-sm bg-muted/70 border border-border/60 flex gap-1 items-center">
                        {[0, 1, 2].map((i) => (
                          <motion.span
                            key={i}
                            animate={{ opacity: [0.3, 1, 0.3] }}
                            transition={{
                              repeat: Infinity,
                              duration: 1,
                              delay: i * 0.2,
                            }}
                            className="w-1.5 h-1.5 rounded-full bg-muted-foreground"
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {showSuggestions && messages.length <= 1 && (
                  <div className="flex-shrink-0">
                    <SuggestionChips onSelect={(q) => sendMessage(q)} />
                  </div>
                )}

                {/* Input */}
                <div className="border-t border-border/80 p-3 bg-muted/20 flex-shrink-0">
                  <div className="flex gap-2 items-center">
                    <input
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={handleKey}
                      placeholder="Ask about labs, HOD cabins, faculty..."
                      className="flex-1 px-3.5 py-2.5 text-sm rounded-xl bg-background border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/60 focus:ring-2 focus:ring-primary/15 transition-all"
                    />
                    <button
                      onClick={() => sendMessage()}
                      disabled={!input.trim()}
                      aria-label="Send message"
                      className="w-10 h-10 rounded-xl bg-primary text-primary-foreground flex items-center justify-center disabled:opacity-40 hover:opacity-90 transition-all flex-shrink-0 shadow-xs"
                    >
                      <Send size={15} />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Subtle dismissible prompt bubble */}
      <AnimatePresence>
        {!open && !hintDismissed && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.94 }}
            className="hidden sm:block absolute bottom-18 right-0 w-56"
          >
            <div className="relative rounded-2xl bg-background/95 dark:bg-zinc-900/95 backdrop-blur-xl shadow-lg px-3.5 py-2.5 pr-7 border border-border text-left">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setHintDismissed(true);
                }}
                aria-label="Dismiss hint"
                className="absolute top-2 right-2 text-muted-foreground hover:text-foreground transition-colors"
              >
                <X size={12} />
              </button>
              <p className="text-xs font-medium leading-snug text-foreground">
                Need help finding a lab or cabin?{" "}
                <span className="text-primary font-semibold">Ask AIMS</span>
              </p>
              <div className="absolute -bottom-1.5 right-6 w-3 h-3 bg-background/95 dark:bg-zinc-900/95 border-r border-b border-border rotate-45" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* FAB Button */}
      <motion.button
        onClick={() => {
          setOpen(!open);
          setMinimized(false);
        }}
        aria-label={open ? "Close assistant" : "Open assistant"}
        className="w-14 h-14 rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/25 flex items-center justify-center transition-shadow hover:shadow-xl hover:shadow-primary/30 relative border border-white/15 z-40"
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 0.96 }}
      >
        <AnimatePresence mode="wait" initial={false}>
          {open ? (
            <motion.span
              key="close"
              initial={{ rotate: -90, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              exit={{ rotate: 90, opacity: 0 }}
              transition={{ duration: 0.15 }}
            >
              <X size={20} />
            </motion.span>
          ) : (
            <motion.span
              key="chat"
              initial={{ rotate: 90, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              exit={{ rotate: -90, opacity: 0 }}
              transition={{ duration: 0.15 }}
            >
              <MessageSquare size={20} />
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>
    </div>
  );
}
