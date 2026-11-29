import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';


// Only the app and its API need a session. Everything else (marketing pages,
// auth pages, unknown URLs → 404) is public.
const isProtected = createRouteMatcher(['/dashboard(.*)', '/api(.*)']);

// API routes that must work without a session.
const isPublicApi = createRouteMatcher([
  '/api/health',
  // Clerk webhooks are verified with a svix signature inside the handler.
  '/api/webhooks/clerk',
  // The contact form: anyone can write, but only from our own pages (cross-site check below).
  '/api/contact',
]);

// Server-to-server callers that send another Origin (or none) by design.
const isCrossSiteExempt = createRouteMatcher(['/api/webhooks/clerk']);

const isClerkConfigured = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * CSRF defence in depth (session cookies are already SameSite=Lax): a write to
 * the API from another site's page is refused. Browsers always send Origin on
 * cross-site POST/PATCH/DELETE; same-origin fetches send our own origin.
 */
function isCrossSiteWrite(req: NextRequest): boolean {
  if (SAFE_METHODS.has(req.method) || !req.nextUrl.pathname.startsWith('/api')) return false;
  const origin = req.headers.get('origin');
  if (!origin) return false;
  return origin !== req.nextUrl.origin;
}

export default clerkMiddleware(async (auth, req: NextRequest) => {
  if (isCrossSiteWrite(req) && !isCrossSiteExempt(req)) {
    return NextResponse.json({ error: 'Cross-site request refused' }, { status: 403 });
  }
  if (!isProtected(req) || isPublicApi(req)) return NextResponse.next();

  // Never expose a protected route when authentication is misconfigured.
  if (!isClerkConfigured) {
    return new NextResponse('Authentication is not configured.', { status: 503 });
  }

  // /dashboard and the API are protected server-side
  try {
    await auth.protect();
    return NextResponse.next();
  } catch {
    if (req.nextUrl.pathname.startsWith('/api')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Build the redirect from the request's own origin so it never depends on
    // NEXT_PUBLIC_APP_URL being set.
    const signInUrl = new URL('/sign-in', req.nextUrl.origin);
    signInUrl.searchParams.set('redirect_url', req.nextUrl.pathname);
    return NextResponse.redirect(signInUrl);
  }
}, {
  debug: process.env.NODE_ENV === 'development',
  clockSkewInMs: 60_000,
});

export const config = {
  matcher: ['/((?!.+\\.[\\w]+$|_next).*)', '/', '/(api|trpc)(.*)'],
};
