/**
 * The copy of a save kept on the server. The game itself lives in the
 * player's browser; the server copy is only a backup the admin panel reads
 * (the player's progress, payments, a few recent matches for highlights).
 *
 * A whole save carries every match's line-ups, ratings and replay input and
 * all 48 squads: megabytes after a few seasons. Sending and storing that on
 * every training day overloaded the database, so the server keeps this:
 *  - the persona, the account, the story;
 *  - every season with its table and results, without fixtures, other leagues or player lines;
 *  - every match's score and the persona's numbers; only the latest few keep
 *    their events (the admin marks highlights on them);
 *  - the clubs without their squads.
 *
 * Nothing is ever read back into the game from this copy.
 */
import type { Club, GameState, Match } from './types';

/** Matches that keep their events (for the admin's highlights). */
export const SERVER_COPY_EVENTS = 3;

export function serverCopy(state: GameState): GameState {
  const recent = new Set(
    Object.values(state.matches)
      .sort((a, b) => b.seasonId.localeCompare(a.seasonId, undefined, { numeric: true }) || b.week - a.week)
      .slice(0, SERVER_COPY_EVENTS)
      .map((m) => m.id),
  );
  const matches: Record<string, Match> = {};
  for (const [id, m] of Object.entries(state.matches)) {
    matches[id] = {
      id: m.id,
      seasonId: m.seasonId,
      week: m.week,
      seed: m.seed,
      homeId: m.homeId,
      awayId: m.awayId,
      score: m.score,
      personaSide: m.personaSide,
      personaStats: m.personaStats,
      events: recent.has(id) ? m.events : [],
    };
  }
  // the admin panel needs the table and the results only (the game keeps the rest in the browser)
  const seasons = state.seasons.map((s) => ({ ...s, fixtures: [], players: undefined, others: undefined }));
  const clubs: Record<string, Club> = {};
  for (const [id, c] of Object.entries(state.clubs)) clubs[id] = { ...c, squad: [] };
  return { ...state, matches, seasons, clubs };
}
