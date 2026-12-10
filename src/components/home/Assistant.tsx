import { useEffect, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Bot, Eye, MessageCircle, Send, ShieldCheck, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Eyebrow } from "@/components/site/Section";
import { useT } from "@/hooks/use-prefs";
import { useSessionUser } from "@/hooks/use-session";
import { askAssistant } from "@/lib/assistant.functions";
import { msg } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface Message {
  role: "user" | "assistant";
  content: string;
}

const SUGGESTIONS = [
  msg("How do I open an account?"),
  msg("What are the fees?"),
  msg("Do I need a PIN to send money?"),
  msg("How do I request a card?"),
];

const GREETING = msg(
  "Hello! I'm the Crownwealth assistant. Ask me about accounts, fees, cards or how things work.",
);

export function Assistant() {
  const ask = useServerFn(askAssistant);
  const t = useT();
  const signedIn = useSessionUser() !== null;
  const [messages, setMessages] = useState<Message[]>([{ role: "assistant", content: GREETING }]);
  const [draft, setDraft] = useState("");
  const [speak, setSpeak] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  const mutation = useMutation({
    mutationFn: (question: string) => ask({ data: { message: question } }),
    onSuccess: (res) => {
      const content =
        res.reply ?? (res.error ? t(res.error) : t("Something went wrong. Please try again."));
      setMessages((m) => [...m, { role: "assistant", content }]);
      if (speak && res.reply && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(new SpeechSynthesisUtterance(res.reply));
      }
    },
    onError: () =>
      setMessages((m) => [
        ...m,
        { role: "assistant", content: t("I couldn't reach the assistant. Please try again.") },
      ]),
  });

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, mutation.isPending]);

  function send(text: string) {
    const content = text.trim().slice(0, 1000);
    if (!content || mutation.isPending) return;
    const next: Message[] = [...messages, { role: "user", content }];
    setMessages(next);
    setDraft("");
    mutation.mutate(content);
  }

  return (
    <section id="assistant" className="bg-navy py-20 text-navy-foreground">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 lg:grid-cols-2">
        <div className="reveal">
          <Eyebrow className="bg-navy-soft text-navy-foreground">
            {t("AI banking assistant")}
          </Eyebrow>
          <h2 className="mt-4 text-3xl font-extrabold sm:text-4xl">{t("Ask, or Just Call.")}</h2>
          <p className="mt-3 text-base leading-relaxed text-navy-foreground/75">
            {t(
              "Chat with the assistant for banking information, account guidance and answers to common questions — and have its replies read aloud if you prefer to listen.",
            )}
          </p>
          <ul className="mt-6 space-y-3 text-sm">
            {[
              { Icon: MessageCircle, text: t("Answers about accounts, fees, cards and support") },
              { Icon: Volume2, text: t("Spoken answers with one tap") },
              { Icon: Eye, text: t("It cannot see anyone's account or balance") },
              { Icon: ShieldCheck, text: t("It can never authorise a payment or transfer") },
            ].map(({ Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-navy-foreground/85">
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-navy-soft">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>

        <div className="reveal overflow-hidden rounded-3xl bg-card text-card-foreground shadow-elegant">
          <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 border-b border-border px-5 py-4">
            <span className="grid size-10 place-items-center rounded-full bg-brand text-primary-foreground">
              <Bot className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold">{t("Crownwealth Assistant")}</p>
              <p className="truncate text-xs text-muted-foreground">
                {t("General information only")}
              </p>
            </div>
            <Button
              variant="outline"
              size="icon"
              className="rounded-full"
              aria-pressed={speak}
              aria-label={speak ? t("Turn off spoken answers") : t("Read answers aloud")}
              onClick={() => {
                if (speak && "speechSynthesis" in window) window.speechSynthesis.cancel();
                setSpeak((v) => !v);
              }}
            >
              {speak ? <Volume2 /> : <VolumeX />}
            </Button>
          </div>
          <div
            ref={listRef}
            className="h-80 space-y-3 overflow-y-auto bg-secondary/60 px-5 py-4"
            aria-live="polite"
          >
            {messages.map((m, i) => (
              <div
                key={i}
                className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}
              >
                <p
                  className={cn(
                    "max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-soft",
                    m.role === "user"
                      ? "rounded-br-md bg-brand text-primary-foreground"
                      : "rounded-bl-md bg-card text-foreground",
                  )}
                >
                  {m.content === GREETING ? t(GREETING) : m.content}
                </p>
              </div>
            ))}
            {mutation.isPending ? (
              <p className="w-fit rounded-2xl rounded-bl-md bg-card px-4 py-2.5 text-sm text-muted-foreground shadow-soft">
                {t("Thinking…")}
              </p>
            ) : null}
          </div>
          {signedIn ? (
            <>
              <div className="flex flex-wrap gap-2 border-t border-border px-5 pt-3">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => send(t(s))}
                    className="rounded-full border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
                  >
                    {t(s)}
                  </button>
                ))}
              </div>
              <form
                className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 p-5 pt-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  send(draft);
                }}
              >
                <Input
                  aria-label={t("Your question")}
                  placeholder={t("Type your question…")}
                  value={draft}
                  maxLength={1000}
                  onChange={(e) => setDraft(e.target.value)}
                  className="h-11 rounded-full px-4"
                />
                <Button
                  type="submit"
                  size="icon"
                  aria-label={t("Send")}
                  disabled={mutation.isPending}
                  className="size-11 rounded-full bg-brand"
                >
                  <Send />
                </Button>
              </form>
            </>
          ) : (
            <div className="grid gap-3 border-t border-border p-5 text-center">
              <p className="text-sm text-muted-foreground">
                {t("Sign in to chat with the assistant.")}
              </p>
              <Button asChild className="h-11 rounded-full bg-brand">
                <Link to="/auth">{t("Sign in")}</Link>
              </Button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
