const PROBE_ORIGIN = "https://sanjog.invalid";

/**
 * Only same-site paths are honoured as a post-auth destination (no open redirects).
 * Browsers strip tabs and newlines from URLs and treat "\" like "/", so
 * "/\t/evil.com" or "/\evil.com" would become "//evil.com": reject those
 * outright, then let the URL parser confirm the result stays on this origin.
 */
export function safeRedirect(value: string | string[] | undefined, fallback = "/dashboard"): string {
  const v = Array.isArray(value) ? value[0] : value;
  // eslint-disable-next-line no-control-regex
  if (!v || v.length > 2048 || !v.startsWith("/") || /[\u0000-\u001f\u007f\\]/.test(v)) return fallback;
  try {
    const url = new URL(v, PROBE_ORIGIN);
    if (url.origin !== PROBE_ORIGIN) return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}
