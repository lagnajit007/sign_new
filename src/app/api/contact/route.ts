import { NextResponse } from 'next/server';
import { apiError, readJson, securityLog, withErrorHandling } from '@/lib/api';
import { CONTACT_EMAIL, validateContact } from '@/lib/contact';

export const runtime = 'nodejs';

/*
 * Public contact form → email through Resend (https://resend.com).
 *   RESEND_API_KEY      required; without it the route answers 503 and the page shows the address instead
 *   CONTACT_TO_EMAIL    defaults to CONTACT_EMAIL
 *   CONTACT_FROM_EMAIL  defaults to Resend's shared test sender, which only delivers to the Resend
 *                       account's own address; set it once a domain is verified in Resend.
 */

// Best-effort per-IP limit. Serverless instances don't share memory, so this slows a burst
// rather than enforcing a hard cap; the honeypot and timing check catch most bots.
const WINDOW_MS = 10 * 60_000;
const MAX_PER_WINDOW = 5;
const hits = new Map<string, number[]>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5_000) hits.clear();
  return recent.length > MAX_PER_WINDOW;
}

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export const POST = withErrorHandling('contact', async (request: Request) => {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  if (rateLimited(ip)) {
    securityLog('contact_rate_limited', {});
    return apiError('Too many messages. Please try again in a few minutes.', 429);
  }

  const parsed = await readJson(request, 8_192);
  if (!parsed.ok) return parsed.response;
  const body = parsed.body as Record<string, unknown>;

  // Bots fill the hidden field or submit instantly. Pretend it worked so they don't adapt.
  const elapsed = typeof body.elapsed === 'number' ? body.elapsed : 0;
  if ((typeof body.website === 'string' && body.website.trim()) || elapsed < 2_000) {
    securityLog('contact_bot', { honeypot: Boolean(body.website), elapsed });
    return NextResponse.json({ ok: true });
  }

  const result = validateContact(body);
  if (!result.ok) return NextResponse.json({ error: 'Check the highlighted fields.', fields: result.errors }, { status: 400 });

  const key = process.env.RESEND_API_KEY;
  if (!key) return apiError('The contact form is not set up yet.', 503);

  const { name, email, topic, message } = result.value;
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.CONTACT_FROM_EMAIL || 'Sanjog <onboarding@resend.dev>',
      to: [process.env.CONTACT_TO_EMAIL || CONTACT_EMAIL],
      reply_to: email,
      subject: `[Sanjog] ${topic} from ${name}`.replace(/[\r\n]+/g, ' '),
      text: `${message}\n\n—\n${name} <${email}>\nTopic: ${topic}`,
      html: `<p style="white-space:pre-wrap;font:15px/1.6 system-ui,sans-serif">${escapeHtml(message)}</p>
<hr style="border:0;border-top:1px solid #e5e5ea"><p style="font:13px system-ui,sans-serif;color:#6b6b76">${escapeHtml(name)} &lt;${escapeHtml(email)}&gt; · ${escapeHtml(topic)}<br>Reply to this email to answer them.</p>`,
    }),
  });

  if (!res.ok) {
    console.error('[api/contact] Resend rejected the message', res.status, await res.text().catch(() => ''));
    return apiError('We couldn’t send your message. Please email us directly.', 502);
  }
  return NextResponse.json({ ok: true });
});
