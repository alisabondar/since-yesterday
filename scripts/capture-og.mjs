// Screenshots the Today page into src/web/public/og.png (1200x630), the link-preview image.
// Needs a running web app that can reach Supabase, e.g. `npx vite` with VITE_SUPABASE_URL and
// VITE_SUPABASE_PUBLISHABLE_KEY set (both public by design). Playwright is NOT a project dependency:
//   DEMO_DEPS=/tmp/sy-demo node scripts/capture-og.mjs [http://localhost:5173]
// The page is opened as an onboarded reader following the default packs, in light mode.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const deps = process.env.DEMO_DEPS;
if (!deps) throw new Error('Set DEMO_DEPS to a folder where playwright or playwright-core is installed.');
const require = createRequire(`${deps}/`);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('playwright-core')); }

const BASE = process.argv[2] ?? 'http://localhost:5173';
const OUT = fileURLToPath(new URL('../src/web/public/og.png', import.meta.url));
const READER = {
  onboarded: true,
  packs: ['ai-news', 'community', 'engineering', 'podcasts', 'tools'],
  topics: ['ai', 'dev-tools'],
  keywords: [],
};

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1, colorScheme: 'light' });
await page.addInitScript((state) => localStorage.setItem('since-yesterday:v2', JSON.stringify(state)), READER);
// The masthead greets by time of day; capture it as the morning read it is meant to be.
const morning = new Date(); morning.setHours(7, 30, 0, 0);
await page.clock.setFixedTime(morning);
await page.goto(`${BASE}/#/`);
await page.waitForSelector('h1');
await page.waitForFunction(() => document.querySelectorAll('main article, main li, main h2').length > 0, null, { timeout: 30000 }).catch(() => {});
await page.waitForTimeout(1500);
await page.screenshot({ path: OUT });
await browser.close();
console.log(`wrote ${OUT}`);
