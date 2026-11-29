import Link from "next/link";
import Image from "next/image";
import { Heart } from "lucide-react";

const PRODUCT = [
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#features", label: "Features" },
  { href: "/#faq", label: "Questions" },
];
const COMPANY = [
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
  { href: "https://github.com/lagnajit007/sign_new", label: "GitHub" },
  { href: "/sign-in", label: "Sign in" },
];
const LEGAL = [
  { href: "/terms", label: "Terms of service" },
  { href: "/privacy", label: "Privacy policy" },
  { href: "/cookies", label: "Cookie policy" },
];

function Column({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <div>
      <p className="text-[13px] text-fg-subtle">{title}</p>
      <ul className="mt-4 space-y-2.5">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="rounded text-[14px] text-fg-muted transition-colors duration-200 hover:text-fg">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Footer() {
  return (
    <footer className="mk-frame">
      <div className="grid gap-10 px-5 py-14 sm:px-10 md:grid-cols-[1.6fr_1fr_1fr] lg:px-14">
        <div className="max-w-xs">
          <Link href="/" className="flex w-fit items-center gap-2 rounded-lg" aria-label="Sanjog home">
            <Image src="/brand/sanjog-logo-lightmode.svg" alt="" width={318} height={115} className="h-[24px] w-auto" />
          </Link>
          <p className="mt-3 text-[14px] leading-relaxed text-fg-subtle">
            Practise the sign language alphabet and numbers with live feedback from your webcam.
          </p>
        </div>
        <Column title="Product" links={PRODUCT} />
        <Column title="Company" links={COMPANY} />
      </div>
      <div className="flex flex-col gap-4 border-t border-[var(--mk-rule)] px-5 py-6 text-[13px] text-fg-subtle sm:px-10 md:flex-row md:items-center md:justify-between lg:px-14">
        <p className="flex flex-wrap items-center gap-x-1">
          <span>© {new Date().getFullYear()} Sanjog.</span>
          <span className="inline-flex items-center gap-1">
            Made with
            <Heart size={13} className="fill-[#7c5cff] text-[#7c5cff]" aria-label="love" role="img" />
            by
            <a href="https://www.linkedin.com/in/lagnajit7781/" target="_blank" rel="noopener noreferrer" className="rounded text-fg-muted transition-colors hover:text-fg">
              Lagnajit
            </a>
          </span>
        </p>
        <ul className="flex flex-wrap gap-x-5 gap-y-2">
          {LEGAL.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="rounded transition-colors duration-200 hover:text-fg">
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
