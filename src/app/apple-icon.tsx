import { ImageResponse } from "next/og";
import { BRAND_MARK_PATHS, BRAND_PURPLE } from "@/lib/brand-mark";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** Home-screen icon: full-bleed purple square (iOS rounds the corners) with the white S. */
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: BRAND_PURPLE }}>
        <svg width="78" height="112" viewBox="0 0 80 115" fill="#fff">
          {BRAND_MARK_PATHS.map((d) => (
            <path key={d.slice(0, 12)} d={d} />
          ))}
        </svg>
      </div>
    ),
    size,
  );
}
