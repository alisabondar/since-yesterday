import { z } from 'zod';
import { TOPICS, type Topic } from '../../shared/enums.js';

export interface LocalFavorite { key: string; createdAt: number; tags: string[] }
/** topic and sourceKey are copied from the story so the down-rank still applies on later days. */
export interface LocalFeedback { key: string; kind: 'less_like_this'; createdAt: number; topic: Topic; sourceKey: string | null }
export interface LocalRead { date: string; finishedAt: number | null; quizCorrect: number | null; quizTotal: number | null }

/** Everything a viewer's copy of the app knows about them. Lives in localStorage; synced to Supabase once signed in. */
export interface LocalState {
  onboarded: boolean;
  packs: string[];
  disabledSources: string[];
  topics: Topic[];
  keywords: string[];
  highlightsCap: number;
  relevanceThreshold: number;
  /** ms epoch of the last settings change (not favorites/feedback/reads), for sync. */
  updatedAt: number;
  favorites: LocalFavorite[];
  feedback: LocalFeedback[];
  reads: LocalRead[];
}

export const STORAGE_KEY = 'since-yesterday:v2';
/** The id of the user whose first sign-in merge ran on this device (see syncOnSignIn). */
export const SYNCED_KEY = 'since-yesterday:synced-user';

/** Before the rename to Since Yesterday every key started with `daily-diff:`. */
const LEGACY_PREFIX = 'daily-diff:';
const LEGACY_MOVES: [from: string, to: string][] = [['daily-diff:v2', STORAGE_KEY], ['daily-diff:synced-user', SYNCED_KEY]];

/**
 * One-time move from the old key names: the state and the synced-user marker are copied unless the new key is
 * already set, then every `daily-diff:` key is removed. Cached days aren't copied; they are refetched on demand.
 * Call it before loadLocal. A storage error stops it and leaves the remaining old keys for the next visit.
 */
export function migrateLegacyKeys(storage: Pick<Storage, 'length' | 'key' | 'getItem' | 'setItem' | 'removeItem'> | null): void {
  if (!storage) return;
  try {
    const legacy: string[] = [];
    for (let i = 0; i < storage.length; i++) {
      const k = storage.key(i);
      if (k?.startsWith(LEGACY_PREFIX)) legacy.push(k);
    }
    const kept = new Set(LEGACY_MOVES.map(([from]) => from));
    // drop the old day cache first, so the copies below have room
    for (const k of legacy) if (!kept.has(k)) storage.removeItem(k);
    for (const [from, to] of LEGACY_MOVES) {
      const value = storage.getItem(from);
      if (value === null) continue;
      if (storage.getItem(to) === null) storage.setItem(to, value);
      storage.removeItem(from);
    }
  } catch {
    // blocked or full storage: the app still runs on whatever loads
  }
}

export const DEFAULT_STATE: LocalState = {
  onboarded: false, packs: [], disabledSources: [], topics: [], keywords: [], highlightsCap: 6, relevanceThreshold: 5,
  updatedAt: 0, favorites: [], feedback: [], reads: [],
};

/** Reads the state; a missing, corrupt or unreadable value gives the defaults. */
const D = () => DEFAULT_STATE;
const Schema = z.object({
  onboarded: z.boolean().default(D().onboarded),
  packs: z.array(z.string()).default([]),
  disabledSources: z.array(z.string()).default([]),
  topics: z.array(z.enum(TOPICS)).default([]),
  keywords: z.array(z.string()).default([]),
  highlightsCap: z.number().int().min(4).max(20).default(D().highlightsCap),
  relevanceThreshold: z.number().int().min(0).max(10).default(D().relevanceThreshold),
  updatedAt: z.number().default(0),
  favorites: z.array(z.object({ key: z.string(), createdAt: z.number(), tags: z.array(z.string()) })).default([]),
  feedback: z.array(z.object({ key: z.string(), kind: z.literal('less_like_this'), createdAt: z.number(), topic: z.enum(TOPICS), sourceKey: z.string().nullable() })).default([]),
  reads: z.array(z.object({ date: z.string(), finishedAt: z.number().nullable(), quizCorrect: z.number().nullable(), quizTotal: z.number().nullable() })).default([]),
});

export function loadLocal(storage: Pick<Storage, 'getItem'> | null): LocalState {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_STATE);
    const parsed = Schema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : structuredClone(DEFAULT_STATE);
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

/** Writes the state; storage errors are ignored (the in-memory state still works for this visit). */
export function saveLocal(storage: Pick<Storage, 'setItem'> | null, state: LocalState): void {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // private mode, quota or blocked storage: keep going with the in-memory state
  }
}
