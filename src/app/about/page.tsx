import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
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

/** The people behind Sanjog. Leave `linkedin` empty for anyone without a profile and the badge is not shown. */
const TEAM: { name: string; photo: string; linkedin: string }[] = [
  { name: "Lagnajit Ghosh", photo: "/team/lagnajit-ghosh.png", linkedin: "https://www.linkedin.com/in/lagnajit7781/" },
  { name: "Souvik Paul", photo: "/team/souvik-paul.png", linkedin: "https://www.linkedin.com/in/spaul001/" },
  { name: "Ranjan Mukherjee", photo: "/team/ranjan-mukherjee.png", linkedin: "https://www.linkedin.com/in/ranjan-mukherjee-4b5355254/" },
  { name: "Gaurav Kumar", photo: "/team/gaurav-kumar.png", linkedin: "https://www.linkedin.com/in/gaurav-kumar-199893227/" },
  { name: "Pankaj Paul", photo: "/team/pankaj-paul.png", linkedin: "" },
];

/** LinkedIn's own mark: the blue rounded square with "in" knocked out, on white so the letters read. */
function LinkedInBadge() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="size-full">
      <rect x="1" y="1" width="22" height="22" rx="4" fill="#fff" />
      <path
        fill="#0A66C2"
        d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.34V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z"
      />
    </svg>
  );
}

/** One bento tile per person: a large portrait rising from the foot of the card, name bottom-left, LinkedIn bottom-right. */
function TeamCard({ member, wide }: { member: (typeof TEAM)[number]; wide: boolean }) {
  return (
    <li className={wide ? "sm:col-span-3" : "sm:col-span-2"}>
      <article className="relative h-64 overflow-hidden rounded-[var(--mk-r-4)] bg-[var(--mk-tile)] sm:h-72">
        <Image
          src={member.photo}
          alt={`Portrait of ${member.name}`}
          width={128}
          height={128}
          // The source files are 128 px: serve them untouched (no re-encode) and keep them near
          // their real size so they stay sharp. Larger originals can raise the cap.
          unoptimized
          className="absolute bottom-[68px] left-1/2 h-auto w-[min(176px,62%)] max-w-none -translate-x-1/2 [mask-image:linear-gradient(to_bottom,black_70%,transparent_100%)]"
        />
        {/* Keeps the name readable where it overlaps the portrait. */}
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[var(--mk-tile)] to-transparent" />
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-6 sm:p-7">
          <p className="text-[20px] font-medium tracking-[-0.01em] text-fg">{member.name}</p>
          {member.linkedin && (
            <a
              href={member.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${member.name} on LinkedIn`}
              className="block size-10 shrink-0 rounded-[9px] shadow-[0_6px_16px_-8px_rgb(10_102_194/0.6)] transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A66C2]"
            >
              <LinkedInBadge />
            </a>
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
      <main id="main-content" className="mk-frame border-b border-[var(--mk-rule)]">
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
              style={{ background: "var(--mk-plate-mesh)" }}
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
