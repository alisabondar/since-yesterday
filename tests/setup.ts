import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, vi } from 'vitest';

beforeEach(() => {
  // Key/LLM_* lookup reads ./.env; never let a test see the developer's real one.
  vi.spyOn(process, 'cwd').mockReturnValue(mkdtempSync(join(tmpdir(), 'sy-cwd-')));
  // Anything that resolves the data dir gets a temp one, so no test reads or moves the developer's real data.
  process.env.SINCE_YESTERDAY_HOME = mkdtempSync(join(tmpdir(), 'sy-home-'));
});
