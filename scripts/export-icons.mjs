// Rasterizes src/web/public/favicon.svg (the Dawn tile) into the PNG icons browsers and iOS ask for.
// Playwright is NOT a project dependency. Point DEMO_DEPS at a folder that has `playwright` or
// `playwright-core` installed (with Chromium), the same way scripts/record-demo.mjs works:
//   DEMO_DEPS=/tmp/sy-demo node scripts/export-icons.mjs
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const deps = process.env.DEMO_DEPS;
if (!deps) throw new Error('Set DEMO_DEPS to a folder where playwright or playwright-core is installed.');
const require = createRequire(`${deps}/`);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('playwright-core')); }

const pub = (f) => fileURLToPath(new URL(`../src/web/public/${f}`, import.meta.url));
const svg = readFileSync(pub('favicon.svg'), 'utf8');
const TARGETS = [[180, 'apple-touch-icon.png'], [512, 'icon-512.png']];

const browser = await chromium.launch();
for (const [size, name] of TARGETS) {
  const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
  const src = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
  await page.setContent(`<html><body style="margin:0;background:transparent"><img src="${src}" width="${size}" height="${size}" style="display:block"></body></html>`);
  await page.waitForFunction(() => document.images[0]?.complete);
  await page.screenshot({ path: pub(name), omitBackground: true });
  await page.close();
  console.log(`wrote ${pub(name)} (${size}x${size})`);
}
await browser.close();
