# DESIGN.md — amirshayanorfi.com · The Screening Room

**Concept.** The site is a dark screening room. The interface has no colour of its own: every colour on the page is light thrown by a film. The vertical films are screens in the dark, scrolling advances the reel, each film has its own screening page, and the page closes with end credits.

**References.** Production-company and director sites in Awwwards' Film & TV category (full-screen reels, film lists with moving previews, film pages built around the player, credits and stills). UXKIN was not connected, so no UXKIN examples were used.

## Color

| Token | Value | Role |
|---|---|---|
| `--room` | `#000000` | Page background: the dark of the hall, true black; the only light comes from the films |
| `--ink` | `#ECE9E2` | Projector white: titles, body text, primary button fill (17.3:1 on room) |
| `--ink-2` | `#A9A69F` | Loglines, descriptions (8.6:1) |
| `--ink-3` | `#7D7A73` | Labels, counters, captions (4.9:1) |
| `--line` | `rgba(236,233,226,.14)` | Hairlines and outlines |
| `--glow` | runtime | Colour sampled from the playing film; only for the light behind a screen |

No accent colour. Focus ring: 1px `--ink`, offset 4px. Hover is a change of light (brightness, underline), never a new colour.

## Typography

- **Display — Cormorant Garamond** (300, 400, 500; italic 300, 400). The same face as the title cards inside the films. Titles, intertitles, loglines (italic).
- **UI — Archivo** (variable: width 62–125, weight 300–600). Body, credits, buttons. Labels stay in sentence case; credit roles are set in Cormorant italic, like film credits.
- Numbers are tabular for counters and runtimes.

| Step | Size / line height | Use |
|---|---|---|
| title-xl | `clamp(3.75rem, 12vw, 12rem)` / .86 | Name card |
| title-l | `clamp(3rem, 7.2vw, 7.75rem)` / .92 | Film titles |
| title-m | `clamp(2.25rem, 4.4vw, 4.25rem)` / 1 | Section titles, intertitles |
| line | `clamp(1.25rem, 1.7vw, 1.7rem)` / 1.4 | Loglines (italic 400) |
| body | `1.0625rem` / 1.65 | Paragraphs (Archivo 350) |
| small | `.8125rem` / 1.5 | Credits, captions |
| label | `.75rem` / 1.3 | Counters and small labels, sentence case |

Measure 60–68 characters.

## Spacing

4-based scale: 4, 8, 12, 16, 24, 32, 48, 64, 96, 128, 192. Page margin `--m: clamp(20px, 3.4vw, 52px)`. Film scenes are `100svh`. Text columns max `34rem`.

## Shape and depth

- **Screen**: a rectangle with radius 0 — a projection.
- **Arch**: 9:16 with a round head (`999px 999px 0 0`) for the film index and the stills — the house motif.
- **Pills**: radius 999px for buttons.
- No drop shadows. Depth comes from light only: the ambient glow, a vignette and film grain.

## Motion

- Ease `cubic-bezier(.2,.7,.1,1)` ("lamp"). 160ms hover, 600ms reveal, 900ms scene.
- **Scene in**: the screen fades up from black like a projector lamp (brightness .15 → 1, scale 1.03 → 1) and its text rises 12px. CSS scroll-driven animations, with an IntersectionObserver fallback.
- **Page change**: cross-document view transition; the screen on the reel becomes the player on the screening page.
- **Grain**: fixed SVG noise, 6% overlay.
- **Reduced motion**: no scroll-driven or page-change motion, no autoplay; posters with a play button.

## Components

- **Header**: name mark left, links right (Films, About, Contact); over the reel, a counter `03 / 13`.
- **Buttons**: primary (ink pill, room text) "Watch with sound"; secondary (hairline pill); quiet (underlined link). States: hover, focus ring, active scale .98, disabled 40%.
- **Scene**: screen + ambient glow + reel number + title + logline + runtime and tags + actions.
- **Reel index**: every film as number, title and runtime; an arch thumbnail plays a preview on hover or focus.
- **Screening page**: player with custom controls (play/pause, scrub, time, mute, fullscreen), title card, logline, credits, tags, stills with a lightbox, commission line, previous/next film.
- **Intertitle**: a centred card between scenes, like a silent-film title.
- **End credits**: about, process and figures set as credits; contact is the final title card; the footer is the last frame.

## Imagery

- Posters 720×1280 JPEG ≤ 150 KB; stills 1080×1920 JPEG ≤ 250 KB; preview loops 720×1280 H.264, muted, about 10 s, ≤ 1.5 MB; full films 1080×1920 H.264 ≤ 15 MB.
- Inline SVG glyphs only (play, pause, sound, fullscreen, arrows). No stock imagery, no decorative gradients — only light.
