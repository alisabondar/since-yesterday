import { describe, expect, it } from 'vitest';
import { createSupabaseScrubStore } from '../src/scrub/supabase-store.js';

/** A PostgREST stand-in that, like Supabase, returns at most 1,000 rows per request and honours offset/limit. */
function fakeRest(rows: Record<string, unknown>[]): typeof fetch {
  return (async (input: RequestInfo | URL) => {
    const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url);
    const offset = Number(url.searchParams.get('offset') ?? 0);
    const limit = Math.min(Number(url.searchParams.get('limit') ?? 1000), 1000);
    const page = rows.slice(offset, offset + limit);
    return new Response(JSON.stringify(page), { status: 200, headers: { 'content-type': 'application/json' } });
  }) as typeof fetch;
}

describe('supabase scrub store', () => {
  it('recentStories returns every row in the look-back, past the 1,000-row cap', async () => {
    const rows = Array.from({ length: 2500 }, (_, i) => ({
      key: `k${String(i).padStart(5, '0')}`, date: '2026-12-15', title: `Story ${i}`, links: [{ url: `https://example.com/${i}` }],
    }));
    const store = createSupabaseScrubStore('http://127.0.0.1:1', 'test-key', fakeRest(rows));
    const recent = await store.recentStories('2026-12-09', '2026-12-16');
    expect(recent).toHaveLength(2500);
    expect(new Set(recent.map((r) => r.key)).size).toBe(2500);
  });
});
