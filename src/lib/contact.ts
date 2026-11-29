/** Shared rules for the contact form, used by the page and the API route. */

export const CONTACT_TOPICS = ["Feedback", "Bug report", "Collaboration", "Other"] as const;
export type ContactTopic = (typeof CONTACT_TOPICS)[number];

export const CONTACT_LIMITS = { name: 80, email: 254, message: 4000, minMessage: 10 } as const;

/** Where messages go when CONTACT_TO_EMAIL isn't set. Also shown on the page as the direct address. */
export const CONTACT_EMAIL = "lagnag123@gmail.com";

export type ContactInput = { name: string; email: string; topic: ContactTopic; message: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Validate and trim a submission. Returns the clean value or a field → message map. */
export function validateContact(raw: unknown): { ok: true; value: ContactInput } | { ok: false; errors: Record<string, string> } {
  const body = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  const name = str(body.name);
  const email = str(body.email);
  const message = str(body.message);
  const topic = (CONTACT_TOPICS as readonly string[]).includes(str(body.topic)) ? (str(body.topic) as ContactTopic) : "Other";

  const errors: Record<string, string> = {};
  if (!name) errors.name = "Enter your name.";
  else if (name.length > CONTACT_LIMITS.name) errors.name = `Keep it under ${CONTACT_LIMITS.name} characters.`;
  if (!email) errors.email = "Enter your email so we can reply.";
  else if (email.length > CONTACT_LIMITS.email || !EMAIL_RE.test(email)) errors.email = "Enter a valid email address.";
  if (message.length < CONTACT_LIMITS.minMessage) errors.message = "Tell us a little more.";
  else if (message.length > CONTACT_LIMITS.message) errors.message = `Keep it under ${CONTACT_LIMITS.message} characters.`;

  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, value: { name, email, topic, message } };
}
