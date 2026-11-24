# Security

Review and hardening pass: 2026-11-24. Scope: middleware, every `/api/*` route, auth pages, the practice flow, the server-rendered dashboard, config, dependencies and the live site's headers.

## How Sanjog is protected

- **Authentication.** Clerk's middleware (`src/middleware.ts`) protects `/dashboard` and all of `/api`. The only exceptions are `/api/health` and `/api/webhooks/clerk`, which is verified with a svix signature.
- **Authorisation.** Every query is scoped to the signed-in user through `getOrCreateUser()`, and no route takes a user ID from the client. Public lists (leaderboard, community feed) use `publicUserSelect`, which carries no email or Clerk ID, and respect each learner's privacy settings.
- **Rewards.** The browser sends 42 numbers describing the hand shape, never a verdict. `/api/attempts` runs the recognizer itself before awarding XP. Profile and settings writes use allow-lists, so XP, level, streaks and unlocks can't be written by the client.
- **Anti-farming.** Recognition happens on the learner's device, so a script could replay one correct hand shape. Repeat XP for a sign that is already mastered is limited:
  - at most once a minute per sign (`REPEAT_XP_COOLDOWN_MS`);
  - at most 300 XP a day (`REPEAT_XP_DAILY_CAP`).

  First mastery, achievements and challenges are unaffected. Attempts are rate-limited to 20 a minute per user, serialised with a per-user Postgres advisory lock so parallel requests can't race past it. The weekly leaderboard ranks by XP actually awarded (`RecognitionAttempt.xpAwarded`).
- **CSRF.** Session cookies are SameSite=Lax. On top of that, the middleware refuses cross-origin writes to `/api`, and `readJson()` accepts only `application/json` bodies of at most 16 KB (4 KB for attempts).
- **Redirects.** `safeRedirect()` accepts only same-origin paths. It rejects control characters and backslashes, which browsers would otherwise turn into `//host`.
- **Headers** (`next.config.ts`):
  - CSP, with `'unsafe-eval'` allowed only in development and `frame-ancestors 'none'`;
  - HSTS (two years, preload);
  - `X-Frame-Options: DENY`;
  - `nosniff`;
  - `Referrer-Policy`;
  - `Permissions-Policy`, with the camera allowed for this site only;
  - `Cross-Origin-Opener-Policy`;
  - no `X-Powered-By`.
- **Privacy.** Video never leaves the browser. MediaPipe runs locally, only hand-shape features are posted to Sanjog's own API, and the camera tracks are stopped when practice ends. Logs carry internal user IDs only, never emails or names.
- **Abuse signals.** `[security] attempts rate-limited` and `[security] repeat-xp capped` warnings appear in the Vercel logs and can drive log-based alerts.

## Findings fixed in this pass

| Severity | Issue | Fix |
|---|---|---|
| Critical | Known CVEs in `next` and `@clerk/nextjs` / `@clerk/shared`; high in `@clerk/clerk-react`, `sharp`, `js-cookie` | Patched with `npm audit fix` (Next 15.5.29, Clerk 6.39.9, sharp 0.35.5) |
| High | XP and weekly-leaderboard farming by replaying features | Repeat cooldown and daily cap; weekly board ranks by `xpAwarded` |
| Medium | Rate-limit race (count outside the transaction) | Advisory lock, with the count inside the transaction |
| Medium | Open redirect through `/sign-in?redirect_url=/%09/evil.com` | Hardened `safeRedirect()` and added unit tests |
| Medium | CSP allowed `unsafe-eval` in production; unused Supabase hosts; no `frame-ancestors`; `X-Powered-By` | Tightened CSP; added headers |
| Low | No Origin check on API writes; unbounded JSON bodies parsed as any content type | Origin check in the middleware; `readJson()` |
| Low | `PATCH /api/me` echoed the full user row; timezone unvalidated; control characters accepted | Response limited to profile fields, `Intl` timezone check, control-character rejection |
| Low | Unused Flask server loading a pickle, with its CI job | Removed; the model export tooling stays in `backend/` |

## Residual risks and to-dos

1. **Clerk development keys in production (high, needs the owner).** sanjog.vercel.app serves `pk_test_…`. Clerk development instances have strict usage limits and use Clerk's shared OAuth credentials, so they're not meant for real users. Clerk production instances need a domain you own; `*.vercel.app` isn't accepted. To fix:
   1. Buy or choose a domain and add it to the Vercel project.
   2. In Clerk, create the production instance for that domain and add the DNS records it lists.
   3. Create your own Google and LinkedIn OAuth apps and enter their client ID and secret in Clerk.
   4. In Vercel, set `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_live_…` and `CLERK_SECRET_KEY=sk_live_…` for Production.
   5. Point the Clerk webhook (`user.created`, `user.updated`, `user.deleted`) at `https://<domain>/api/webhooks/clerk` and set `CLERK_WEBHOOK_SIGNING_SECRET`.
   6. Add the production Clerk frontend host (`https://clerk.<domain>`) to `script-src`, `connect-src` and `frame-src` in `next.config.ts`.
2. **CSP still allows `'unsafe-inline'` scripts.** That's needed for Next's inline bootstrap without nonces. A nonce-based CSP (middleware-generated) would remove it, at the cost of making every page dynamic.
3. **Read endpoints aren't rate-limited.** Serverless instances can't share an in-memory limiter. Add Vercel Firewall rate-limit rules for `/api/*`, or Upstash Redis, if abuse appears.
4. **Dependencies left on purpose.**
   - `next` → `postcss` (moderate/high, build-time CSS only): the only fix is Next 16, a major upgrade.
   - The Prisma CLI chain (`effect`, `deepmerge-ts`, `@prisma/config`): build-time only, and the "fix" is a downgrade.
   - `@tailwindcss/typography` → `postcss-selector-parser`: build-time.
5. **Feature replay is limited, not prevented.** Recognition runs on the client by design, which is what keeps video private. The cooldown and cap bound the damage; server-side anomaly checks (identical feature vectors, inhumanly regular timing) would be the next step.
6. **Monitoring.** There's no error tracker. Consider Sentry or Vercel log drains, plus an alert on `[security]` log lines.

## Tests

```bash
npm run test:security   # redirect hardening, repeat-XP rules
npm run test:model && npm run test:practice && npm run test:analytics
```
