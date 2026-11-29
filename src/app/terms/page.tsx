import Link from "next/link";
import type { ReactNode } from "react";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Terms of service",
  description: "The terms for using Sanjog's free sign language practice tool.",
  path: "/terms",
});

const UPDATED = "30 November 2026";
const ISSUES_URL = "https://github.com/lagnajit007/sign_new/issues";

const SECTIONS: { id: string; title: string; body: ReactNode }[] = [
  {
    id: "use",
    title: "Using Sanjog",
    body: (
      <p>
        Sanjog is free to use for personal learning and education. By creating an account or using the site, you agree to these terms.
      </p>
    ),
  },
  {
    id: "as-is",
    title: "Provided as is",
    body: (
      <>
        <p>
          Sanjog is provided as is, without warranties of any kind. We try to keep it running and accurate, but we can&apos;t promise it will
          always be available or free of errors, and we aren&apos;t liable for losses that come from using it.
        </p>
        <p>
          Recognition can be wrong. A sign marked correct or incorrect is the model&apos;s best guess, not a judgement from a teacher, and XP,
          levels and achievements are not a qualification in any sign language.
        </p>
      </>
    ),
  },
  {
    id: "fair-play",
    title: "Fair play",
    body: (
      <>
        <p>Please don&apos;t:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>submit attempts with scripts, bots or anything other than your own hands in front of a camera;</li>
          <li>farm XP or otherwise game the leaderboard, achievements or challenges;</li>
          <li>scrape the site or other learners&apos; profiles;</li>
          <li>try to break, overload or get unauthorised access to Sanjog or its accounts.</li>
        </ul>
      </>
    ),
  },
  {
    id: "account",
    title: "Your account",
    body: (
      <>
        <p>Keep your sign-in secure. You&apos;re responsible for what happens under your account.</p>
        <p>
          Anything you add to your profile, such as your name, username and bio, must be yours to share and must not be offensive or
          impersonate someone else.
        </p>
        <p>We may remove accounts, or their places on the leaderboard and feed, if they break these terms.</p>
      </>
    ),
  },
  {
    id: "changes",
    title: "Changes",
    body: (
      <p>
        We may update these terms. When we do, we&apos;ll change the date at the top of this page. If you keep using Sanjog after a change, the
        new terms apply.
      </p>
    ),
  },
  {
    id: "contact",
    title: "Contact",
    body: (
      <>
        <p>
          Questions go through our{" "}
          <Link href="/contact" className="mk-link !text-fg underline underline-offset-2">
            contact page
          </Link>
          . Bug reports are also welcome on{" "}
          <a href={ISSUES_URL} target="_blank" rel="noopener noreferrer" className="mk-link !text-fg underline underline-offset-2">
            GitHub issues
          </a>
          , which are public, so please don&apos;t post personal details there.
        </p>
      </>
    ),
  },
];

export default function TermsPage() {
  return (
    <div data-surface="marketing" className="min-h-screen bg-canvas text-fg">
      <Navbar />
      <main id="main-content" className="mk-frame border-b border-[var(--mk-rule)]">
        <section className="border-b border-[var(--mk-rule)]" aria-labelledby="terms-heading">
          <div className="mx-auto max-w-3xl px-5 pb-14 pt-16 text-center sm:pb-16 sm:pt-24">
            <p className="text-[15px] font-medium text-fg-subtle">Terms</p>
            <h1 id="terms-heading" className="mk-display mt-4 text-fg">
              The ground rules.
            </h1>
            <p className="mk-lede mx-auto mt-6 max-w-[32rem]">
              Sanjog is free. In return, use it to learn, play fair and keep your account safe.
            </p>
            <p className="mt-7 text-[13px] text-fg-subtle">Last updated: {UPDATED}</p>
          </div>
        </section>

        <section className="mk-section">
          <div className="grid gap-10 px-5 sm:px-10 lg:grid-cols-[1fr_1.9fr] lg:gap-16 lg:px-14">
            <nav aria-label="On this page" className="hidden lg:block">
              <ul className="sticky top-24 space-y-2 text-[14px] text-fg-subtle">
                {SECTIONS.map((s) => (
                  <li key={s.id}>
                    <a href={`#${s.id}`} className="transition-colors hover:text-fg">
                      {s.title}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
            <div className="max-w-[38rem]">
              <p className="text-[15px] leading-relaxed text-fg-subtle">
                This is a plain-language summary, not legal advice. How we handle your data is covered in our{" "}
                <Link href="/privacy" className="mk-link !text-fg underline underline-offset-2">
                  privacy policy
                </Link>
                .
              </p>
              {SECTIONS.map((s) => (
                <section key={s.id} id={s.id} className="mt-10 scroll-mt-24 border-t border-[var(--mk-rule)] pt-6" aria-labelledby={`${s.id}-h`}>
                  <h2 id={`${s.id}-h`} className="text-[17px] font-medium text-fg">
                    {s.title}
                  </h2>
                  <div className="mt-3 space-y-3 text-[16px] leading-relaxed text-fg-muted">{s.body}</div>
                </section>
              ))}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
