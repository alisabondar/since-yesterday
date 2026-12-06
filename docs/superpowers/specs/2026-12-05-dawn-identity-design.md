# Dawn: Since Yesterday's logo

Status: implemented (2026-12-05)

## Why

Daily Diff became Since Yesterday: "a lightweight newsletter for those in the tech field." The old icon (red and green diff bars) was the last piece that still said "diff". The new mark is a sunrise over a page: a new day, one calm read of what changed.

## What Alisa chose

- The **Dawn sky** shapes, original version: sun half-risen behind a horizon, two short page lines below, in a rounded tile.
- **Light mode: "Golden hour"** (chosen 2026-12-05, after the first version shipped): yellow sky (`#fcf4de` → `#f4d28a`), orange sun (`#eaa24f` → `#d0664a`), paper ground (`#f3f1ea`), ink horizon (`#2b2e28`), sage lines (`#9aa391`), edge `#c9cbbd`.
- **Dark mode: "Before sunrise"**: indigo-to-pink sky (`#3c4064` → `#d99a8f`), gold-to-coral sun (`#f7c96e` → `#ee8a5c`), dark ground (`#2f3140`), paper horizon (`#f3f1ea`), muted lines (`#8f93a8`).
- One `favicon.svg` switches between them with `prefers-color-scheme`, which is also how the app picks its own dark mode. The iPhone icon and the link preview are single images, so they use Golden hour.
- **Dark-mode page: "Ink navy"** (chosen 2026-12-05, round 8): the dark page moves from warm sage-black to navy (`#151a24` ground, `#e9edf4` text) so it sits with the Before-sunrise icon. Light mode is unchanged. This overrides the non-goal below for dark mode only.
- Mockups: round 4 of the brainstorm (option 7), round 6 (light and dark side by side) and round 8 (dark backgrounds).

## Goals

1. `src/web/public/favicon.svg` becomes the Dawn tile. The Today masthead already shows `favicon.svg` beside "Since Yesterday" (`Today.tsx`), so the masthead updates with it.
2. PNG icons for places that don't take SVG: `apple-touch-icon.png` (180 px) and a 512 px icon.
3. A new link-preview image (`src/web/public/og.png`, 1200×630) showing "Since Yesterday".

## Non-goals

- No change to the page's look: sage paper, Optima and the topic colors stay.
- No separate dark-mode icon (the tile carries its own background).
- No re-recorded demo video (Alisa does that).

## Anti-goals

- A tile that turns to mud at 16 px. The sun and horizon must stay readable in a browser tab, light and dark.

## Constraints

- The scrub, the CLI and the hosted build are untouched; this is static assets plus `index.html` links.
- `scripts/check-bundle.sh` must still pass.

## Approaches considered

1. **One SVG tile plus exported PNGs** (chosen). The SVG serves modern browsers and the masthead; PNGs cover iOS and social cards.
2. PNG only. Simpler, but blurry on high-density screens and in the masthead.

## Proposed details (Claude's calls; Alisa to confirm or change)

- **Link preview:** a fresh screenshot of the Today page with the new masthead, same style as the current image, so LinkedIn shows the real product. (The alternative is a designed card: the big tile, the name and "a calm morning read" on the twilight colors.)
- **Masthead size:** stays as today (0.8 em beside the title); the tile's own rounded corners replace the old square icon's.

## Left to the builder

PNG export method, exact `<link>` tags, and nudging the 16 px rendering if a line blurs.

## Done when

sinceyesterday.io shows the Dawn tile in the tab and the masthead; the link preview shows "Since Yesterday"; typecheck, tests, build and the bundle check pass; Alisa has seen it live.
