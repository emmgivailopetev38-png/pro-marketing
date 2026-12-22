"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { MessageCircle, X } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
}

const SESSION_KEY = "pm_chat_session_v1";
const VISITOR_KEY = "pm_chat_visitor_v1";
const STATE_KEY = "pm_chat_open_v1";

function randomSessionId(): string {
  const arr = new Uint8Array(16);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => b.toString(16).padStart(2, "0")).join("");
}

function loadVisitor(): { name?: string; email?: string; phone?: string } {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(VISITOR_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function loadSessionId(): string {
  if (typeof window === "undefined") return "";
  let id = window.localStorage.getItem(SESSION_KEY);
  if (!id) {
    id = randomSessionId();
    window.localStorage.setItem(SESSION_KEY, id);
  }
  return id;
}

function loadOpenState(): boolean {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(STATE_KEY) === "open";
}

const GREETING: Message = {
  id: "system-greeting",
  role: "assistant",
  content:
    "Здравей! Аз съм AI асистентът на ProMarketing. Кажи ми накратко с какъв бизнес работиш — ще ти препоръчам конкретна автоматизация.",
};

export function ChatWidget() {
  const [open, setOpen] = useState(loadOpenState);
  const [sessionId] = useState<string>(loadSessionId);
  const [messages, setMessages] = useState<Message[]>([GREETING]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([
    "Запиши среща",
    "Какви услуги предлагате?",
    "Как започваме?",
  ]);
  const [visitor, setVisitor] = useState<{ name?: string; email?: string; phone?: string }>(loadVisitor);
  const [showContactForm, setShowContactForm] = useState(false);
  // When true, replaces the message thread with an inline Cal.com booking iframe.
  const [showBooking, setShowBooking] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (sessionId) {
      window.localStorage.setItem(STATE_KEY, open ? "open" : "closed");
    }
  }, [open, sessionId]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages.length, busy]);

  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || busy || !sessionId) return;
      const userMsg: Message = {
        id: `u-${Date.now()}`,
        role: "user",
        content: trimmed,
      };
      setMessages((m) => [...m, userMsg]);
      setDraft("");
      setBusy(true);
      try {
        const res = await fetch("/api/chatbot/message", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            sessionId,
            scope: "site_chatbot",
            message: trimmed,
            visitor,
            sourceUrl: typeof window !== "undefined" ? window.location.href : undefined,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setMessages((m) => [
            ...m,
            {
              id: `e-${Date.now()}`,
              role: "assistant",
              content: "Опа — нещо не се получи. Опитай след малко или ми пиши на emmgivailopetev38@gmail.com",
            },
          ]);
          return;
        }
        setMessages((m) => [
          ...m,
          { id: `a-${Date.now()}`, role: "assistant", content: data.reply },
        ]);
        setSuggestions(Array.isArray(data.suggestions) ? data.suggestions : []);

        if (data.action === "open_booking") {
          // Inline embed instead of full-page nav — keeps the conversation context.
          setTimeout(() => setShowBooking(true), 600);
        } else if (data.action === "open_contact_form") {
          setShowContactForm(true);
        } else if (Array.isArray(data.collect) && data.collect.length > 0 && !visitor.email) {
          setShowContactForm(true);
        }
      } catch {
        setMessages((m) => [
          ...m,
          {
            id: `e-${Date.now()}`,
            role: "assistant",
            content: "Грешка във връзката. Опитай отново след малко.",
          },
        ]);
      } finally {
        setBusy(false);
      }
    },
    [busy, sessionId, visitor]
  );

  const handleSuggest = (s: string) => sendMessage(s);

  const handleSaveVisitor = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const next = {
      name: String(fd.get("name") ?? "").trim() || undefined,
      email: String(fd.get("email") ?? "").trim() || undefined,
      phone: String(fd.get("phone") ?? "").trim() || undefined,
    };
    setVisitor(next);
    window.localStorage.setItem(VISITOR_KEY, JSON.stringify(next));
    setShowContactForm(false);
    if (next.email) {
      setMessages((m) => [
        ...m,
        {
          id: `s-${Date.now()}`,
          role: "assistant",
          content: `Благодаря, ${next.name ?? "и"}! Записах те${
            next.email ? ` на ${next.email}` : ""
          }. Ще ти изпратя резюме на разговора и ще се свържем за безплатна консултация.`,
        },
      ]);
    }
  };

  return (
    <>
      {/* Toggle button */}
      <button
        type="button"
        aria-label={open ? "Затвори чата" : "Отвори чата"}
        onClick={() => setOpen((v) => !v)}
        className="fixed bottom-[88px] right-5 z-[60] md:bottom-5 flex h-14 w-14 items-center justify-center rounded-full border border-[#0f4d2a] bg-[#17693a] text-2xl text-white transition hover:bg-[#0f4d2a]"
      >
        {open ? <X aria-hidden className="h-6 w-6" /> : <MessageCircle aria-hidden className="h-6 w-6" />}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            key="widget"
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.96 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="fixed bottom-24 right-5 z-[60] flex h-[min(620px,80vh)] w-[min(380px,calc(100vw-2.5rem))] flex-col overflow-hidden rounded-2xl border border-[var(--color-border-default)] bg-white"
          >
            {/* Header */}
            <div className="flex items-center gap-3 border-b border-[#cfe5d3] bg-[#f0f7f1] px-4 py-3">
              <div className="relative flex h-9 w-9 items-center justify-center rounded-full bg-[#17693a] text-base font-bold text-white">
                AI
                <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[var(--color-bg-deep)] bg-[#17693a]" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-[var(--color-text-primary)]">
                  ProMarketing асистент
                </p>
                <p className="text-[10px] font-mono uppercase tracking-wider text-[#17693a]">
                  {showBooking ? "избери удобен час" : "на линия · отговаря за секунди"}
                </p>
              </div>
              {showBooking && (
                <button
                  type="button"
                  onClick={() => setShowBooking(false)}
                  className="rounded-md border border-[#cfe5d3] px-2 py-1 text-[10px] font-mono uppercase tracking-wider text-[var(--color-text-tertiary)] transition hover:bg-[#f0f7f1] hover:text-[var(--color-text-primary)]"
                  aria-label="Назад към разговора"
                >
                  ← чат
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Затвори"
                className="rounded-full p-1.5 text-[var(--color-text-tertiary)] transition hover:bg-[#f0f7f1] hover:text-[var(--color-text-primary)]"
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M4 4l8 8M4 12l8-8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                </svg>
              </button>
            </div>

            {/* Cal.com booking embed — replaces chat thread when active */}
            {showBooking ? (
              <div className="flex-1 overflow-hidden bg-white">
                <iframe
                  src={`https://cal.com/${process.env.NEXT_PUBLIC_CAL_USERNAME ?? "ivailo-petev-h8t28v"}/${process.env.NEXT_PUBLIC_CAL_EVENT_SLUG ?? "consultation"}?embed=true&theme=light&hideEventTypeDetails=false&layout=month_view`}
                  title="Запази час за консултация"
                  className="h-full w-full border-0"
                  loading="lazy"
                  allow="camera; microphone; fullscreen"
                />
              </div>
            ) : (
            <>
            <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed ${
                      m.role === "user"
                        ? "rounded-br-md bg-[#17693a] text-white"
                        : "rounded-bl-md bg-[#f0f7f1] text-[var(--color-text-primary)]"
                    }`}
                  >
                    {m.content}
                  </div>
                </div>
              ))}
              {busy && (
                <div className="flex justify-start">
                  <div className="flex gap-1 rounded-2xl rounded-bl-md bg-[#f0f7f1] px-3.5 py-3">
                    {[0, 1, 2].map((i) => (
                      <span
                        key={i}
                        className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#17693a]"
                        style={{ animationDelay: `${i * 0.15}s` }}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Contact form modal */}
            <AnimatePresence>
              {showContactForm && (
                <motion.form
                  key="contact"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  onSubmit={handleSaveVisitor}
                  className="space-y-2 border-t border-[#cfe5d3] bg-white p-3"
                >
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--color-accent-cyan)]">
                    Кратки данни — за да ти изпратя оферта
                  </p>
                  <input
                    name="name"
                    placeholder="Име"
                    defaultValue={visitor.name ?? ""}
                    className="w-full rounded-md border border-[#cfe5d3] bg-white px-3 py-2 text-sm outline-none focus:border-[#17693a]"
                  />
                  <input
                    name="email"
                    type="email"
                    placeholder="Имейл *"
                    required
                    defaultValue={visitor.email ?? ""}
                    className="w-full rounded-md border border-[#cfe5d3] bg-white px-3 py-2 text-sm outline-none focus:border-[#17693a]"
                  />
                  <input
                    name="phone"
                    placeholder="Телефон (по желание)"
                    defaultValue={visitor.phone ?? ""}
                    className="w-full rounded-md border border-[#cfe5d3] bg-white px-3 py-2 text-sm outline-none focus:border-[#17693a]"
                  />
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="flex-1 rounded-md bg-[#e3122a] px-3 py-2 text-sm font-semibold text-white transition hover:bg-[#b90d20]"
                    >
                      Запази
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowContactForm(false)}
                      className="rounded-md border border-[#cfe5d3] px-3 py-2 text-sm text-[var(--color-text-tertiary)] transition hover:text-[var(--color-text-primary)]"
                    >
                      Не сега
                    </button>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>

            {/* Suggestions */}
            {suggestions.length > 0 && !busy && (
              <div className="flex flex-wrap gap-1.5 border-t border-[#cfe5d3] bg-white px-3 py-2">
                {suggestions.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => handleSuggest(s)}
                    className="rounded-full border border-[#cfe5d3] bg-white px-2.5 py-1 text-[12px] text-[#0f4d2a] transition hover:bg-[#f0f7f1]"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}

            {/* Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage(draft);
              }}
              className="flex items-center gap-2 border-t border-[#cfe5d3] bg-white p-3"
            >
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Напиши съобщение..."
                className="flex-1 rounded-md border border-[#cfe5d3] bg-white px-3 py-2 text-sm outline-none focus:border-[#17693a]"
                disabled={busy}
                maxLength={4000}
              />
              <button
                type="submit"
                disabled={busy || draft.trim().length === 0}
                className="rounded-md bg-[#e3122a] px-3 py-2 text-sm font-semibold text-white transition hover:bg-[#b90d20] disabled:opacity-40"
              >
                →
              </button>
            </form>
            </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
