# Dawn Identity Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace Since Yesterday's diff-bars icon with the Dawn tile ("Before sunrise" colors) everywhere it shows, and regenerate the link-preview image with the new name and masthead.

**Architecture:** One hand-written SVG (`favicon.svg`) is the source of the mark; a script rasterizes it to PNGs for iOS and large icons; a second script screenshots the running demo app's Today page into `og.png`. The masthead already renders `favicon.svg`, so no component changes.

**Tech Stack:** Vite + React web app, Vitest, Node ESM scripts, Playwright (not a project dependency; borrowed the way `scripts/record-demo.mjs` does).

**Spec:** `docs/superpowers/specs/2026-12-05-dawn-identity-design.md`

## Global Constraints

- Colors, exactly: sky `#3c4064` → `#d99a8f` (top to bottom), sun `#f7c96e` → `#ee8a5c`, ground `#2f3140`, horizon `#f3f1ea`, page lines `#8f93a8`, tile edge `#2f3140`.
- Shapes, exactly (64-unit viewBox): rounded tile `rx 14`; sun circle centre (32, 40) radius 14, clipped to y < 40; ground from y = 40 down; horizon `M10 40h44` stroke 3.4 round caps; page lines `M20 48h24M24 54h16` stroke 3 round caps.
- No change to the page palette, fonts or any component (spec non-goals).
- Asset links in `index.html` stay relative (`./…`), because GitHub Pages serves the app under `/since-yesterday/`.
- Playwright stays out of `package.json`; scripts load it from `DEMO_DEPS` like `record-demo.mjs`.
- `npm run typecheck`, `npm test`, `npm run build` and `sh scripts/check-bundle.sh` pass at the end.

## Review Focus

1. A 16 px tab icon in a dark browser tab bar should still show a sun over a horizon, not a dark smudge (Task 1, visual check at 16 px on light and dark).
2. An iPhone "Add to Home Screen" should get the Dawn tile, not a page screenshot (Task 2 test: `apple-touch-icon.png` exists, is 180×180 and is linked).
3. The GitHub Pages copy under `/since-yesterday/` should load every icon (Task 2 test: every icon `href` in `index.html` starts with `./`).
4. A LinkedIn or Slack crawler fetching `https://sinceyesterday.io/og.png` should get a 1200×630 image that says "Since Yesterday" (Task 3 test on dimensions; visual check of the text).
5. The masthead in dark mode should show the tile cleanly on the dark page (Task 1, visual check with dark mode on).

---

### Task 1: The Dawn tile as `favicon.svg`

**Files:**
- Modify: `src/web/public/favicon.svg` (replace entirely)
- Test: `tests/brand-assets.test.ts` (create)

**Interfaces:**
- Produces: `src/web/public/favicon.svg`, the single source of the mark, read by Task 2's script and by `Today.tsx` (unchanged).

- [ ] **Step 1: Write the failing test** in `tests/brand-assets.test.ts`:

```ts
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const pub = (f: string) => new URL(`../src/web/public/${f}`, import.meta.url);

describe('brand assets', () => {
  it('favicon is the Dawn tile in Before-sunrise colors', () => {
    const svg = readFileSync(pub('favicon.svg'), 'utf8');
    for (const c of ['#3c4064', '#d99a8f', '#f7c96e', '#ee8a5c', '#2f3140', '#f3f1ea', '#8f93a8']) expect(svg).toContain(c);
    expect(svg).not.toContain('#e07a6e'); // old diff-bar red
    expect(svg).not.toContain('#7fc98f'); // old diff-bar green
    expect(svg).toMatch(/viewBox="0 0 64 64"/);
  });
});
```

- [ ] **Step 2: Run it and see it fail:** `npx vitest run tests/brand-assets.test.ts` → FAIL (old colors present).

- [ ] **Step 3: Replace `favicon.svg`** with the tile built from the Global Constraints. Use gradient ids that won't clash when the SVG is inlined elsewhere (`sy-sky`, `sy-sun`, `sy-up`, `sy-tile`); keep it free of fonts and scripts.

- [ ] **Step 4: Run the test:** `npx vitest run tests/brand-assets.test.ts` → PASS.

- [ ] **Step 5: Visual check.** `npx vite --port 5199`, open `/`, finish onboarding locally, and check: the tab icon at 16 px in a light and a dark browser theme; the Today masthead in light and dark mode (Settings → theme, or the OS setting). The sun must read as a sun at 16 px.

- [ ] **Step 6: Commit:** `git add src/web/public/favicon.svg tests/brand-assets.test.ts && git commit -m "Dawn tile replaces the diff-bars icon"`

### Task 2: PNG icons for iOS and large sizes

**Files:**
- Create: `scripts/export-icons.mjs`
- Create: `src/web/public/apple-touch-icon.png` (180×180), `src/web/public/icon-512.png` (512×512), both generated
- Modify: `src/web/index.html` (add icon links after the existing `<link rel="icon" …>` on line 6)
- Test: `tests/brand-assets.test.ts` (extend)

**Interfaces:**
- Consumes: `src/web/public/favicon.svg` (Task 1).
- Produces: `pngSize(file: URL): { width: number; height: number }` as a test helper in `tests/brand-assets.test.ts` (reads the PNG IHDR: width at byte 16, height at byte 20, big-endian), reused by Task 3.

- [ ] **Step 1: Write the failing tests:**

```ts
it('apple-touch-icon is 180x180 and 512 icon is 512x512', () => {
  expect(pngSize(pub('apple-touch-icon.png'))).toEqual({ width: 180, height: 180 });
  expect(pngSize(pub('icon-512.png'))).toEqual({ width: 512, height: 512 });
});
it('index.html links every icon relatively', () => {
  const html = readFileSync(new URL('../src/web/index.html', import.meta.url), 'utf8');
  expect(html).toContain('<link rel="apple-touch-icon" href="./apple-touch-icon.png" />');
  for (const [, href] of html.matchAll(/<link rel="(?:icon|apple-touch-icon)"[^>]*href="([^"]+)"/g)) expect(href.startsWith('./')).toBe(true);
});
```

- [ ] **Step 2: Run and see both fail** (files and link missing).

- [ ] **Step 3: Write `scripts/export-icons.mjs`:** loads Playwright from `DEMO_DEPS` (accept either `playwright` or `playwright-core` there), opens a page sized to each target, renders `favicon.svg` as an `<img>` at that size on a transparent background, and writes the PNG with `omitBackground: true`. Sizes: 180 → `apple-touch-icon.png`, 512 → `icon-512.png`. Header comment documents the run command, mirroring `record-demo.mjs`.

- [ ] **Step 4: Run it:** `DEMO_DEPS=<folder with playwright> node scripts/export-icons.mjs` → prints both paths. (On this machine `~/Projects/florascape/node_modules` has `playwright-core` with Chromium installed.)

- [ ] **Step 5: Add the link** `<link rel="apple-touch-icon" href="./apple-touch-icon.png" />` to `index.html`.

- [ ] **Step 6: Run the tests** → PASS. Open both PNGs and confirm they match the SVG.

- [ ] **Step 7: Commit:** `git add scripts/export-icons.mjs src/web/public/*.png src/web/index.html tests/brand-assets.test.ts && git commit -m "PNG icons for iOS and large sizes"`

### Task 3: A new link-preview image

**Files:**
- Create: `scripts/capture-og.mjs`
- Modify: `src/web/public/og.png` (regenerated, 1200×630)
- Modify: `src/web/index.html` only if `og:image:alt` no longer describes the image
- Test: `tests/brand-assets.test.ts` (extend)

**Interfaces:**
- Consumes: `pngSize` (Task 2); the demo app from `npm run demo` (seeds `.demo-home`, serves the local app).

- [ ] **Step 1: Add a size guard:** `it('og image is 1200x630', () => expect(pngSize(pub('og.png'))).toEqual({ width: 1200, height: 630 }))`. The current image may already pass it; the content is checked by eye in Step 5.

- [ ] **Step 2: Write `scripts/capture-og.mjs`:** loads Playwright from `DEMO_DEPS`; takes the app URL as its first argument (default `http://127.0.0.1:4242`); opens `${url}/#/` at a 1200×630 viewport with `deviceScaleFactor: 1`, light color scheme; waits for the `h1`; screenshots the viewport to `src/web/public/og.png`.

- [ ] **Step 3: Capture:** in one terminal `npm run demo`; in another `DEMO_DEPS=… node scripts/capture-og.mjs`. Stop the demo server afterwards.

- [ ] **Step 4: Run the tests** → PASS.

- [ ] **Step 5: Visual check:** open `og.png`. It must show the Dawn tile and "Since Yesterday" in the masthead and real story rows below, like the current image. Update `og:image:alt` in `index.html` if its wording no longer matches.

- [ ] **Step 6: Commit:** `git add scripts/capture-og.mjs src/web/public/og.png src/web/index.html tests/brand-assets.test.ts && git commit -m "New link-preview image with the Dawn masthead"`

### Task 4: Full check

- [ ] **Step 1:** `npm run typecheck && npm test && npm run build && sh scripts/check-bundle.sh` → all pass; `ls dist/web/favicon.svg dist/web/apple-touch-icon.png dist/web/icon-512.png dist/web/og.png` lists all four.
- [ ] **Step 2:** Mark the spec's status line "Implemented (2026-12-05)" and commit it with the plan.
