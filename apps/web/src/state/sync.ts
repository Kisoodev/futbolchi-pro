/**
 * The server's backup of the save (read only by the admin panel). The game
 * itself is saved in the browser at every step; the backup is sent light
 * (engine serverCopy: no replays, no squads) and at most once a minute, plus
 * when the page is hidden, so the database is not flooded.
 */
import { serverCopy, type GameState } from '@futbolchi/engine';
import { api } from './api';
import { getUserId } from './store';

export const SYNC_EVERY_MS = 60_000;

let pending: GameState | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;
let lastSent = 0;

function flush() {
  if (timer) clearTimeout(timer);
  timer = null;
  if (!pending) return;
  const state = pending;
  pending = null;
  lastSent = Date.now();
  void api.syncSave(getUserId(), serverCopy(state));
}

/** Queues the latest state; it is sent within a minute (or when the page is hidden). */
export function scheduleSync(state: GameState): void {
  pending = state;
  if (timer) return;
  const wait = Math.max(0, lastSent + SYNC_EVERY_MS - Date.now());
  timer = setTimeout(flush, wait);
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush();
  });
}
