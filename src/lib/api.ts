import { NextResponse } from 'next/server';

/** Consistent JSON error envelope for route handlers. */
export function apiError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

/**
 * Wrap a route handler so unexpected errors become a logged JSON 500 instead of
 * Next's default HTML error page.
 */
export function withErrorHandling<A extends unknown[]>(
  name: string,
  handler: (...args: A) => Promise<Response>,
) {
  return async (...args: A): Promise<Response> => {
    try {
      return await handler(...args);
    } catch (err) {
      console.error(`[api/${name}] failed`, err);
      return apiError('Something went wrong. Please try again.', 500);
    }
  };
}

/**
 * Read a JSON request body defensively: only `application/json` (so a
 * cross-site HTML form can't post a text/plain body that happens to parse),
 * and at most `maxBytes`. Returns the parsed value or an error response.
 */
export async function readJson(
  request: Request,
  maxBytes = 16_384,
): Promise<{ ok: true; body: unknown } | { ok: false; response: Response }> {
  const type = request.headers.get('content-type') ?? '';
  if (!/^application\/json\b/i.test(type)) {
    return { ok: false, response: apiError('Content-Type must be application/json', 415) };
  }
  const declared = Number(request.headers.get('content-length'));
  if (Number.isFinite(declared) && declared > maxBytes) {
    return { ok: false, response: apiError('Request body too large', 413) };
  }
  let text: string;
  try {
    text = await request.text();
  } catch {
    return { ok: false, response: apiError('Invalid request body', 400) };
  }
  if (new TextEncoder().encode(text).length > maxBytes) {
    return { ok: false, response: apiError('Request body too large', 413) };
  }
  try {
    return { ok: true, body: JSON.parse(text) };
  } catch {
    return { ok: false, response: apiError('Invalid JSON body', 400) };
  }
}

/** Abuse signals for log-based alerting. Internal ids only: never emails or names. */
export function securityLog(event: string, details: Record<string, string | number | boolean>) {
  console.warn(`[security] ${event}`, JSON.stringify(details));
}
