import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { safeRedirect } from "@/components/auth/safe-redirect";
import { AuthShell } from "@/components/auth/AuthShell";
import { AuthCard } from "@/components/auth/AuthCard";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Sign in",
  description: "Sign in to Sanjog to pick up your fingerspelling practice, streaks and progress.",
  path: "/sign-in",
});

export default async function SignInPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const to = safeRedirect((await searchParams).redirect_url);
  // Already signed in: go straight to the app instead of showing a form that would refuse.
  const { userId } = await auth();
  if (userId) redirect(to);

  return (
    <AuthShell>
      <AuthCard mode="sign-in" redirectTo={to} />
    </AuthShell>
  );
}
