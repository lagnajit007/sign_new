# Auth panel image brief

The photograph behind the sign-in and sign-up side panel. Direction "Safe: hand + live landmarks":
a real hand forming the letter L, with Sanjog's own 21-point landmark skeleton drawn over it in code.

- **Form:** low-key, violet-graded studio photography on near-black.
- **Content:** one hand mid-sign (the moment Sanjog reads it).
- **Context:** left panel of `/sign-in` and `/sign-up`; the logo sits top-left and a two-line headline plus caption sit along the bottom, so those areas must stay calm and dark.

## Prompt (paste into Firefly, Midjourney, ChatGPT/GPT Image, Gemini, etc.)

> Close-up studio photograph of an adult's right hand forming the American Sign Language letter L: index finger pointing straight up, thumb extended horizontally to the viewer's left, other fingers curled, palm facing the camera, natural skin, no jewellery. Low-key lighting, soft violet rim light from upper right, faint fill. 50mm lens, hand centred slightly above middle, wrist entering from the bottom edge. Near-black background (#0b0b0e), cool violet colour grade, fine film grain, calm and quiet. Large empty dark space in the top-left corner and the bottom third.

Negative / avoid (if the tool supports it): text, letters, logos, watermark, rings, nail polish, extra fingers, blurry fingers, busy background, neon, gradient background.

## Output

- **Aspect:** 3:4 portrait (e.g. 1536 × 2048).
- **Format:** WebP or high-quality JPEG, under ~400 KB after compression.
- **Save as:** `public/auth/hand-l.webp` (or `.jpg`; tell Claude the name if different).

Generate 3–4 options and pick the one where:
1. the hand shape is a correct, clean L (five fingers, thumb clearly out, index straight);
2. the top-left and bottom third are empty and dark;
3. the hand isn't cropped and sits roughly in the centre.

Once the file is in place (and the app is rebuilt) the panel switches from the drawn hand to the photo, with the landmark skeleton traced onto the photographed hand (`PHOTO_LANDMARKS` in `src/components/auth/AuthShell.tsx`).

## Labelling and provenance

| | |
|---|---|
| File | `public/auth/hand-l.webp` (1086 × 1448, WebP) |
| Source | AI-generated from the prompt above; supplied by the project owner on 2026-11-24 |
| Tool | Not recorded yet: add the generator's name here |
| Licence | Confirm the generator's terms allow commercial use before launch |
| Landmarks | Traced by hand in the photo's pixels: `PHOTO_LANDMARKS` in `src/components/auth/AuthShell.tsx` |

The committed file is a compressed 24 KB copy. A higher-quality export of the same image can replace it at the same path with no code change. If the hand's position or framing changes, re-trace `PHOTO_LANDMARKS` (open the photo, read each joint's pixel position in MediaPipe order) so the skeleton stays on the fingers.
