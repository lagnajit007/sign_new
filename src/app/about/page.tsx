import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Linkedin } from "lucide-react";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import FinalCTA from "@/components/landing/FinalCTA";
import { FeedbackDemo } from "@/components/landing/Features";
import { Reveal } from "@/components/landing/reveal";
import { AboutHand } from "@/components/about/AboutHand";
import { AboutStats } from "@/components/about/AboutStats";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "About",
  description: "Why Sanjog exists, how it started and how it works: free fingerspelling practice with live webcam feedback, right in your browser.",
  path: "/about",
});

const STORY = [
  { year: "2023", title: "Final-year project", body: "A Bachelor of Computer Science thesis by five students: could a webcam give useful feedback on fingerspelling?" },
  { year: "2024", title: "Beyond the prototype", body: "After graduating, the team kept going: a better-trained model for A–Z and 0–9 and a sturdier architecture." },
  { year: "2025", title: "A real product", body: "A full rewrite with lessons, progress tracking, streaks, achievements and a leaderboard." },
  { year: "Next", title: "What's coming", body: "More signs beyond the alphabet and numbers, words and phrases, and better recognition in difficult lighting." },
];

/** The people behind Sanjog. Add each LinkedIn URL to `linkedin` and the icon becomes a link. */
const TEAM: { name: string; photo: string; linkedin: string }[] = [
  { name: "Lagnajit Ghosh", photo: "/team/lagnajit-ghosh.png", linkedin: "" },
  { name: "Souvik Paul", photo: "/team/souvik-paul.png", linkedin: "" },
  { name: "Ranjan Mukherjee", photo: "/team/ranjan-mukherjee.png", linkedin: "" },
  { name: "Gaurav Kumar", photo: "/team/gaurav-kumar.png", linkedin: "" },
  { name: "Pankaj Paul", photo: "/team/pankaj-paul.png", linkedin: "" },
];

/** One bento tile per person: portrait on the home page's tile, name below, LinkedIn in the corner. */
function TeamCard({ member, wide }: { member: (typeof TEAM)[number]; wide: boolean }) {
  return (
    <li className={wide ? "sm:col-span-3" : "sm:col-span-2"}>
      <article className="relative flex h-full flex-col overflow-hidden rounded-[var(--mk-r-4)] bg-[var(--mk-tile)]">
        <div className={`grid place-items-center ${wide ? "h-56" : "h-48"}`}>
          <Image src={member.photo} alt={`Portrait of ${member.name}`} width={112} height={112} className="size-28" />
        </div>
        <div className="flex items-center justify-between gap-3 px-6 pb-6 sm:px-7 sm:pb-7">
          <p className="text-[17px] font-medium text-fg">{member.name}</p>
          {member.linkedin ? (
            <a
              href={member.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${member.name} on LinkedIn`}
              className="grid size-9 shrink-0 place-items-center rounded-[var(--mk-r-2)] bg-white text-fg-muted shadow-[var(--mk-shadow-window)] transition-colors hover:text-fg"
            >
              <Linkedin className="size-4" strokeWidth={1.75} aria-hidden />
            </a>
          ) : (
            <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-[var(--mk-r-2)] bg-white text-fg-subtle/60 shadow-[var(--mk-shadow-window)]">
              <Linkedin className="size-4" strokeWidth={1.75} />
            </span>
          )}
        </div>
      </article>
    </li>
  );
}

/** Same figure language as the home page: centred hero over a plate, run-in headings, quiet tiles, one violet fingertip. */
export default function AboutPage() {
  return (
    <div data-surface="marketing" className="min-h-screen bg-canvas text-fg">
      <Navbar />
      <main className="mk-frame border-b border-[var(--mk-rule)]">
        {/* Hero, as on the home page: centred copy, then one visual on a soft plate. */}
        <section className="border-b border-[var(--mk-rule)]" aria-labelledby="about-heading">
          <div className="mx-auto max-w-3xl px-5 pb-14 pt-16 text-center sm:pb-16 sm:pt-24 md:pt-28">
            <p className="animate-sj-enter text-[15px] font-medium text-fg-subtle">About</p>
            <h1 id="about-heading" className="mk-display mt-4 animate-sj-enter text-fg [animation-delay:40ms]">
              Making sign language
              <br />
              practice free.
            </h1>
            <p className="mk-lede mx-auto mt-6 max-w-[32rem] animate-sj-enter [animation-delay:80ms]">
              Around 70 million deaf people use a sign language as their first language. Learning even the alphabet is a real step toward
              talking with them, and Sanjog checks every letter you sign, in your browser.
            </p>
            <ul className="mt-7 flex animate-sj-enter flex-wrap justify-center gap-x-6 gap-y-1 text-[13px] text-fg-subtle [animation-delay:120ms]">
              <li>Free, no paid plan</li>
              <li>Video stays on your device</li>
              <li>Figure: World Federation of the Deaf</li>
            </ul>
          </div>
          <div className="px-3 pb-3 sm:px-4 sm:pb-4">
            <div
              className="grid h-[340px] animate-sj-enter place-items-center overflow-hidden rounded-[var(--mk-r-5)] [animation-delay:160ms] sm:h-[clamp(380px,40vw,480px)]"
              style={{ background: "var(--mk-plate-mist)" }}
            >
              <AboutHand sign="B" className="h-[78%] w-auto" />
            </div>
            <p className="mt-3 text-center text-[12px] text-fg-subtle">The 21 points Sanjog tracks on your hand</p>
          </div>
        </section>

        {/* Mission, in the home page's Mission style: a quiet label over one large statement. */}
        <section className="mk-section" aria-labelledby="mission-heading">
          <Reveal className="grid gap-10 px-5 sm:px-10 lg:grid-cols-[1.35fr_1fr] lg:gap-16 lg:px-14">
            <div>
              <h2 id="mission-heading" className="text-[15px] font-medium text-fg-subtle">
                Why Sanjog exists
              </h2>
              <p className="mt-5 max-w-[22em] text-[clamp(1.6rem,3vw,2.35rem)] font-medium leading-[1.2] tracking-[-0.024em] text-fg">
                Practice with feedback has usually meant a class or a tutor. Sanjog gives you that feedback on every attempt.
              </p>
            </div>
            <p className="max-w-[34rem] text-[16px] leading-relaxed text-fg-muted lg:pt-11">
              Videos and charts show you a handshape, but they can&apos;t tell you whether yours reads correctly. Make a sign in front of your
              webcam and Sanjog tells you which sign it sees, and how sure it is.
            </p>
          </Reveal>
        </section>

        {/* Numbers */}
        <section className="mk-section" aria-labelledby="numbers-heading">
          <div className="px-5 sm:px-10 lg:px-14">
            <Reveal>
              <h2 id="numbers-heading" className="mk-runin max-w-[26ch]">
                <strong>In numbers.</strong> What happens each time you sign.
              </h2>
            </Reveal>
            <Reveal delay={0.1} className="mt-12">
              <AboutStats />
            </Reveal>
          </div>
        </section>

        {/* How it works: the product moment, on the home page's tile. */}
        <section id="how-it-works" className="mk-section scroll-mt-20" aria-labelledby="how-heading">
          <div className="px-5 sm:px-10 lg:px-14">
            <Reveal>
              <h2 id="how-heading" className="mk-runin max-w-[26ch]">
                <strong>How it works.</strong> Your hand, read in the browser.
              </h2>
            </Reveal>
            <div className="mt-12 grid items-center gap-10 lg:grid-cols-[1fr_1.25fr] lg:gap-16">
              <Reveal className="space-y-4 text-[16px] leading-relaxed text-fg-muted">
                <p>
                  Google&apos;s MediaPipe hand tracker finds 21 points on your hand. A small model, trained on examples of each handshape, reads
                  the shape those points make and names the letter or number with a confidence score.
                </p>
                <p>
                  Your video never leaves your device. When you finish a sign, the 42 numbers that describe your hand&apos;s shape are sent to
                  Sanjog, which runs the same model again before saving the result and awarding XP.
                </p>
              </Reveal>
              <Reveal delay={0.1}>
                <div className="relative h-[360px] overflow-hidden rounded-[var(--mk-r-4)] bg-[var(--mk-tile)] sm:h-[420px]">
                  <FeedbackDemo />
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        {/* Story */}
        <section className="mk-section" aria-labelledby="story-heading">
          <div className="px-5 sm:px-10 lg:px-14">
            <Reveal>
              <h2 id="story-heading" className="mk-runin max-w-[26ch]">
                <strong>Our story.</strong> From a final-year thesis to a free tool.
              </h2>
            </Reveal>
            <Reveal delay={0.1}>
              <ol className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
                {STORY.map((s) => (
                  <li key={s.year} className="border-t border-[var(--mk-rule)] pt-5">
                    <p className="text-[13px] font-medium tabular-nums text-fg-subtle">{s.year}</p>
                    <h3 className="mt-2 text-[17px] font-medium text-fg">{s.title}</h3>
                    <p className="mt-2 text-[15px] leading-relaxed text-fg-subtle">{s.body}</p>
                  </li>
                ))}
              </ol>
            </Reveal>
          </div>
        </section>

        {/* Team */}
        <section className="mk-section" aria-labelledby="team-heading">
          <div className="px-5 sm:px-10 lg:px-14">
            <Reveal>
              <h2 id="team-heading" className="mk-runin max-w-[26ch]">
                <strong>Meet the team.</strong> Five computer science students, building since 2023.
              </h2>
            </Reveal>
            <Reveal delay={0.1}>
              <ul className="mt-12 grid gap-4 sm:grid-cols-6">
                {TEAM.map((m, i) => (
                  <TeamCard key={m.name} member={m} wide={i < 2} />
                ))}
              </ul>
            </Reveal>
          </div>
        </section>

        {/* Accessibility, laid out like the home page's FAQ: heading left, text right. */}
        <section className="mk-section" aria-labelledby="access-heading">
          <div className="grid gap-10 px-5 sm:px-10 lg:grid-cols-[1fr_1.9fr] lg:gap-16 lg:px-14">
            <Reveal>
              <h2 id="access-heading" className="mk-h2 text-fg">
                Accessibility
              </h2>
            </Reveal>
            <Reveal delay={0.1}>
              <p className="max-w-[38rem] text-[16px] leading-relaxed text-fg-muted">
                The app works with a keyboard and screen readers, supports light and dark themes, and lets you increase text size and turn off
                animation in Settings. If something gets in your way, we want to know.
              </p>
              <Link href="/sign-up" className="mk-link mt-6 inline-flex items-center gap-1.5 !text-fg">
                Try it with your camera <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            </Reveal>
          </div>
        </section>
      </main>
      <FinalCTA />
      <Footer />
    </div>
  );
}
