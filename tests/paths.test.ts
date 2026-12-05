import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { openDb } from '../src/db/client.js';
import { runMigrations } from '../src/db/migrate.js';
import { sources } from '../src/db/schema.js';
import { paths } from '../src/paths.js';

// Each test gets its own fake user home; no override unless the test sets one.
let userHome: string;
const realHome = process.env.HOME;
beforeEach(() => {
  userHome = mkdtempSync(join(tmpdir(), 'sy-user-'));
  process.env.HOME = userHome;
  delete process.env.SINCE_YESTERDAY_HOME;
  delete process.env.DAILY_DIFF_HOME;
});
afterEach(() => {
  process.env.HOME = realHome;
  delete process.env.DAILY_DIFF_HOME;
});

const legacyHome = () => join(userHome, '.daily-diff');
const newHome = () => join(userHome, '.since-yesterday');

/** A data dir as the app left it before the rename. */
function seedLegacy(dir: string) {
  mkdirSync(join(dir, 'backups'), { recursive: true });
  writeFileSync(join(dir, 'daily-diff.db'), 'db');
  writeFileSync(join(dir, 'daily-diff.db-wal'), 'wal');
  writeFileSync(join(dir, 'config.json'), '{"onboarded":true}');
  writeFileSync(join(dir, '.env'), 'ANTHROPIC_API_KEY=k');
  writeFileSync(join(dir, 'backups', 'daily-diff-0.0.1-1.db'), 'backup');
}

test('with no override and no old data, the data dir is ~/.since-yesterday', () => {
  const p = paths();
  expect(p.home).toBe(newHome());
  expect(p.db).toBe(join(newHome(), 'since-yesterday.db'));
  expect(existsSync(p.backups)).toBe(true);
  expect(existsSync(legacyHome())).toBe(false);
});

test('~/.daily-diff moves to ~/.since-yesterday once, and its DB file is renamed', () => {
  seedLegacy(legacyHome());
  const p = paths();
  expect(p.home).toBe(newHome());
  expect(existsSync(legacyHome())).toBe(false);
  expect(readFileSync(p.db, 'utf8')).toBe('db');
  expect(readFileSync(`${p.db}-wal`, 'utf8')).toBe('wal');
  expect(existsSync(join(p.home, 'daily-diff.db'))).toBe(false);
  expect(existsSync(join(p.home, 'daily-diff.db-wal'))).toBe(false);
  expect(readFileSync(p.config, 'utf8')).toBe('{"onboarded":true}');
  expect(readFileSync(p.env, 'utf8')).toBe('ANTHROPIC_API_KEY=k');
  expect(existsSync(join(p.backups, 'daily-diff-0.0.1-1.db'))).toBe(true);
  // a second call finds nothing left to move
  expect(paths()).toEqual(p);
  expect(readFileSync(p.db, 'utf8')).toBe('db');
});

test('an old SQLite database is still readable after the move', () => {
  mkdirSync(legacyHome());
  const old = openDb(join(legacyHome(), 'daily-diff.db'));
  runMigrations(old);
  old.insert(sources).values({ kind: 'rss', type: 'blog', title: 'Kept', url: 'https://k.dev', feedUrl: 'https://k.dev/feed' }).run();
  old.$client.close();
  const db = openDb(paths().db);
  expect(db.select().from(sources).all().map((s) => s.title)).toEqual(['Kept']);
  db.$client.close();
});

test('nothing moves when ~/.since-yesterday already exists', () => {
  seedLegacy(legacyHome());
  mkdirSync(newHome());
  writeFileSync(join(newHome(), 'since-yesterday.db'), 'new');
  const p = paths();
  expect(readFileSync(p.db, 'utf8')).toBe('new');
  expect(readFileSync(join(legacyHome(), 'daily-diff.db'), 'utf8')).toBe('db');
});

test('with SINCE_YESTERDAY_HOME set, ~/.daily-diff is left alone but a daily-diff.db inside the override is renamed', () => {
  seedLegacy(legacyHome());
  const override = mkdtempSync(join(tmpdir(), 'sy-override-'));
  writeFileSync(join(override, 'daily-diff.db'), 'docker');
  process.env.SINCE_YESTERDAY_HOME = override;
  const p = paths();
  expect(p.home).toBe(override);
  expect(readFileSync(p.db, 'utf8')).toBe('docker');
  expect(existsSync(join(override, 'daily-diff.db'))).toBe(false);
  expect(readFileSync(join(legacyHome(), 'daily-diff.db'), 'utf8')).toBe('db');
  expect(existsSync(newHome())).toBe(false);
});

test('the old DAILY_DIFF_HOME is still honored, and SINCE_YESTERDAY_HOME wins over it', () => {
  const old = mkdtempSync(join(tmpdir(), 'sy-legacy-env-'));
  seedLegacy(old);
  process.env.DAILY_DIFF_HOME = old;
  const p = paths();
  expect(p.home).toBe(old);
  expect(readFileSync(p.db, 'utf8')).toBe('db');
  const preferred = mkdtempSync(join(tmpdir(), 'sy-env-'));
  process.env.SINCE_YESTERDAY_HOME = preferred;
  expect(paths().home).toBe(preferred);
});
