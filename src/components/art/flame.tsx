"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";

/**
 * The streak flame (public/brand/flame.svg): a red-orange outer tongue, an
 * orange middle and a yellow core. Each layer flickers on its own offset; the
 * flicker uses transform only and stops under prefers-reduced-motion (see
 * globals.css). The viewBox is cropped to the artwork so it sits like a glyph.
 */
export function Flame({
  size = 16,
  animated = true,
  dim = false,
  className,
  title,
}: {
  size?: number;
  animated?: boolean;
  /** Greyed-out flame for a zero-day streak. */
  dim?: boolean;
  className?: string;
  title?: string;
}) {
  const outer = `${useId().replace(/:/g, "")}-outer`;

  return (
    <svg
      viewBox="7 0 46 60"
      width={size}
      height={(size * 60) / 46}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      className={cn("shrink-0 overflow-visible", dim && "opacity-40 grayscale", className)}
    >
      {title && <title>{title}</title>}
      <defs>
        <linearGradient id={outer} x1="29.9155" y1="60" x2="29.9155" y2="0.044" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FF4C0D" />
          <stop offset="1" stopColor="#FC9502" />
        </linearGradient>
      </defs>

      <g className={animated ? "sj-flame-outer" : undefined}>
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          fill={`url(#${outer})`}
          d="M51.9762 38.7786C51.483 50.5571 41.7821 59.9557 29.8823 59.9557C17.667 59.9557 7.76466 49.7204 7.76466 37.8381C7.76466 36.2499 7.73619 33.0757 10.1176 27.7204C11.5428 24.5155 12.4367 22.5021 12.9411 20.6616C13.2183 19.6501 13.7574 18.043 15.2941 20.6616C16.2002 22.2056 16.2353 24.4263 16.2353 24.4263C16.2353 24.4263 19.6065 21.8393 21.8823 16.8969C25.2185 9.6515 22.5567 5.32044 21.647 2.30868C21.3322 1.2668 21.1345 -0.605674 23.2941 0.191032C25.4945 1.00303 31.312 5.07527 34.3529 9.3675C38.6929 15.4934 40.2353 21.3675 40.2353 21.3675C40.2353 21.3675 41.6249 19.6428 42.1176 17.8381C42.6741 15.8002 42.6823 13.7819 44.4703 15.956C46.1708 18.0235 48.6962 21.9089 50.1176 25.6028C52.6985 32.3108 51.9762 38.7786 51.9762 38.7786Z"
        />
      </g>
      <g className={animated ? "sj-flame-mid" : undefined}>
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          fill="#FC9502"
          d="M29.882 59.9558C21.4352 59.9558 14.5879 53.1085 14.5879 44.6616C14.5879 39.5649 16.6418 36.4706 20.9164 32.2743C23.6533 29.5875 26.2149 26.2875 27.3037 24.0405C27.518 23.5981 28.0058 21.2929 29.8865 23.992C30.8731 25.4075 32.4197 27.9249 33.4114 30.0734C35.1211 33.7776 35.5291 37.3675 35.5291 37.3675C35.5291 37.3675 37.2046 36.3802 38.3526 33.8381C38.7227 33.0188 39.471 29.9172 41.5627 33.0183C43.0975 35.2941 45.206 39.3859 45.1761 44.6616C45.1761 53.1085 38.3286 59.9558 29.882 59.9558Z"
        />
      </g>
      <g className={animated ? "sj-flame-core" : undefined}>
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          fill="#FCE202"
          d="M30.1176 43.2499C32.2941 43.2499 32.2941 47.2802 35.0588 52.6616C36.8998 56.2449 34.1461 59.9558 30.1176 59.9558C26.0892 59.9558 24 56.6901 24 52.6616C24 48.6334 27.9412 43.2499 30.1176 43.2499Z"
        />
      </g>
    </svg>
  );
}
