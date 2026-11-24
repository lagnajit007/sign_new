"use client"

import { useEffect, useState } from "react"
import { Camera, Trophy } from "lucide-react"
import { motion, useReducedMotion } from "motion/react"
import { HandMesh } from "@/components/art/hand-mesh"

/**
 * Loading and reward overlays for the practice screen. Quiet on purpose: the
 * hand skeleton is the one visual, numbers say what changed, and nothing loops
 * except a spinner while something is genuinely loading.
 */

const EASE_OUT = [0.22, 1, 0.36, 1] as const

function Spinner() {
  return <span aria-hidden className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent opacity-60" />
}

/** Hand tracking is downloading: the skeleton the tracker will look for, and a spinner. */
export function ModelInitLoader({ message = "Loading hand tracking" }: { message?: string }) {
  return (
    <div role="status" className="flex flex-col items-center gap-4 text-center">
      <HandMesh sign="B" className="h-24 w-auto text-fg-subtle" />
      <p className="flex items-center gap-2 text-sm text-fg-muted">
        <Spinner />
        {message}
      </p>
    </div>
  )
}

/** Waiting on the browser's camera permission prompt. */
export function CameraInitLoader({ message = "Waiting for camera access" }: { message?: string }) {
  return (
    <div role="status" className="flex flex-col items-center gap-3 text-center">
      <span className="grid size-12 place-items-center rounded-xl border border-white/15 text-zinc-300">
        <Camera className="size-5" strokeWidth={1.5} aria-hidden />
      </span>
      <p className="flex items-center gap-2 text-sm text-zinc-300">
        <Spinner />
        {message}
      </p>
    </div>
  )
}

/** Counts a number up once, for the XP a reward adds. */
function useCountUp(to: number, ms = 600) {
  const reduce = useReducedMotion()
  const [n, setN] = useState(reduce ? to : 0)
  useEffect(() => {
    if (reduce) return setN(to)
    const start = performance.now()
    let raf = 0
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / ms)
      setN(Math.round(to * (1 - Math.pow(1 - p, 3))))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [to, ms, reduce])
  return n
}

/** Shared dialog shell: dimmed backdrop, one panel that fades and rises a few pixels. */
function RewardDialog({ label, onDone, autoCloseMs, children }: { label: string; onDone?: () => void; autoCloseMs: number; children: React.ReactNode }) {
  const reduce = useReducedMotion()
  useEffect(() => {
    const t = setTimeout(() => onDone?.(), autoCloseMs)
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onDone?.()
    window.addEventListener("keydown", onKey)
    return () => {
      clearTimeout(t)
      window.removeEventListener("keydown", onKey)
    }
  }, [onDone, autoCloseMs])

  return (
    <div className="fixed inset-0 z-[100] grid place-items-center bg-black/50 p-4" onClick={onDone}>
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={label}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xs rounded-2xl border border-line bg-panel p-6 text-center shadow-[0_16px_40px_-16px_rgb(0_0_0/0.35)]"
        initial={reduce ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, ease: EASE_OUT }}
      >
        {children}
        <button
          type="button"
          onClick={onDone}
          autoFocus
          className="mt-6 h-10 w-full rounded-lg bg-brand text-sm font-medium text-brand-fg transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          Continue
        </button>
      </motion.div>
    </div>
  )
}

export function AchievementCelebration({ name, xp, onDone }: { name: string; xp: number; onDone?: () => void }) {
  const shown = useCountUp(xp)
  return (
    <RewardDialog label={`Achievement: ${name}`} onDone={onDone} autoCloseMs={4000}>
      <span className="mx-auto grid size-12 place-items-center rounded-xl bg-brand-tint text-brand">
        <Trophy className="size-5" strokeWidth={1.5} aria-hidden />
      </span>
      <p className="mt-4 text-sm text-fg-muted">Achievement earned</p>
      <h2 className="mt-1 text-xl font-medium text-fg">{name}</h2>
      {xp > 0 && <p className="mt-2 text-sm tabular-nums text-fg-muted">+{shown} XP</p>}
    </RewardDialog>
  )
}

export function LevelUpCelebration({ newLevel, onDone }: { newLevel: number; onDone?: () => void }) {
  return (
    <RewardDialog label={`Level ${newLevel}`} onDone={onDone} autoCloseMs={4000}>
      <HandMesh sign="L" className="mx-auto h-20 w-auto" />
      <p className="mt-4 text-sm text-fg-muted">You reached</p>
      <h2 className="mt-1 text-3xl font-medium tabular-nums text-fg">Level {newLevel}</h2>
    </RewardDialog>
  )
}

/** In-page note for XP without an achievement or level change. */
export function XPToast({ xp, onDone }: { xp: number; onDone?: () => void }) {
  const reduce = useReducedMotion()
  useEffect(() => {
    const t = setTimeout(() => onDone?.(), 3000)
    return () => clearTimeout(t)
  }, [onDone])

  return (
    <motion.div
      role="status"
      className="fixed bottom-6 right-6 z-50 rounded-xl border border-line bg-panel px-4 py-3 text-sm shadow-[0_8px_24px_-12px_rgb(0_0_0/0.3)]"
      initial={reduce ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: EASE_OUT }}
    >
      <span className="font-medium tabular-nums text-fg">+{xp} XP</span>
    </motion.div>
  )
}
