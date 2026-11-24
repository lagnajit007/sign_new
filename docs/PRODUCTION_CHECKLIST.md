# Sanjog production checklist

Updated 2026-11-19. ✅ done in code · 🧑 needs you · ⏳ still open

## P0: Blockers (the app didn't work)

- ✅ Camera allowed: `Permissions-Policy: camera=(self)` (`next.config.ts`)
- ✅ CSP allows the TF.js model hosts (tfhub/Kaggle/GCS) and Clerk's bot check (Cloudflare Turnstile)
- ✅ Letter predictions no longer return 500. The model's string labels are used directly (`backend/app.py`), with tests
- ✅ Landmarks normalised the same way as in training (divided by the video size, then the min subtracted)
- ✅ `/api/attempts` no longer crashes. Attempts are always saved, and XP only goes to signed results
- ✅ Migration drift fixed: the init migration is restored, and the changes now live in 2 new migrations
- ✅ `/about` is public. The sign-in redirect no longer depends on `NEXT_PUBLIC_APP_URL`
- ✅ The error boundary no longer disables server rendering for the whole app
- ✅ New Supabase project created, migrated and seeded (schema verified to match)

## P1: Auth, integrity, correctness

- ✅ XP can't be forged. Recognition runs inside the app: the browser sends hand-shape features, and `/api/attempts` runs the model itself, so the client never submits a verdict
- ✅ No separate recognition server. The trained model is exported to `src/lib/recognizer` (TypeScript matches sklearn within 1e-8 on 80 fixtures)
- ✅ XP, streak, achievement and challenge writes run in one transaction with atomic increments. Each reward pays out exactly once
- ✅ Per-user rate limit on attempts (20/min), backed by the database so it works on serverless
- ✅ Clerk webhook (`/api/webhooks/clerk`) handles create, update and delete. Lazy creation stays as a fallback
- ✅ A `UserSettings` row is created with each user. Before this, the leaderboard and feed excluded most people
- ✅ One privacy and demo filter (`src/lib/community.ts`) is shared by the API and the server-rendered dashboard
- ✅ Every API route returns JSON errors. Pages show an error state instead of a misleading empty state
- ✅ Duplicate username returns 409
- ✅ Reference Flask backend kept for experiments: letter-label fix, TensorFlow removed, patched dependencies, JSON errors, tests
- ✅ Instant in-browser feedback, no network calls per frame. Camera errors detected by `err.name`. Confident misses are logged, so "Needs practice" works
- ✅ `vercel-build` runs `prisma migrate deploy`
- 🧑 Add the Clerk webhook and its secret (DEPLOYMENT.md §2)
- 🧑 Set the Vercel env vars, then redeploy (DEPLOYMENT.md §3)
- 🧑 Shut down the old Railway service so it stops billing

## P2: No fake data

- ✅ Landing: removed "98% accurate", "+2,450 XP", "thousands of learners", the "~94%" claim and the fake "Watch Demo" button
- ✅ Landing: the "Camera feed placeholder" is replaced by an animated hand-landmark illustration, labelled "Illustration"
- ✅ Landing: placeholder team and stats sections deleted. Privacy FAQ now accurate (landmarks are sent, video is not)
- ✅ Random pass/fail "Letter A" lesson deleted. Every sign links to the real practice engine (`?set=&sign=`)
- ✅ Dashboard: no fake bell badge, no "~5 min remaining". The daily goal counts today only, and "signs mastered" is real
- ✅ Progress: the week/month/year control really queries the data. Weak signs shown, real `correct` field used
- ✅ Challenges are computed from real practice per UTC period, with a real time left. Achievements that couldn't be earned are removed
- ✅ Avatars are initials on a chosen colour (no repeated stock image). Unlock text that didn't match the logic is gone
- ✅ Settings only show options that actually work: theme, text size, reduced motion, privacy. Email and sound toggles are removed
- ✅ Catalog colours are stored as hex and rendered inline. Tailwind class strings in the database never generated CSS
- ✅ No sample accounts: the leaderboard and feed show real learners only. The landing page preview uses fixed example numbers, labelled as an example

## UI

- ✅ Tailwind v4, ObsidianUI Dashboard Shell (MIT): resizable sidebar, mobile drawer, grouped navigation, saved width
- ✅ Neutral token system (`bg-panel`, `text-fg`, `border-line` …) with one violet accent. Light, dark and system themes
- ✅ Rebuilt Overview, Lessons, Progress, Challenges, Achievements, Leaderboard (new, sortable), Activity, Profile and Settings
- ✅ The landing page is server-rendered, so there's no full-screen loader before content
- ✅ Signed-in screens checked in the browser, light and dark. Fixed pool timeouts, first-login race, duplicate button, dark logo, tab titles
- ✅ Landing page redesigned into 6 product-led sections with custom SVG art (Flame, HandMesh) and live recognition preview
- ✅ Design system & token consistency verified across landing and dashboard (frontend-design & design-auditor skills)
- ✅ Feature QA in browser: all 23 public, auth, protected redirect, and API security guard routes verified (100% pass)
- ✅ Practice screen redesigned: 100dvh desktop workspace (no scrollbars), 3-2-1-GO pre-practice countdown, hold stability state machine (0.8–1.2s), hand guide overlay, prominent reference illustration, contextual form tips, and single-attempt submission lock.

## P3: Hygiene

- ✅ Dead code removed: about 25 unused components and utilities, debug page, clear-session route, global preloader (it added a forced 1 s overlay)
- ✅ `.kilo/` gitignored. `.env.example` committed. Lint script fixed (0 errors). CI workflow added
- ✅ DEPLOYMENT.md rewritten for the free stack
- ✅ Unused dependencies removed (@emotion/*, @headlessui/react, @heroicons/react, chart.js, react-chartjs-2, @mediapipe/*, gsap, styled-components, framer-motion duplicate)
- ✅ **Sign reference images:** all 26 public-domain ASL letter SVGs added (numbers still show the digit) to `public/signs/` with provenance documented in `LICENSE.md`
- ⏳ Error monitoring (e.g. Sentry free tier) if you want to know about production errors
