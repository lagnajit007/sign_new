import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { safeRedirect } from "@/components/auth/safe-redirect";
import { AuthShell } from "@/components/auth/AuthShell";
import { AuthCard } from "@/components/auth/AuthCard";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Create your account",
  description: "Create a free Sanjog account and practise sign language fingerspelling, A–Z and 0–9, with live webcam feedback.",
  path: "/sign-up",
});

export default async function SignUpPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const to = safeRedirect((await searchParams).redirect_url);
  // Already signed in: go straight to the app instead of showing a form that would refuse.
  const { userId } = await auth();
  if (userId) redirect(to);

  return (
    <AuthShell>
      <AuthCard mode="sign-up" redirectTo={to} />
    </AuthShell>
  );
}
