"use client";

import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, Check, Loader2 } from "lucide-react";
import { Input } from "@/components/arc/input/input";
import { Textarea } from "@/components/arc/textarea/textarea";
import { CONTACT_EMAIL, CONTACT_LIMITS, CONTACT_TOPICS, validateContact } from "@/lib/contact";
import type { ContactTopic } from "@/lib/contact";

type Status = { kind: "idle" } | { kind: "sending" } | { kind: "sent"; name: string } | { kind: "failed"; message: string };

/** Name, email, a topic and a message. Sends to /api/contact; if mail isn't set up it points to the address instead. */
export function ContactForm() {
  const reduce = useReducedMotion();
  const startedAt = useRef(Date.now());
  const [topic, setTopic] = useState<ContactTopic>("Feedback");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [length, setLength] = useState(0);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const payload = {
      name: String(data.get("name") ?? ""),
      email: String(data.get("email") ?? ""),
      message: String(data.get("message") ?? ""),
      topic,
      website: String(data.get("website") ?? ""),
      elapsed: Date.now() - startedAt.current,
    };
    const check = validateContact(payload);
    if (!check.ok) {
      setErrors(check.errors);
      return;
    }
    setErrors({});
    setStatus({ kind: "sending" });
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string; fields?: Record<string, string> };
      if (res.ok) {
        setStatus({ kind: "sent", name: check.value.name.split(" ")[0] });
        return;
      }
      if (json.fields) setErrors(json.fields);
      setStatus({ kind: "failed", message: json.error ?? "We couldn’t send your message." });
    } catch {
      setStatus({ kind: "failed", message: "You seem to be offline." });
    }
  }

  const busy = status.kind === "sending";

  return (
    <AnimatePresence mode="wait" initial={false}>
      {status.kind === "sent" ? (
        <motion.div
          key="sent"
          role="status"
          initial={reduce ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="flex min-h-[420px] flex-col items-start justify-center"
        >
          <span className="grid size-10 place-items-center rounded-full bg-[#f3f0ff] text-[#5b35f0]">
            <Check size={20} strokeWidth={2} aria-hidden />
          </span>
          <h2 className="mt-5 text-[22px] font-medium tracking-tight text-fg">Thanks, {status.name}.</h2>
          <p className="mt-2 max-w-sm text-[15px] leading-relaxed text-fg-muted">
            Your message is on its way. We read everything and usually reply within a few days.
          </p>
          <button
            type="button"
            onClick={() => {
              startedAt.current = Date.now();
              setLength(0);
              setStatus({ kind: "idle" });
            }}
            className="mk-link mt-6 underline"
          >
            Send another message
          </button>
        </motion.div>
      ) : (
        <motion.form
          key="form"
          noValidate
          onSubmit={onSubmit}
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          className="space-y-6"
          aria-describedby={status.kind === "failed" ? "contact-failed" : undefined}
        >
          <h2 className="text-[17px] font-medium text-fg">Tell us how we can help</h2>

          <div className="grid gap-6 sm:grid-cols-2">
            <Input name="name" label="Name" placeholder="Your name" autoComplete="name" maxLength={CONTACT_LIMITS.name} error={errors.name} disabled={busy} />
            <Input name="email" type="email" label="Email" placeholder="you@example.com" autoComplete="email" maxLength={CONTACT_LIMITS.email} error={errors.email} disabled={busy} />
          </div>

          <fieldset>
            <legend className="text-[14px] font-medium text-fg">Topic</legend>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {CONTACT_TOPICS.map((t) => (
                <label
                  key={t}
                  className="cursor-pointer rounded-full border border-line px-3.5 py-1.5 text-[14px] text-fg-muted transition-colors hover:text-fg has-[:checked]:border-[#7c5cff] has-[:checked]:bg-[#f3f0ff] has-[:checked]:text-[#4b28dc] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[#7c5cff]/40"
                >
                  <input type="radio" name="topic" value={t} checked={topic === t} onChange={() => setTopic(t)} className="sr-only" disabled={busy} />
                  {t}
                </label>
              ))}
            </div>
          </fieldset>

          <Textarea
            name="message"
            label="Message"
            rows={6}
            placeholder={topic === "Bug report" ? "What happened, and what did you expect? Your browser and device help too." : "What’s on your mind?"}
            maxLength={CONTACT_LIMITS.message}
            onChange={(e) => setLength(e.target.value.length)}
            description={length > CONTACT_LIMITS.message * 0.8 ? `${CONTACT_LIMITS.message - length} characters left` : undefined}
            error={errors.message}
            disabled={busy}
          />

          {/* Hidden from people; bots that fill every field give themselves away. */}
          <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
            <label>
              Website
              <input type="text" name="website" tabIndex={-1} autoComplete="off" />
            </label>
          </div>

          {status.kind === "failed" && (
            <p id="contact-failed" role="alert" className="rounded-lg border border-[#f3d2d2] bg-[#fdf5f5] px-4 py-3 text-[14px] leading-relaxed text-[#8a2a2a]">
              {status.message} You can also email{" "}
              <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium underline underline-offset-2">
                {CONTACT_EMAIL}
              </a>
              .
            </p>
          )}

          <div className="flex flex-col-reverse items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[13px] text-fg-subtle">We only use your email to reply.</p>
            <button type="submit" disabled={busy} className="mk-btn-primary disabled:opacity-70" aria-busy={busy}>
              {busy ? <Loader2 size={16} className="animate-spin" aria-hidden /> : null}
              {busy ? "Sending…" : "Send message"}
              {!busy && <ArrowRight size={16} aria-hidden />}
            </button>
          </div>
        </motion.form>
      )}
    </AnimatePresence>
  );
}
