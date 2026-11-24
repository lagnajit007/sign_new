import fs from "node:fs";
import path from "node:path";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { HandMesh } from "@/components/art/hand-mesh";
import { LandmarkTrace } from "./LandmarkTrace";

/**
 * The panel photograph (brief: docs/auth-panel-image-brief.md). Until a file
 * exists in public/auth/, the panel shows the drawn hand instead.
 */
const PHOTO_CANDIDATES = ["hand-l.webp", "hand-l.jpg", "hand-l.jpeg", "hand-l.png"];
function panelPhoto(): string | null {
  const dir = path.join(process.cwd(), "public", "auth");
  const hit = PHOTO_CANDIDATES.find((f) => fs.existsSync(path.join(dir, f)));
  return hit ? `/auth/${hit}` : null;
}

/**
 * The 21 landmarks of the photographed hand, traced in the photo's own pixels
 * (public/auth/hand-l.webp, 1086 x 1448), in MediaPipe order: wrist, thumb
 * (1-4), index (5-8), middle (9-12), ring (13-16), pinky (17-20). The overlay
 * uses the photo's viewBox with the same centred cover crop, so it stays on the
 * fingers at every panel size. Re-trace if the photo changes.
 */
const PHOTO_SIZE = { w: 1086, h: 1448 };
const PHOTO_LANDMARKS: [number, number][] = [
  [660, 1025],
  [560, 905], [470, 800], [345, 735], [215, 735],
  [598, 630], [598, 465], [598, 365], [596, 268],
  [690, 640], [712, 598], [700, 700], [680, 810],
  [785, 680], [805, 648], [790, 735], [760, 830],
  [860, 730], [880, 705], [870, 770], [845, 840],
];

/**
 * Split layout for sign-in and sign-up: a dark stage with the tracked hand on
 * the left (the same picture the product shows), the Arc auth card on calm
 * space on the right. The stage hides on small screens.
 */
export function AuthShell({ children }: { children: ReactNode }) {
  const photo = panelPhoto();
  return (
    <div data-surface="marketing" className="auth-surface min-h-screen bg-canvas p-3 sm:p-4">
      <div className="mx-auto grid min-h-[calc(100vh-1.5rem)] max-w-[1280px] gap-4 sm:min-h-[calc(100vh-2rem)] lg:grid-cols-[1fr_1fr]">
        <aside className="relative hidden overflow-hidden rounded-[24px] bg-[#0b0b0e] lg:flex lg:flex-col lg:justify-between lg:p-10">
          {photo ? (
            <>
              <Image src={photo} alt="" fill priority sizes="(min-width: 1024px) 50vw, 0px" className="object-cover" />
              {/* Keeps the headline readable over the photo's lower third. */}
              <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#0b0b0e] via-[#0b0b0e]/70 to-transparent" />
              <LandmarkTrace
                points={photo.endsWith("hand-l.webp") ? PHOTO_LANDMARKS : undefined}
                viewBox={`0 0 ${PHOTO_SIZE.w} ${PHOTO_SIZE.h}`}
                scale={PHOTO_SIZE.w / 100 / 2.2}
                className="pointer-events-none absolute inset-0 h-full w-full drop-shadow-[0_0_8px_rgb(167_139_250/0.55)]"
              />
            </>
          ) : (
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_42%,rgb(124_92_255/0.2),transparent_70%)]"
            />
          )}
          <Link href="/" className="relative flex w-fit items-center gap-2 rounded-lg" aria-label="Sanjog home">
            <Image src="/S-logo.svg" alt="" width={22} height={22} className="invert" />
            <span className="text-[15px] font-medium text-white">Sanjog</span>
          </Link>

          <div className="relative flex flex-1 items-center justify-center py-10">
            {!photo && <HandMesh sign="L" className="h-[min(56vh,420px)] w-auto text-[#a78bfa] drop-shadow-[0_0_28px_rgb(167_139_250/0.45)]" />}
          </div>

          <div className="relative">
            <p className="max-w-sm text-[26px] font-medium leading-[1.2] tracking-[-0.02em] text-white">
              Make a letter. See what Sanjog reads.
            </p>
            <p className="mt-3 max-w-sm text-[15px] leading-relaxed text-zinc-400">
              Practise A–Z and 0–9 with live feedback. Your video never leaves your device.
            </p>
          </div>
        </aside>

        <main className="flex flex-col items-center justify-center gap-8 px-1 py-8 sm:px-8">
          <Link href="/" className="flex w-fit items-center gap-2 self-center rounded-lg lg:hidden" aria-label="Sanjog home">
            <Image src="/S-logo.svg" alt="" width={22} height={22} />
            <span className="text-[15px] font-medium text-fg">Sanjog</span>
          </Link>
          {children}
        </main>
      </div>
    </div>
  );
}
