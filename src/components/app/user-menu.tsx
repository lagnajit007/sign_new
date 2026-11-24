"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useClerk, useUser } from "@clerk/nextjs";
import { Settings, UserRound } from "lucide-react";
import { UserMenu } from "@/components/arc/user-menu/user-menu";
import { DashboardConfirmDialog } from "@/components/block/dashboard-shell";

/**
 * The avatar menu in the dashboard header: name and email, Settings, Account
 * (Clerk's window for email, password and connected accounts) and Sign out,
 * which asks first. Theme lives in the header's own toggle, so the menu
 * doesn't repeat it.
 */
export function AppUserMenu() {
  const router = useRouter();
  const { user, isLoaded } = useUser();
  const { signOut, openUserProfile } = useClerk();
  const [confirming, setConfirming] = useState(false);

  if (!isLoaded || !user) return <span aria-hidden className="block size-8 rounded-full bg-subtle" />;

  const email = user.primaryEmailAddress?.emailAddress ?? user.emailAddresses[0]?.emailAddress;
  const name = user.fullName || user.username || email || "Learner";

  return (
    <>
      <UserMenu
        user={{
          name,
          email: email ?? (user.username ? `@${user.username}` : ""),
          avatarSrc: user.hasImage ? user.imageUrl : undefined,
        }}
        showTheme={false}
        items={[
          { label: "Settings", icon: <Settings size={16} strokeWidth={1.75} />, onSelect: () => router.push("/dashboard/settings") },
          { label: "Account", icon: <UserRound size={16} strokeWidth={1.75} />, onSelect: () => openUserProfile() },
        ]}
        // Only opens the confirmation; the menu closes straight away.
        onSignOut={() => setConfirming(true)}
      />
      <DashboardConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Sign out of Sanjog?"
        description="Your progress is saved. You can sign back in any time."
        confirmLabel="Sign out"
        tone="danger"
        onConfirm={() => void signOut({ redirectUrl: "/" })}
      />
    </>
  );
}
