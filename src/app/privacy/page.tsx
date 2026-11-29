import Link from "next/link";
import type { ReactNode } from "react";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Privacy policy",
  description: "How Sanjog handles your account, progress data and camera: video is processed on your device and never uploaded.",
  path: "/privacy",
});

const UPDATED = "30 November 2026";
const ISSUES_URL = "https://github.com/lagnajit007/sign_new/issues";

const SECTIONS: { id: string; title: string; body: ReactNode }[] = [
  {
    id: "collect",
    title: "What we collect",
    body: (
      <>
        <p>When you create an account, Clerk (our sign-in provider) holds your name, email address and profile photo. We keep a copy of your name and email in our database.</p>
        <p>If you fill them in, we also store your username, bio, learning goal, timezone and avatar colour.</p>
        <p>
          When you practise, we store a record of each attempt: the sign you were asked for, the sign the model recognised, its confidence,
          whether it was correct, when it happened and the XP it earned. From these we keep your progress on each sign, your achievements
          (including the ones you pin to your profile), your challenge progress, your XP, level and streak.
        </p>
        <p>We also store your settings, such as theme, text size, reduced motion and the privacy choices described below.</p>
        <p>
          If you use the contact form, we receive your name, email address and message by email so we can reply. They are not stored in
          Sanjog&apos;s database.
        </p>
      </>
    ),
  },
  {
    id: "camera",
    title: "Your camera",
    body: (
      <>
        <p>
          Video from your camera is processed in your browser by Google&apos;s MediaPipe hand tracker. It is never recorded, and it is never
          uploaded to us or anyone else.
        </p>
        <p>
          When a sign is checked, your browser sends 42 numbers that describe the shape of your hand to Sanjog. The server runs the
          recognition model on them, saves the result listed above and discards the numbers. They are not stored.
        </p>
      </>
    ),
  },
  {
    id: "use",
    title: "How we use it",
    body: (
      <>
        <p>We use your data to run practice sessions, show your progress, and power the leaderboard and community feed.</p>
        <p>We don&apos;t show ads, we don&apos;t sell your data, and we don&apos;t use your data to train recognition models.</p>
      </>
    ),
  },
  {
    id: "visible",
    title: "What other people can see",
    body: (
      <>
        <p>Unless you change your settings:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>The leaderboard shows your name, level, XP and streak.</li>
          <li>The community feed shows signs you got right.</li>
          <li>
            If you set a username, your public profile at <span className="text-fg">/u/&lt;username&gt;</span> shows your name, avatar colour,
            bio, level, XP, streak, join date, practice stats, a year of activity and your pinned achievements. Search engines can index it.
          </li>
        </ul>
        <p>
          You control this in Settings. Turn off <em>Show me on the leaderboard</em> or <em>Share my activity</em> to leave either one, or set
          profile visibility to private to hide your public profile and leave both the leaderboard and the feed.
        </p>
      </>
    ),
  },
  {
    id: "services",
    title: "Services that handle your data",
    body: (
      <ul className="list-disc space-y-2 pl-5">
        <li><span className="text-fg">Clerk</span> handles sign-in and holds your account details.</li>
        <li><span className="text-fg">Supabase</span> hosts our Postgres database, where your progress and settings live.</li>
        <li><span className="text-fg">Vercel</span> hosts the website and its server code.</li>
        <li><span className="text-fg">Resend</span> delivers contact form messages to our inbox.</li>
        <li><span className="text-fg">Google</span> or <span className="text-fg">LinkedIn</span>, if you choose to sign in with one of them.</li>
        <li>
          <span className="text-fg">jsDelivr</span> and <span className="text-fg">Google</span> serve the hand-tracking runtime and model to
          your browser when you open a lesson. Like any server, they receive standard request data such as your IP address.
        </li>
      </ul>
    ),
  },
  {
    id: "cookies",
    title: "Cookies and local storage",
    body: (
      <>
        <p>
          Clerk sets cookies to keep you signed in. Sanjog uses your browser&apos;s local storage only for interface preferences, such as the
          width of the sidebar and the view you last picked. Our{" "}
          <Link href="/cookies" className="mk-link !text-fg underline underline-offset-2">
            cookie policy
          </Link>{" "}
          lists each one.
        </p>
        <p>There are no analytics or advertising cookies.</p>
      </>
    ),
  },
  {
    id: "choices",
    title: "Your choices",
    body: (
      <>
        <p>You can edit your profile and change what others see in Settings at any time.</p>
        <p>
          To delete your account, open the menu behind your avatar and choose <em>Account</em>. When Clerk tells us an account was deleted,
          we delete your record from our database along with your attempts, progress, achievements, challenges and settings.
        </p>
      </>
    ),
  },
  {
    id: "security",
    title: "Security",
    body: (
      <p>
        All traffic is served over HTTPS. Every request for your data is checked against your signed-in account, so you can only read and change
        your own. Practice attempts are rate-limited to slow down abuse.
      </p>
    ),
  },
  {
    id: "contact",
    title: "Contact",
    body: (
      <>
        <p>
          Questions or requests about your data go through our{" "}
          <Link href="/contact" className="mk-link !text-fg underline underline-offset-2">
            contact page
          </Link>
          . Please don&apos;t post personal details in our public{" "}
          <a href={ISSUES_URL} target="_blank" rel="noopener noreferrer" className="mk-link !text-fg underline underline-offset-2">
            GitHub issues
          </a>
          .
        </p>
      </>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <div data-surface="marketing" className="min-h-screen bg-canvas text-fg">
      <Navbar />
      <main id="main-content" className="mk-frame border-b border-[var(--mk-rule)]">
        <section className="border-b border-[var(--mk-rule)]" aria-labelledby="privacy-heading">
          <div className="mx-auto max-w-3xl px-5 pb-14 pt-16 text-center sm:pb-16 sm:pt-24">
            <p className="text-[15px] font-medium text-fg-subtle">Privacy</p>
            <h1 id="privacy-heading" className="mk-display mt-4 text-fg">
              Your data, plainly.
            </h1>
            <p className="mk-lede mx-auto mt-6 max-w-[32rem]">
              What Sanjog stores, what stays on your device, and what other people can see.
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
                This is a plain-language summary of how Sanjog works, not legal advice. See also our{" "}
                <Link href="/terms" className="mk-link !text-fg underline underline-offset-2">
                  terms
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
