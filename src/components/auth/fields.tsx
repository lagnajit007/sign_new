import { isClerkAPIResponseError } from "@clerk/nextjs/errors";

/** Clerk error codes → plain sentences, and which field they belong to. */
export function readClerkError(err: unknown): { field?: "email" | "password" | "code" | "name"; message: string } {
  if (!isClerkAPIResponseError(err)) return { message: "Something went wrong. Check your connection and try again." };
  const e = err.errors[0];
  switch (e?.code) {
    case "form_identifier_not_found":
      return { field: "email", message: "No account uses that email. Create one instead." };
    case "form_password_incorrect":
      return { field: "password", message: "That password doesn't match this email." };
    case "form_identifier_exists":
      return { field: "email", message: "That email already has an account. Sign in instead." };
    case "form_password_pwned":
      return { field: "password", message: "This password has appeared in a data breach. Choose a different one." };
    case "form_password_length_too_short":
      return { field: "password", message: "Use at least 8 characters." };
    case "form_password_not_strong_enough":
      return { field: "password", message: "Choose a stronger password: longer, or mix in numbers and symbols." };
    case "form_param_format_invalid":
      return e.meta?.paramName === "email_address" || e.meta?.paramName === "identifier"
        ? { field: "email", message: "Enter a valid email address." }
        : { message: e.longMessage ?? e.message };
    case "form_code_incorrect":
      return { field: "code", message: "That code isn't right. Check the email and try again." };
    case "verification_expired":
      return { field: "code", message: "That code has expired. Send a new one." };
    case "strategy_for_user_invalid":
      return { message: "This account signs in with Google or LinkedIn. Use one of those buttons." };
    case "too_many_requests":
      return { message: "Too many attempts. Wait a minute and try again." };
    case "session_exists":
      return { message: "You're already signed in." };
    default:
      return { message: e?.longMessage ?? e?.message ?? "Something went wrong. Try again." };
  }
}
