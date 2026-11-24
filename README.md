# Sanjog — Sign Language Learning Platform

Learn sign language with AI-powered real-time hand gesture recognition.

**Stack:** Next.js 15 / Clerk Auth / Supabase (Postgres) / Prisma / MediaPipe (in the browser) / Vercel

---

## Quick Start

```bash
npm install
cp .env.example .env.local   # fill in Clerk + Supabase keys
npm run dev                   # → http://localhost:3000
```

Sign recognition runs inside the app (`src/lib/recognizer`); there is no separate server.

---

## Project Structure

```
├── src/                      # Next.js frontend
│   ├── app/
│   │   ├── api/              # API routes (me, progress, attempts, etc.)
│   │   ├── dashboard/        # Protected dashboard pages
│   │   └── sign-in, sign-up, etc.
│   ├── components/           # Shared React components
│   ├── lib/                  # Prisma client, config, utils
│   └── middleware.ts         # Clerk auth middleware
├── backend/
│   ├── export_model.py       # Export retrained weights to src/lib/recognizer
│   └── models/               # Trained model (not deployed)
├── prisma/                   # Schema + migrations
├── docs/security.md          # Security review and residual risks
└── DEPLOYMENT.md             # Full deployment guide
```

---

## Environment Variables

See `.env.example` for the full list. Required:
- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` + `CLERK_SECRET_KEY` — from Clerk dashboard
- `DATABASE_URL` + `DIRECT_URL` — from Supabase project settings
- Sign recognition runs inside the app (`src/lib/recognizer`); no recognition server URL is needed

---

## API Routes

| Route | Auth | Description |
|-------|------|-------------|
| `GET` / `PATCH /api/me` | Required | Current user profile + stats / update profile |
| `GET /api/progress` | Required | Weekly activity, completion data |
| `POST /api/attempts` | Required | Log recognition attempt, award XP |
| `GET /api/challenges` | Required | Challenge catalog with progress |
| `GET /api/achievements` | Required | Achievement catalog with unlock state |
| `GET /api/leaderboard?scope=global|weekly` | Required | Ranked users |
| `GET /api/attempts` | Required | Your recent attempts (filterable) |
| `GET /api/community/feed` | Required | Recent correct signs from learners who share activity |
| `GET` / `PATCH /api/settings` | Required | Preferences and privacy |
| `GET /api/health` | Public | Liveness probe |
| `POST /api/webhooks/clerk` | Signed (svix) | Clerk user sync |

All API responses follow the envelope `{ error: null | string, ...data }`.

---

## Deployment

See **[DEPLOYMENT.md](./DEPLOYMENT.md)** for Vercel setup.

---

## Scripts

```bash
npm run dev       # Start Next.js dev server
npm run build     # Production build
npm run lint      # ESLint
npm run clean     # Remove .next + node_modules
npm run db:migrate # Run Prisma migrations
npm run db:seed    # Seed database
```

---

## License

MIT
