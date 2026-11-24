import Link from "next/link";
import { HandMesh } from "@/components/art/hand-mesh";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main data-surface="marketing" className="grid min-h-screen place-items-center bg-canvas px-6 py-16 text-center">
      <div className="max-w-sm">
        <HandMesh sign="B" className="mx-auto h-24 w-auto text-fg-subtle" />
        <p className="mt-6 text-sm tabular-nums text-fg-subtle">404</p>
        <h1 className="mt-1 text-2xl font-medium tracking-[-0.02em] text-fg">This page doesn&apos;t exist</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-fg-muted">The link may be old or mistyped.</p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
          <Link href="/" className="mk-btn-primary">Go to the home page</Link>
          <Link href="/dashboard/lessons" className="mk-link">Open lessons</Link>
        </div>
      </div>
    </main>
  );
}
