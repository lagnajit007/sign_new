"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, type Transition, type Variants } from "motion/react";
import { useSignIn, useSignUp } from "@clerk/nextjs";
import { Button } from "@/components/arc/button/button";
import { Input } from "@/components/arc/input/input";
import { OtpInput } from "@/components/arc/otp-input/otp-input";
import { PasswordField } from "@/components/arc/password-field/password-field";
import { motionTokens } from "@/components/arc/lib/motion-tokens";
import { readClerkError } from "./fields";
import { PROVIDERS, useOAuth } from "./OAuthButtons";
import styles from "./AuthCard.module.css";

/**
 * Sign-in and sign-up card, adapted from Arc's free sign-up block
 * (components/arc/blocks/signup-form) and wired to Clerk: Google and LinkedIn,
 * email and password, then an emailed 6-digit code where Clerk needs one.
 */

type Mode = "sign-in" | "sign-up";
type Step = "form" | "code";
type Field = "name" | "email" | "password" | "code";
type Errors = Partial<Record<Field | "form", string>>;
type StepCustom = { direction: number; reduce: boolean };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function localErrors(mode: Mode, step: Step, v: { name: string; email: string; password: string; code: string }): Errors {
  if (step === "code") {
    return {
      code: v.code.length < 6 ? "Enter all 6 digits." : "",
      password: mode === "sign-in" && v.password.length < 8 ? "Use at least 8 characters." : "",
    };
  }
  return {
    name: mode === "sign-up" && v.name.trim().length < 2 ? "Enter your name." : "",
    email: !EMAIL.test(v.email.trim()) ? "Enter a full address, like you@example.com." : "",
    password: mode === "sign-up" ? (v.password.length < 8 ? "Use at least 8 characters." : "") : !v.password ? "Enter your password." : "",
  };
}

function passwordScore(password: string) {
  if (!password) return 0;
  return [password.length >= 8, password.length >= 12, /[a-z]/.test(password) && /[A-Z]/.test(password), /\d|[^\w\s]/.test(password)].filter(Boolean).length;
}
const strengthLabel = ["", "Weak", "Fair", "Good", "Strong"];

/** Steps cross over sideways out of a small blur; going back, they return from the other side. */
const stepMotion: Variants = {
  enter: ({ direction, reduce }: StepCustom) => (reduce ? { opacity: 0 } : { opacity: 0, x: direction * 24, filter: `blur(${motionTokens.blur.soft}px)` }),
  center: ({ reduce }: StepCustom) => ({
    opacity: 1,
    x: 0,
    filter: "blur(0px)",
    transition: reduce
      ? { duration: motionTokens.duration.instant }
      : { x: motionTokens.spring.smooth, opacity: { duration: motionTokens.duration.standard, ease: motionTokens.ease.enter, delay: 0.05 }, filter: { duration: motionTokens.duration.standard, ease: motionTokens.ease.enter } },
  }),
  exit: ({ direction, reduce }: StepCustom) =>
    reduce
      ? { opacity: 0, transition: { duration: 0 } }
      : { opacity: 0, x: direction * -16, filter: `blur(${motionTokens.blur.soft}px)`, transition: { x: motionTokens.spring.smooth, opacity: { duration: motionTokens.duration.exit, ease: motionTokens.ease.standard }, filter: { duration: motionTokens.duration.exit } } },
};
const swap = (reduce: boolean) => ({
  initial: reduce ? { opacity: 0 } : { opacity: 0, y: 6, filter: `blur(${motionTokens.blur.soft}px)` },
  animate: { opacity: 1, y: 0, filter: "blur(0px)" },
  exit: reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: -4, filter: `blur(${motionTokens.blur.subtle}px)`, transition: { duration: motionTokens.duration.fast } },
  transition: (reduce ? { duration: motionTokens.duration.instant } : { duration: motionTokens.duration.standard, ease: motionTokens.ease.enter }) as Transition,
});

/** The card follows its content on a spring only while the step changes; otherwise it stays auto, so field messages open without lag. */
function useStepHeight(step: Step, reduce: boolean) {
  const track = useRef<HTMLDivElement>(null);
  const height = useMotionValue<number | "auto">("auto");
  const measured = useRef(0);
  const gliding = useRef(false);
  const lastStep = useRef(step);
  const glide = useCallback(
    (to: number) => {
      gliding.current = true;
      animate(height, to, { ...motionTokens.spring.smooth, onComplete: () => { gliding.current = false; height.jump("auto"); } });
    },
    [height],
  );
  useEffect(() => {
    const node = track.current;
    if (!node || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      measured.current = entry.borderBoxSize?.[0]?.blockSize ?? node.offsetHeight;
      if (gliding.current) glide(measured.current);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [glide]);
  useLayoutEffect(() => {
    if (lastStep.current === step) return;
    lastStep.current = step;
    const current = height.get();
    const from = typeof current === "number" ? current : measured.current;
    const to = track.current?.offsetHeight ?? 0;
    if (reduce || !from || !to) { gliding.current = false; height.jump("auto"); return; }
    if (current === "auto") height.jump(from);
    glide(to);
  }, [step, reduce, height, glide]);
  return { track, height };
}

const COPY = {
  "sign-up": {
    title: "Create your account",
    lede: "Free to use. Start practising fingerspelling today.",
    sso: "Sign up with",
    submit: "Create account",
    legalVerb: "creating an account",
    switchText: "Have an account?",
    switchLabel: "Sign in",
    switchHref: "/sign-in",
  },
  "sign-in": {
    title: "Sign in to Sanjog",
    lede: "Pick up your practice where you left off.",
    sso: "Sign in with",
    submit: "Sign in",
    legalVerb: "continuing",
    switchText: "New here?",
    switchLabel: "Create an account",
    switchHref: "/sign-up",
  },
} as const;

export function AuthCard({ mode, redirectTo = "/dashboard" }: { mode: Mode; redirectTo?: string }) {
  const reduce = !!useReducedMotion();
  const router = useRouter();
  const { signIn, setActive: setActiveIn, isLoaded: inLoaded } = useSignIn();
  const { signUp, setActive: setActiveUp, isLoaded: upLoaded } = useSignUp();
  const oauth = useOAuth(mode, redirectTo);
  const copy = COPY[mode];
  const feedbackId = useId();

  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const codeHeading = useRef<HTMLHeadingElement>(null);

  const [step, setStep] = useState<Step>("form");
  const [direction, setDirection] = useState(1);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [server, setServer] = useState<Errors>({});
  const [cooldown, setCooldown] = useState(0);
  const [status, setStatus] = useState("");
  const { track, height } = useStepHeight(step, reduce);

  const loaded = inLoaded && upLoaded;
  const local = localErrors(mode, step, { name, email, password, code });
  const shown = (f: Field) => server[f] || (touched[f] || submitted ? local[f] ?? "" : "");
  const custom: StepCustom = { direction, reduce };
  // In sign-in the password is only "new" on the reset step.
  const choosingPassword = mode === "sign-up" || step === "code";
  const score = passwordScore(password);
  const passwordError = shown("password");
  const feedback = passwordError
    ? { key: "error", text: passwordError }
    : password
      ? { key: `s${score}`, text: `${strengthLabel[Math.max(score, 1)]} password` }
      : { key: "hint", text: "Use 8 or more characters." };

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = window.setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(t);
  }, [cooldown]);
  useEffect(() => {
    if (step === "code") codeHeading.current?.focus();
  }, [step]);

  const touch = (f: Field) => setTouched((t) => ({ ...t, [f]: true }));
  const edit = (f: Field, set: React.Dispatch<React.SetStateAction<string>>) => (v: string) => {
    set(v);
    if (server[f] || server.form) setServer({});
  };

  const fail = (err: unknown, failed: string) => {
    const { field, message } = readClerkError(err);
    setServer(field ? { [field]: message } : { form: message });
    setStatus(failed);
    setBusy(false);
  };

  const finish = async (sessionId: string | null) => {
    setStatus("Signed in. Opening your dashboard");
    await (mode === "sign-in" ? setActiveIn : setActiveUp)?.({ session: sessionId });
    router.push(redirectTo);
  };

  const goTo = (next: Step, dir: number) => {
    setDirection(dir);
    setStep(next);
    setSubmitted(false);
    setTouched({});
    setServer({});
  };

  /** Validates the current step; focuses the first bad field and returns false if any. */
  const check = () => {
    setSubmitted(true);
    setServer({});
    const order: Field[] = step === "code" ? ["code", "password"] : ["name", "email", "password"];
    const bad = order.find((f) => local[f]);
    if (!bad) return true;
    ({ name: nameRef, email: emailRef, password: passwordRef, code: null } as const)[bad]?.current?.focus();
    return false;
  };

  const submitForm = async () => {
    if (!loaded || busy || !check()) return;
    setBusy(true);
    try {
      if (mode === "sign-up") {
        setStatus("Creating your account");
        const [firstName, ...rest] = name.trim().split(/\s+/);
        await signUp.create({ emailAddress: email.trim(), password, firstName, lastName: rest.join(" ") || undefined });
        await signUp.prepareEmailAddressVerification({ strategy: "email_code" });
        setBusy(false);
        setCooldown(30);
        setStatus(`Code sent to ${email.trim()}`);
        goTo("code", 1);
      } else {
        setStatus("Signing in");
        const res = await signIn.create({ identifier: email.trim(), password });
        if (res.status === "complete") return await finish(res.createdSessionId);
        setBusy(false);
        setServer({ form: "Your account needs an extra step we don't support yet. Use Google or LinkedIn, or contact us." });
      }
    } catch (err) {
      fail(err, mode === "sign-up" ? "Account not created" : "Not signed in");
    }
  };

  const verify = async (value = code) => {
    if (!loaded || busy) return;
    setBusy(true);
    setStatus(mode === "sign-up" ? "Checking your code" : "Resetting your password");
    try {
      if (mode === "sign-up") {
        const res = await signUp.attemptEmailAddressVerification({ code: value });
        if (res.status === "complete") return await finish(res.createdSessionId);
        const missing = res.missingFields?.join(", ");
        setServer({ form: missing ? `Your account still needs: ${missing}. Contact us and we'll sort it out.` : "That didn't finish. Try again." });
      } else {
        const res = await signIn.attemptFirstFactor({ strategy: "reset_password_email_code", code: value, password });
        if (res.status === "complete") return await finish(res.createdSessionId);
        setServer({ form: "That didn't finish. Try again." });
      }
      setBusy(false);
    } catch (err) {
      fail(err, "Code not accepted");
    }
  };

  const submitCode = () => {
    if (check()) void verify();
  };

  // Sign-up has nothing else on the code step, so it submits as soon as the sixth digit lands.
  const onCode = (value: string) => {
    edit("code", setCode)(value);
    if (mode === "sign-up" && value.length === 6) void verify(value);
  };

  const startReset = async () => {
    if (!loaded || busy) return;
    if (!EMAIL.test(email.trim())) {
      setServer({ email: "Enter your email first, then choose Forgot password." });
      emailRef.current?.focus();
      return;
    }
    setBusy(true);
    setStatus("Sending a reset code");
    try {
      await signIn.create({ strategy: "reset_password_email_code", identifier: email.trim() });
      setBusy(false);
      setPassword("");
      setCode("");
      setCooldown(30);
      setStatus(`Code sent to ${email.trim()}`);
      goTo("code", 1);
    } catch (err) {
      fail(err, "Reset code not sent");
    }
  };

  const resend = async () => {
    if (!loaded || cooldown > 0 || busy) return;
    setServer({});
    try {
      if (mode === "sign-up") await signUp.prepareEmailAddressVerification({ strategy: "email_code" });
      else await signIn.create({ strategy: "reset_password_email_code", identifier: email.trim() });
      setCooldown(30);
      setStatus(`New code sent to ${email.trim()}`);
    } catch (err) {
      fail(err, "Code not sent");
    }
  };

  const back = () => {
    setCode("");
    if (mode === "sign-in") setPassword("");
    setStatus("");
    goTo("form", -1);
    window.setTimeout(() => emailRef.current?.focus(), 60);
  };

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (step === "form") void submitForm();
    else submitCode();
  };

  const formError = server.form ?? "";
  const errorRow = (
    <AnimatePresence initial={false}>
      {formError && (
        <motion.div
          key="error"
          className={styles.row}
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={reduce ? { duration: 0 } : { height: motionTokens.spring.smooth, opacity: { duration: motionTokens.duration.fast } }}
        >
          <p className={styles.submitError} role="alert">
            {formError}
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  );

  const passwordInput = (label: string) => (
    <div className={styles.passwordGroup}>
      <PasswordField
        ref={passwordRef}
        label={label}
        name="password"
        autoComplete={choosingPassword ? "new-password" : "current-password"}
        value={password}
        onChange={(e) => edit("password", setPassword)(e.target.value)}
        onBlur={() => { if (password) touch("password"); }}
        aria-invalid={passwordError ? true : undefined}
        aria-describedby={feedbackId}
        readOnly={busy}
      />
      {choosingPassword ? (
        <div className={styles.feedback}>
          <span id={feedbackId} className={styles.feedbackText} data-error={passwordError ? true : undefined} role={passwordError ? "alert" : undefined}>
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span key={feedback.key} {...swap(reduce)}>
                {feedback.text}
              </motion.span>
            </AnimatePresence>
          </span>
          <span className={styles.meter} data-level={score} aria-hidden="true">
            {[1, 2, 3, 4].map((bar) => (
              <span key={bar} data-on={bar <= score || undefined} />
            ))}
          </span>
        </div>
      ) : (
        passwordError && (
          <p id={feedbackId} className={styles.feedback} role="alert">
            <span className={styles.feedbackText} data-error>
              {passwordError}
            </span>
          </p>
        )
      )}
    </div>
  );

  return (
    <section className={styles.block} aria-label={copy.title}>
      <motion.div className={styles.viewport} style={{ height }}>
        <div ref={track} className={styles.track}>
          <AnimatePresence mode="popLayout" initial={false} custom={custom}>
            {step === "form" ? (
              <motion.div key="form" className={styles.step} custom={custom} variants={stepMotion} initial="enter" animate="center" exit="exit">
                <div className={styles.heading}>
                  <h1>{copy.title}</h1>
                  <p>{copy.lede}</p>
                </div>
                <div className={styles.sso} role="group" aria-label={copy.sso}>
                  {PROVIDERS.map(({ strategy, label, Mark }) => (
                    <Button
                      key={strategy}
                      type="button"
                      variant="secondary"
                      className={styles.ssoButton}
                      aria-label={`${copy.sso} ${label}`}
                      loading={oauth.busy === strategy}
                      aria-disabled={(!!oauth.busy && oauth.busy !== strategy) || busy || undefined}
                      onClick={() => {
                        if (busy) return;
                        setStatus(`Opening ${label}`);
                        void oauth.go(strategy);
                      }}
                    >
                      <Mark className={styles.providerMark} />
                      {label}
                    </Button>
                  ))}
                </div>
                <div className={styles.divider}>or</div>
                <form onSubmit={onSubmit} noValidate className={styles.form}>
                  {mode === "sign-up" && (
                    <Input
                      ref={nameRef}
                      label="Name"
                      name="name"
                      autoComplete="name"
                      placeholder="Priya Nair"
                      value={name}
                      onChange={(e) => edit("name", setName)(e.target.value)}
                      onBlur={() => { if (name) touch("name"); }}
                      error={shown("name")}
                      readOnly={busy}
                    />
                  )}
                  <Input
                    ref={emailRef}
                    label="Email"
                    name="email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    autoCapitalize="none"
                    spellCheck={false}
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => edit("email", setEmail)(e.target.value)}
                    onBlur={() => { if (email) touch("email"); }}
                    error={shown("email")}
                    readOnly={busy}
                  />
                  {passwordInput("Password")}
                  {mode === "sign-in" && (
                    <button type="button" className={`${styles.textButton} ${styles.forgot}`} onClick={() => void startReset()} disabled={busy}>
                      Forgot password?
                    </button>
                  )}
                  {/* Clerk's bot protection renders its challenge here when needed. */}
                  {mode === "sign-up" && <div id="clerk-captcha" />}
                  {errorRow}
                  <Button className={`${styles.wide} ${styles.cta}`} type="submit" loading={busy}>
                    {copy.submit}
                  </Button>
                </form>
                <p className={styles.legal}>
                  By {copy.legalVerb} you agree to the{" "}
                  <Link href="/terms" className={styles.textLink}>
                    Terms
                  </Link>{" "}
                  and{" "}
                  <Link href="/privacy" className={styles.textLink}>
                    Privacy policy
                  </Link>
                  .
                </p>
              </motion.div>
            ) : (
              <motion.div key="code" className={styles.step} custom={custom} variants={stepMotion} initial="enter" animate="center" exit="exit">
                <div className={styles.heading}>
                  <h1 ref={codeHeading} tabIndex={-1}>
                    {mode === "sign-up" ? "Check your email" : "Reset your password"}
                  </h1>
                  <p>
                    We sent a 6-digit code to <span className={styles.address}>{email.trim()}</span>.{" "}
                    {mode === "sign-up" ? "Enter it to finish creating your account." : "Enter it and choose a new password."}
                  </p>
                </div>
                <form onSubmit={onSubmit} noValidate className={styles.form}>
                  <OtpInput label="Verification code" value={code} onChange={onCode} error={shown("code")} disabled={busy} autoFocus />
                  {mode === "sign-in" && passwordInput("New password")}
                  {errorRow}
                  <Button className={`${styles.wide} ${styles.cta}`} type="submit" loading={busy}>
                    {mode === "sign-up" ? "Verify and continue" : "Reset password and sign in"}
                  </Button>
                  <div className={styles.actions}>
                    <button type="button" className={styles.textButton} onClick={back} disabled={busy}>
                      {mode === "sign-up" ? "Change email" : "Back to sign in"}
                    </button>
                    <button type="button" className={styles.textButton} onClick={() => void resend()} disabled={cooldown > 0 || busy}>
                      {cooldown > 0 ? `Resend code in ${cooldown}s` : "Resend code"}
                    </button>
                  </div>
                </form>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      <footer className={styles.footer}>
        <p className={styles.srOnly} role="status" aria-live="polite">
          {status}
        </p>
        <span className={styles.status} aria-hidden="true">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span key={status} {...swap(reduce)}>
              {status}
            </motion.span>
          </AnimatePresence>
        </span>
        <span className={styles.switch}>
          {copy.switchText}{" "}
          <Link href={copy.switchHref} className={styles.textLink}>
            {copy.switchLabel}
          </Link>
        </span>
      </footer>
    </section>
  );
}
