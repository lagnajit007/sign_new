"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

/**
 * A filter or view choice kept in the URL (`?view=cards`), so it survives a
 * reload and can be shared. With `persistKey`, the last choice is also
 * remembered in localStorage and restored when the URL doesn't set it; that
 * read happens after mount so the first render matches the server.
 */
export function useUrlState<T extends string>(
  key: string,
  fallback: T,
  options?: { allowed?: readonly T[]; persistKey?: string; /** Default on phones (under 640px) when nothing else chose. */ mobileFallback?: T },
) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const allowed = options?.allowed;
  const raw = params.get(key);
  const fromUrl = raw !== null && (!allowed || allowed.includes(raw as T)) ? (raw as T) : null;
  const [stored, setStored] = useState<T | null>(null);

  useEffect(() => {
    if (fromUrl) return;
    const v = options?.persistKey ? window.localStorage.getItem(`sanjog.${options.persistKey}`) : null;
    if (v && (!allowed || allowed.includes(v as T))) setStored(v as T);
    else if (options?.mobileFallback && window.matchMedia("(max-width: 639px)").matches) setStored(options.mobileFallback);
  }, []); // restore once, after mount

  const value = fromUrl ?? stored ?? fallback;

  const set = useCallback(
    (next: T) => {
      const p = new URLSearchParams(window.location.search);
      if (next === fallback) p.delete(key);
      else p.set(key, next);
      const qs = p.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
      if (options?.persistKey) {
        window.localStorage.setItem(`sanjog.${options.persistKey}`, next);
        setStored(next);
      }
    },
    [fallback, key, options?.persistKey, pathname, router],
  );

  return [value, set] as const;
}
