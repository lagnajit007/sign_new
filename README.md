# Sanjog

Practise American Sign Language fingerspelling (A–Z, 0–9) in the browser with live webcam feedback.

## Overview

Sanjog is a free practice tool for learning the sign language alphabet and numbers. You make a sign in front of your webcam; MediaPipe tracks 21 points on your hand, and a small trained model names the sign with a confidence score. Progress, streaks, achievements and challenges are saved to your account. Video never leaves the browser: only 42 numbers describing the hand's shape are sent to the server, which re-runs the model before saving the result.

## Features

- **Practice with live feedback** for all 26 letters and the numbers 0–9; a sign counts as correct at 70% confidence or higher
- **Lessons** with reference handshapes and per-sign mastery
- **Progress analytics**: weekly, monthly and yearly comparisons, a 12-month activity heatmap, a 3D practice skyline and a mastery funnel
- **XP, levels and daily streaks**, with repeat XP for already-mastered signs rate-limited to discourage farming
- **Achievements and challenges** (daily, weekly, monthly and milestone), each challenge rewarded once per period
- **Leaderboards** (lifetime and weekly) and a **community feed** of correct signs
- **Profile** with a bio, pinned achievements, recent activity and an optional **public profile** at `/u/<username>`
- **Settings**: light/dark theme, text size, reduced motion, and privacy controls for the leaderboard and feed
- **Authentication** with email and password (email-code verification), Google or LinkedIn

## Tech Stack

| Area | Technology |
| --- | --- |
| Framework | Next.js 15 (App Router), React 18, TypeScript |
| UI | Tailwind CSS 4, Arc UI components (vendored in `src/components/arc`), Motion, Lenis, Lucide icons |
| Hand tracking | `@mediapipe/tasks-vision` Hand Landmarker, running in the browser |
| Recognition | A small MLP exported to JSON (`src/lib/recognizer`), run in the browser and again on the server |
| Auth | Clerk |
| Database | PostgreSQL on Supabase, via Prisma 6 |
| Hosting | Vercel |
| Model training (offline) | Python, scikit-learn (`backend/`) |

## Demo

Live site: **https://sanjog.vercel.app**

Practice needs a webcam and a recent desktop or mobile browser. The MediaPipe runtime is loaded from jsDelivr and the hand model from Google's model CDN on first use.

## Getting Started

### Prerequisites

- Node.js 22 (the version CI uses) and npm
- A [Clerk](https://clerk.com) application with Email, Google and LinkedIn sign-in enabled
- A PostgreSQL database; a free [Supabase](https://supabase.com) project works

### Setup

```bash
git clone https://github.com/lagnajit007/sign_new.git
cd sign_new
npm install                  # also runs `prisma generate`
cp .env.example .env.local   # fill in Clerk and database values
```

Create the schema and seed the achievement and challenge catalogs:

```bash
npm run db:deploy            # apply migrations (or `npm run db:migrate` while changing the schema)
npm run db:seed
```

Start the dev server:

```bash
npm run dev                  # http://localhost:3000
```

The seed only creates the achievement and challenge catalogs; no user accounts are created. A user row is created the first time someone signs in, and the Clerk webhook (see [Environment Variables](#environment-variables)) keeps names and emails in sync and removes deleted users.

## Project Structure

```
├── backend/                  # Offline model tooling (not deployed)
│   ├── export_model.py       # Exports model.p to src/lib/recognizer/model.json
│   └── models/model.p        # Trained scikit-learn classifier
├── docs/                     # Security review, environment and production notes
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts               # Achievement and challenge catalogs
├── public/                   # Static assets (logos, sign illustrations, OG image, team photos)
├── scripts/                  # Unit tests run with tsx
├── src/
│   ├── app/
│   │   ├── api/              # Route handlers (see API Overview)
│   │   ├── dashboard/        # Signed-in app: overview, lessons, practice, progress, etc.
│   │   ├── u/[username]/     # Public profiles
│   │   ├── about/, contact/, privacy/, terms/, cookies/
│   │   ├── sign-in/, sign-up/, sso-callback/
│   │   ├── robots.ts, sitemap.ts, icon.svg, apple-icon.tsx
│   │   └── layout.tsx, page.tsx
│   ├── components/
│   │   ├── arc/              # Vendored Arc UI components
│   │   ├── app/              # Dashboard building blocks
│   │   ├── auth/             # Sign-in / sign-up card
│   │   ├── landing/, about/  # Marketing pages
│   │   └── ...
│   ├── hooks/
│   ├── lib/
│   │   ├── recognizer/       # Model weights and inference
│   │   ├── gamification.ts   # XP, levels, streaks, achievement rules
│   │   ├── seo.ts            # Site URL and shared metadata
│   │   └── ...
│   └── middleware.ts         # Clerk auth and cross-site write protection
├── DEPLOYMENT.md
├── next.config.ts            # Security headers and CSP
└── prisma.config.ts
```

## Environment Variables

Copy `.env.example` to `.env.local` and fill in the values.

| Variable | Required | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Yes | Clerk publishable key |
| `CLERK_SECRET_KEY` | Yes | Clerk secret key |
| `CLERK_WEBHOOK_SIGNING_SECRET` | In production | Signing secret for the Clerk webhook at `/api/webhooks/clerk` (events: `user.created`, `user.updated`, `user.deleted`) |
| `DATABASE_URL` | Yes | Pooled Postgres connection used by the app (Supabase transaction pooler, port 6543) |
| `DIRECT_URL` | Yes | Direct or session connection used by migrations (port 5432) |
| `SANJOG_SCORING_ENABLED` | No | Set to `false` to pause XP, streaks, achievements and challenges while still saving practice. Defaults to on |
| `RESEND_API_KEY` | No | Sends contact form messages through [Resend](https://resend.com). Without it the form shows the email address instead |
| `CONTACT_TO_EMAIL` | No | Inbox for contact messages. Defaults to the address in `src/lib/contact.ts` |
| `CONTACT_FROM_EMAIL` | No | Sender once a domain is verified in Resend. Defaults to `onboarding@resend.dev`, which only delivers to the Resend account's own address |
| `NEXT_PUBLIC_SITE_URL` | No | Canonical site URL for metadata, Open Graph and the sitemap. Defaults to the Vercel production URL, then `https://sanjog.vercel.app` |

## API Overview

All routes return JSON. Routes marked *Session* require a signed-in Clerk session; write requests from another origin are rejected, and request bodies must be `application/json`.

| Route | Auth | Description |
| --- | --- | --- |
| `GET /api/me` | Session | Current user's profile and stats |
| `PATCH /api/me` | Session | Update name, username, bio, learning goal, timezone or avatar colour |
| `GET /api/me/activity` | Session | Latest mastered signs, achievements and completed challenges |
| `POST /api/attempts` | Session | Submit hand-shape features for a sign; the server recognises it and awards XP |
| `GET /api/attempts` | Session | Recent attempts, filterable by result, type and date |
| `GET /api/progress?range=week\|month\|year` | Session | Analytics for the progress page |
| `GET /api/achievements` | Session | Achievement catalog with the user's progress and pins |
| `PUT /api/achievements/pins` | Session | Pin up to 4 earned achievements |
| `GET /api/challenges` | Session | Challenge catalog with progress for the current period |
| `GET /api/leaderboard?scope=global\|weekly` | Session | Top learners by lifetime XP or XP earned in the last 7 days |
| `GET /api/community/feed` | Session | Recent correct signs from learners who share activity |
| `GET` / `PATCH /api/settings` | Session | Display and privacy preferences |
| `POST /api/contact` | Public | Contact form; emails the message through Resend (rate-limited, same-origin only) |
| `POST /api/webhooks/clerk` | Svix signature | Syncs Clerk users to the database |
| `GET /api/health` | Public | Liveness check (does not touch the database) |

## Deployment

The app is deployed on Vercel with a Supabase database and Clerk for auth. Vercel runs `npm run vercel-build`, which generates the Prisma client, applies pending migrations and builds the app. See [DEPLOYMENT.md](./DEPLOYMENT.md) for the full setup and [docs/security.md](./docs/security.md) for the security notes, including moving Clerk to a production instance.

## Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` / `npm start` | Production build and server |
| `npm run lint` / `npm run lint:fix` | ESLint over `src` |
| `npm run typecheck` | TypeScript check without emitting |
| `npm run test:model` | Check that the TypeScript recognizer matches the Python model |
| `npm run test:practice` | Practice-session state machine tests |
| `npm run test:analytics` | Progress analytics tests |
| `npm run test:security` | Redirect, XP-limit and profile rule tests |
| `npm run db:migrate` | Create and apply a migration in development |
| `npm run db:deploy` | Apply pending migrations |
| `npm run db:seed` | Seed achievement and challenge catalogs |
| `npm run db:studio` | Open Prisma Studio |
| `npm run export:model` | Re-export the model after retraining (requires Python and `backend/requirements.txt`) |
| `npm run clean` | Remove `.next` and `node_modules` |

## Contributing

Issues and pull requests are welcome. See [CONTRIBUTING.md](./CONTRIBUTING.md) for setup and checks, and [SECURITY.md](./SECURITY.md) to report a vulnerability privately.

## License

[MIT](./LICENSE)
