'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { HandMesh } from '@/components/art/hand-mesh';

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('Unhandled error:', error);
  }, [error]);

  return (
    <main data-surface="marketing" className="grid min-h-screen place-items-center bg-canvas px-6 py-16 text-center">
      <div className="max-w-sm">
        <HandMesh sign="B" className="mx-auto h-24 w-auto text-fg-subtle" />
        <h1 className="mt-6 text-2xl font-medium tracking-[-0.02em] text-fg">This page didn&apos;t load</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-fg-muted">
          Something failed on our side. Signs you already practised are saved. Try again, and if it keeps happening, come back in a few minutes.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
          <button type="button" onClick={() => reset()} className="mk-btn-primary">Try again</button>
          <Link href="/" className="mk-link">Go to the home page</Link>
        </div>
      </div>
    </main>
  );
}
