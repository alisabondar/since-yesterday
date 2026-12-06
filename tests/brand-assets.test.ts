import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';

const pub = (f: string) => new URL(`../src/web/public/${f}`, import.meta.url);

/** Width and height from a PNG's IHDR chunk (big-endian at bytes 16 and 20). */
function pngSize(file: URL): { width: number; height: number } {
  const b = readFileSync(file);
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
}

/** RGBA of the top-left pixel of an 8-bit RGB or RGBA PNG. The first pixel of the first row is stored raw under every PNG filter. */
function cornerPixel(file: URL): [number, number, number, number] {
  const b = readFileSync(file);
  const rgba = b[25] === 6;
  const idat: Buffer[] = [];
  for (let i = 8; i < b.length; ) {
    const len = b.readUInt32BE(i), type = b.toString('ascii', i + 4, i + 8);
    if (type === 'IDAT') idat.push(b.subarray(i + 8, i + 8 + len));
    i += 12 + len;
  }
  const px = inflateSync(Buffer.concat(idat));
  return [px[1], px[2], px[3], rgba ? px[4] : 255];
}
const cornerAlpha = (file: URL) => cornerPixel(file)[3];

describe('brand assets', () => {
  it('favicon is the Dawn tile: Golden hour in light mode, Before sunrise in dark mode', () => {
    const svg = readFileSync(pub('favicon.svg'), 'utf8');
    for (const c of ['#fcf4de', '#f4d28a', '#eaa24f', '#d0664a', '#2b2e28', '#9aa391', '#c9cbbd']) expect(svg).toContain(c); // golden
    for (const c of ['#3c4064', '#d99a8f', '#f7c96e', '#ee8a5c', '#2f3140', '#f3f1ea', '#8f93a8']) expect(svg).toContain(c); // dawn
    expect(svg).toMatch(/@media \(prefers-color-scheme: dark\)/);
    expect(svg).not.toContain('#e07a6e'); // old diff-bar red
    expect(svg).not.toContain('#7fc98f'); // old diff-bar green
    expect(svg).toMatch(/viewBox="0 0 64 64"/);
  });

  it('apple-touch-icon is 180x180 and 512 icon is 512x512', () => {
    expect(pngSize(pub('apple-touch-icon.png'))).toEqual({ width: 180, height: 180 });
    expect(pngSize(pub('icon-512.png'))).toEqual({ width: 512, height: 512 });
  });

  it('index.html links every icon relatively', () => {
    const html = readFileSync(new URL('../src/web/index.html', import.meta.url), 'utf8');
    expect(html).toContain('<link rel="apple-touch-icon" href="./apple-touch-icon.png" />');
    for (const [, href] of html.matchAll(/<link rel="(?:icon|apple-touch-icon)"[^>]*href="([^"]+)"/g)) expect(href.startsWith('./')).toBe(true);
  });

  it('og image is 1200x630', () => expect(pngSize(pub('og.png'))).toEqual({ width: 1200, height: 630 }));

  it('iOS icon is opaque to the corners (iOS rounds it and fills transparency with black)', () => {
    expect(cornerAlpha(pub('apple-touch-icon.png'))).toBe(255);
  });

  it('iOS icon is the golden (light mode) tile', () => {
    const [r, g, b] = cornerPixel(pub('apple-touch-icon.png'));
    // top of the golden sky is #fcf4de; allow a little for rendering
    expect(Math.abs(r - 0xfc) + Math.abs(g - 0xf4) + Math.abs(b - 0xde)).toBeLessThan(24);
  });

  it('dark mode is Ink navy', () => {
    const css = readFileSync(new URL('../src/web/styles.css', import.meta.url), 'utf8');
    const dark = css.slice(css.indexOf('@media (prefers-color-scheme: dark)'));
    expect(dark).toMatch(/--color-neutral-950: #151a24;/);
    expect(dark).toMatch(/--color-neutral-100: #e9edf4;/);
  });
});

