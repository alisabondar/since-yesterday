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
