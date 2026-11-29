import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, Bug, Mail, ShieldCheck } from "lucide-react";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import { ContactForm } from "@/components/contact/ContactForm";
import { CONTACT_EMAIL } from "@/lib/contact";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Contact",
  description: "Tried Sanjog? Send feedback, report a bug or say hello. We read every message.",
  path: "/contact",
});

const REPO = "https://github.com/lagnajit007/sign_new";

const OTHER_WAYS = [
  { icon: Mail, label: "Email us directly", detail: CONTACT_EMAIL, href: `mailto:${CONTACT_EMAIL}` },
  { icon: Bug, label: "Report a bug in public", detail: "GitHub issues", href: `${REPO}/issues` },
  { icon: ShieldCheck, label: "Report a security issue", detail: "Privately, on GitHub", href: `${REPO}/security/advisories/new` },
];

export default function ContactPage() {
  return (
    <div data-surface="marketing" className="min-h-screen bg-canvas text-fg">
      <Navbar />
      <main id="main-content" className="mk-frame border-b border-[var(--mk-rule)]">
        <section aria-labelledby="contact-heading" className="grid lg:grid-cols-[1.1fr_1fr]">
          {/* Left: why write, and other ways to reach us. */}
          <div className="flex flex-col border-b border-[var(--mk-rule)] px-5 pb-12 pt-16 sm:px-10 sm:pt-24 lg:border-b-0 lg:border-r lg:px-14 lg:pb-14">
            <p className="animate-sj-enter text-[15px] font-medium text-fg-subtle">Contact</p>
            <h1 id="contact-heading" className="mk-display mt-4 animate-sj-enter text-fg [animation-delay:40ms]">
              Tried Sanjog?
              <br />
              Tell us.
            </h1>
            <p className="mk-lede mt-6 max-w-[30rem] animate-sj-enter [animation-delay:80ms]">
              Whether a sign wasn&apos;t recognised, something felt confusing, or you&apos;d like to work with us, we read every message and
              reply to most within a few days.
            </p>

            <ul className="mt-10 max-w-[30rem] animate-sj-enter divide-y divide-[var(--mk-rule)] border-y border-[var(--mk-rule)] [animation-delay:120ms]">
              {OTHER_WAYS.map(({ icon: Icon, label, detail, href }) => (
                <li key={label}>
                  <a
                    href={href}
                    {...(href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    className="group flex items-center gap-4 py-4"
                  >
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[var(--mk-tile)] text-fg-muted transition-colors group-hover:text-[#5b35f0]">
                      <Icon size={17} strokeWidth={1.75} aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] text-fg">{label}</span>
                      <span className="block truncate text-[14px] text-fg-subtle">{detail}</span>
                    </span>
                    <ArrowUpRight size={16} className="text-fg-subtle transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
                  </a>
                </li>
              ))}
            </ul>

            <div className="mt-10 hidden items-center gap-5 lg:mt-auto lg:flex lg:pt-12">
              <div className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-[var(--mk-r-4)]" style={{ background: "var(--mk-plate-mesh)" }}>
                <Image src="/S-logo.svg" alt="" width={26} height={26} />
              </div>
              <p className="max-w-[18rem] text-[14px] leading-relaxed text-fg-subtle">
                Haven&apos;t tried it yet?{" "}
                <Link href="/sign-up" className="font-medium text-fg underline underline-offset-2">
                  Start practising
                </Link>{" "}
                in your browser. It&apos;s free.
              </p>
            </div>
          </div>

          {/* Right: the form. */}
          <div className="relative px-5 py-12 sm:px-10 sm:py-16 lg:px-14 lg:py-24">
            <ContactForm />
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
