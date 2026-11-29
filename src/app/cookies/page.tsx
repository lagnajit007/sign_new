import Link from "next/link";
import type { ReactNode } from "react";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Cookie policy",
  description: "Sanjog only uses the cookies needed to keep you signed in, plus local storage for interface preferences. No analytics or advertising cookies.",
  path: "/cookies",
});

const UPDATED = "30 November 2026";

const COOKIES: { name: string; purpose: string; set: string }[] = [
  { name: "__session", purpose: "Proves you're signed in on each request. Short-lived and refreshed automatically.", set: "Clerk" },
  { name: "__client_uat", purpose: "Records when you last signed in or out, so every tab agrees on whether you're signed in.", set: "Clerk" },
  { name: "__clerk_db_jwt", purpose: "Links your browser to the sign-in service while Sanjog runs on Clerk's development setup.", set: "Clerk" },
];

const STORAGE: { name: string; purpose: string }[] = [
  { name: "theme", purpose: "Light or dark mode in the dashboard." },
  { name: "sanjog:sidebar-width", purpose: "The width you dragged the dashboard sidebar to." },
  { name: "sanjog.*", purpose: "Views and filters you last picked, such as the progress range." },
];

function Table({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-[var(--mk-rule)]">
      <table className="w-full text-left text-[14px]">
        <thead className="bg-[var(--mk-tile)] text-fg-subtle">
          <tr>
            {head.map((h) => (
              <th key={h} scope="col" className="px-4 py-2.5 font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--mk-rule)]">
          {rows.map((r) => (
            <tr key={r[0]}>
              {r.map((c, i) => (
                <td key={i} className={i === 0 ? "whitespace-nowrap px-4 py-3 font-mono text-[13px] text-fg" : "px-4 py-3 text-fg-muted"}>
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const SECTIONS: { id: string; title: string; body: ReactNode }[] = [
  {
    id: "short",
    title: "The short version",
    body: (
      <p>
        Sanjog only uses the cookies that sign-in needs. There are no analytics, tracking or advertising cookies, so there&apos;s
        no cookie banner to click through.
      </p>
    ),
  },
  {
    id: "cookies",
    title: "Cookies we use",
    body: (
      <>
        <p>
          These are set by Clerk, our sign-in provider. Clerk loads on every page so it knows whether you&apos;re signed in, so the last two
          are set even if you never sign in. None of them track you across other websites.
        </p>
        <Table head={["Name", "What it does", "Set by"]} rows={COOKIES.map((c) => [c.name, c.purpose, c.set])} />
        <p>Clerk may also set copies with a short suffix on the name. Signing out removes <span className="font-mono text-[14px]">__session</span>.</p>
      </>
    ),
  },
  {
    id: "storage",
    title: "Local storage",
    body: (
      <>
        <p>
          Your browser&apos;s local storage keeps a few interface preferences on your device. They are never sent to us and you can clear
          them at any time.
        </p>
        <Table head={["Key", "What it remembers"]} rows={STORAGE.map((s) => [s.name, s.purpose])} />
      </>
    ),
  },
  {
    id: "third-party",
    title: "Other services",
    body: (
      <p>
        When you open a lesson, your browser downloads the hand-tracking runtime from jsDelivr and the model from Google. These downloads
        don&apos;t set cookies on Sanjog, but like any server they receive standard request data such as your IP address. If you sign in with
        Google or LinkedIn, their own cookie policies apply on their pages.
      </p>
    ),
  },
  {
    id: "control",
    title: "Your control",
    body: (
      <p>
        You can block or delete cookies in your browser settings. Sanjog&apos;s public pages still work without them, but you need them to
        sign in and use the dashboard.
      </p>
    ),
  },
  {
    id: "contact",
    title: "Questions",
    body: (
      <p>
        Write to us through the{" "}
        <Link href="/contact" className="mk-link !text-fg underline underline-offset-2">
          contact page
        </Link>
        .
      </p>
    ),
  },
];

export default function CookiesPage() {
  return (
    <div data-surface="marketing" className="min-h-screen bg-canvas text-fg">
      <Navbar />
      <main id="main-content" className="mk-frame border-b border-[var(--mk-rule)]">
        <section className="border-b border-[var(--mk-rule)]" aria-labelledby="cookies-heading">
          <div className="mx-auto max-w-3xl px-5 pb-14 pt-16 text-center sm:pb-16 sm:pt-24">
            <p className="text-[15px] font-medium text-fg-subtle">Cookies</p>
            <h1 id="cookies-heading" className="mk-display mt-4 text-fg">
              Only what sign-in needs.
            </h1>
            <p className="mk-lede mx-auto mt-6 max-w-[32rem]">No analytics, no ads, no tracking. Here&apos;s exactly what Sanjog keeps in your browser.</p>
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
            <div className="max-w-[40rem]">
              <p className="text-[15px] leading-relaxed text-fg-subtle">
                This is a plain-language summary, not legal advice. See also our{" "}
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
