import { existsSync, mkdirSync, renameSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';

export interface Paths { home: string; db: string; config: string; env: string; backups: string }

/** Names used before the rename to Since Yesterday. Installs that still have them are moved over once. */
const LEGACY_HOME_ENV = 'DAILY_DIFF_HOME';
const LEGACY_HOME_DIR = '.daily-diff';
const LEGACY_DB = 'daily-diff.db';

export function paths(): Paths {
  const override = process.env.SINCE_YESTERDAY_HOME || process.env[LEGACY_HOME_ENV];
  const home = resolve(override || join(homedir(), '.since-yesterday'));
  if (!override) moveLegacyHome(home);
  const db = join(home, 'since-yesterday.db');
  moveLegacyDb(home, db);
  const backups = join(home, 'backups');
  mkdirSync(backups, { recursive: true });
  return { home, db, config: join(home, 'config.json'), env: join(home, '.env'), backups };
}

/** ~/.daily-diff becomes ~/.since-yesterday, unless the new one already exists. */
function moveLegacyHome(home: string): void {
  const legacy = join(homedir(), LEGACY_HOME_DIR);
  if (!existsSync(home) && existsSync(legacy)) renameSync(legacy, home);
}

/** daily-diff.db becomes since-yesterday.db, with its WAL and shared-memory files so no committed write is lost. */
function moveLegacyDb(home: string, db: string): void {
  const legacy = join(home, LEGACY_DB);
  if (existsSync(db) || !existsSync(legacy)) return;
  for (const suffix of ['-wal', '-shm']) if (existsSync(legacy + suffix)) renameSync(legacy + suffix, db + suffix);
  renameSync(legacy, db);
}
