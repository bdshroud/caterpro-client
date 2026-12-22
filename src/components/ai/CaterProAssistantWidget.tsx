"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  Bot,
  Loader2,
  Send,
  Sparkles,
  Users,
  X,
  ArrowRight,
  SlidersHorizontal,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { formatBdt, getSafeImageSrc } from "@/lib/utils";
import { aiApi, ApiClientError } from "@/services/api";
import type { AiPackageRecommendation } from "@/types";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  packages?: AiPackageRecommendation[];
  suggestedQuestions?: string[];
  error?: boolean;
  quotaFallback?: boolean;
}

const MAX_HISTORY_MESSAGES = 4;
const MAX_HISTORY_ITEM_CHARS = 500;
const MAX_INPUT_CHARS = 600;

const STARTER_PROMPTS = [
  "I'm organizing a birthday party for 80 guests with a budget of 40,000 BDT. Suggest a suitable package.",
  "What corporate lunch packages work for 40 people under 650 BDT per person?",
  "How does CaterPro's booking and pay-after-completion SSLCommerz payment work?",
];

export function CaterProAssistantWidget() {
  const [open, setOpen] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [input, setInput] = useState("");
  const [guestCount, setGuestCount] = useState("");
  const [budgetBdt, setBudgetBdt] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const msgCounterRef = useRef(0);

  const nextId = (prefix: string) => {
    msgCounterRef.current += 1;
    return `${prefix}-${msgCounterRef.current}`;
  };

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "Welcome to CaterPro Assistant. Share your event type, guest count, budget in BDT, or food preferences, and I will match you with verified catering packages directly from our live catalog.",
      suggestedQuestions: STARTER_PROMPTS,
    },
  ]);

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || isLoading) return;

    const userMsg: ChatMessage = {
      id: nextId("user"),
      role: "user",
      content: trimmed,
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput("");
    setIsLoading(true);

    try {
      const history = nextMessages
        .slice(0, -1)
        .filter((m) => m.id !== "welcome" && !m.error && !m.quotaFallback)
        .slice(-MAX_HISTORY_MESSAGES)
        .map((m) => ({
          role: m.role,
          content:
            m.content.length > MAX_HISTORY_ITEM_CHARS
              ? `${m.content.slice(0, MAX_HISTORY_ITEM_CHARS - 1)}…`
              : m.content,
        }));

      const res = await aiApi.chat({
        message: trimmed,
        history,
        preferences: {
          ...(guestCount ? { guestCount: Number(guestCount) } : {}),
          ...(budgetBdt ? { budgetBdt: Number(budgetBdt) } : {}),
          ...(eventDate ? { eventDate } : {}),
        },
      });

      setMessages((prev) => [
        ...prev,
        {
          id: nextId("assistant"),
          role: "assistant",
          content: res.data.reply,
          packages: res.data.recommendedPackages,
          suggestedQuestions: res.data.suggestedQuestions,
        },
      ]);
    } catch (err) {
      const isQuotaOrLimit =
        err instanceof ApiClientError &&
        (err.status === 429 ||
          err.code === "AI_QUOTA_EXCEEDED" ||
          err.code === "RATE_LIMIT_EXCEEDED");
      const errMessage =
        err instanceof ApiClientError
          ? err.message
          : "Unable to reach CaterPro Assistant right now. Please try again.";
      setMessages((prev) => [
        ...prev,
        {
          id: nextId(isQuotaOrLimit ? "quota" : "err"),
          role: "assistant",
          content: errMessage,
          error: !isQuotaOrLimit,
          quotaFallback: isQuotaOrLimit,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {open ? (
        <Card className="flex h-[560px] w-[calc(100vw-2.5rem)] max-w-[420px] flex-col overflow-hidden border-primary/25 shadow-2xl">
          <div className="flex items-center justify-between bg-primary px-4 py-3.5 text-primary-foreground">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-white">
                <Sparkles className="h-4 w-4" />
              </span>
              <div>
                <h3 className="font-display text-lg font-semibold leading-none">
                  CaterPro Assistant
                </h3>
                <p className="text-[11px] text-primary-foreground/75">
                  Powered by live catalog &amp; Gemini AI
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setShowFilters((v) => !v)}
                aria-label="Toggle event preference filters"
                className="h-8 w-8 text-primary-foreground hover:bg-white/15"
              >
                <SlidersHorizontal className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setOpen(false)}
                aria-label="Close CaterPro Assistant"
                className="h-8 w-8 text-primary-foreground hover:bg-white/15"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {showFilters ? (
            <div className="grid grid-cols-3 gap-2 border-b border-border bg-secondary/70 p-2.5">
              <Input
                type="number"
                min={1}
                placeholder="Guests"
                value={guestCount}
                onChange={(e) => setGuestCount(e.target.value)}
                className="h-8 text-xs"
                aria-label="Estimated guest count"
              />
              <Input
                type="number"
                min={1}
                placeholder="Budget BDT"
                value={budgetBdt}
                onChange={(e) => setBudgetBdt(e.target.value)}
                className="h-8 text-xs"
                aria-label="Budget in BDT"
              />
              <Input
                type="date"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="h-8 text-xs"
                aria-label="Preferred event date"
              />
            </div>
          ) : null}

          <div className="flex-1 space-y-4 overflow-y-auto bg-background p-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === "user" ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === "user"
                      ? "bg-primary text-primary-foreground rounded-br-sm"
                      : msg.quotaFallback
                        ? "border border-amber-200 bg-amber-50 text-amber-950 rounded-bl-sm dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100"
                        : msg.error
                          ? "border border-red-200 bg-red-50 text-destructive rounded-bl-sm dark:border-red-800 dark:bg-red-950/40"
                          : "border border-border bg-card text-foreground rounded-bl-sm shadow-xs"
                  }`}
                >
                  {msg.content}
                  {msg.quotaFallback || msg.error ? (
                    <Link
                      href="/packages"
                      className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-primary underline underline-offset-2 hover:text-accent"
                    >
                      Browse Live Packages
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  ) : null}
                </div>

                {msg.packages && msg.packages.length > 0 ? (
                  <div className="mt-2.5 w-full space-y-2">
                    {msg.packages.map((pkg) => (
                      <Link
                        key={pkg._id}
                        href={`/packages/${pkg.slug || pkg._id}`}
                        className="flex items-center gap-3 rounded-xl border border-border bg-card p-2.5 transition hover:border-primary/40 hover:bg-secondary/40"
                      >
                        <img
                          src={getSafeImageSrc(pkg.packageImages?.[0])}
                          alt={pkg.packageName}
                          className="h-12 w-14 shrink-0 rounded-lg object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-foreground">
                            {pkg.packageName}
                          </p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                            <span className="font-mono font-semibold text-primary">
                              {formatBdt(pkg.pricePerPerson)}/guest
                            </span>
                            <span className="inline-flex items-center gap-0.5">
                              <Users className="h-3 w-3" /> Min {pkg.minimumGuests}
                            </span>
                          </div>
                        </div>
                        <ArrowRight className="h-4 w-4 shrink-0 text-primary" />
                      </Link>
                    ))}
                  </div>
                ) : null}

                {msg.suggestedQuestions && msg.suggestedQuestions.length > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {msg.suggestedQuestions.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => void sendMessage(q)}
                        disabled={isLoading}
                        className="rounded-full border border-border bg-secondary/70 px-2.5 py-1 text-left text-[11px] font-medium text-primary transition hover:bg-secondary cursor-pointer"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            ))}

            {isLoading ? (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-secondary text-primary">
                  <Bot className="h-4 w-4" />
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                  Checking live packages...
                </span>
              </div>
            ) : null}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input);
            }}
            className="flex items-center gap-2 border-t border-border bg-card p-3"
          >
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about packages, guests, or budget..."
              disabled={isLoading}
              maxLength={MAX_INPUT_CHARS}
              className="h-10"
              aria-label="Message CaterPro Assistant"
            />
            <Button
              type="submit"
              size="icon"
              disabled={isLoading || !input.trim()}
              aria-label="Send message"
            >
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </Card>
      ) : (
        <Button
          type="button"
          onClick={() => setOpen(true)}
          size="lg"
          className="h-13 rounded-full px-5 shadow-xl"
        >
          <Sparkles className="h-4 w-4 text-accent" />
          <span>CaterPro Assistant</span>
        </Button>
      )}
    </div>
  );
}
