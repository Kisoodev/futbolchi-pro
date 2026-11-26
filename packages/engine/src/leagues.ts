/**
 * Every league plays every week (docs/SEASON.md).
 *
 * The persona's league is played by the full match engine (season.ts). The
 * other leagues get a quick, deterministic score model on the clubs'
 * strengths (QUICK_SIM), so every league has a real table with real points,
 * and promotion and relegation come from those tables.
 *
 * Fixtures of a league are never stored for the other leagues: they are made
 * again from the season seed whenever they are needed (same input → same
 * fixtures), which keeps saves small.
 */
import * as C from './constants';
import { applyResult, clubAvg, doubleRoundRobin, emptyTable } from './league';
import { createRng, hashSeed, type Rng } from './rng';
import type { Club, Fixture, Season, TableRow, Tier } from './types';

/** The league the season was created for (older saves cannot have changed it). */
export const startTierOf = (s: Season): Tier => s.startTier ?? s.tier;

/**
 * Fixtures of one league this season. The persona's starting league keeps the
 * fixtures made when the season was created; the others use their own seed.
 */
export function leagueFixtures(season: Season, tier: Tier, clubIds: string[]): Fixture[] {
  const ids = clubIds.slice().sort();
  const seed = tier === startTierOf(season) ? season.seed : hashSeed(season.seed, 'league', tier);
  return doubleRoundRobin(ids, season.id, seed);
}

/** Poisson sample (Knuth; the means here are small). */
function poisson(rng: Rng, mean: number): number {
  const l = Math.exp(-mean);
  let k = 0;
  let p = 1;
  do {
    k++;
    p *= rng.next();
  } while (p > l && k < 12);
  return k - 1;
}

/** A quick score for a match of another league (deterministic from the seed). */
export function quickScore(home: Club, away: Club, seed: number): [number, number] {
  const rng = createRng(seed);
  const q = C.QUICK_SIM;
  const gap = clubAvg(home) - clubAvg(away) + q.home;
  const h = poisson(rng, q.meanGoals * Math.exp((q.slope * gap) / 2));
  const a = poisson(rng, q.meanGoals * Math.exp((-q.slope * gap) / 2));
  return [h, a];
}

/** The tiers in play other than `tier`. */
const otherTiers = (tier: Tier): Tier[] => C.TIERS.filter((t) => t !== tier);

/** Clubs of a tier, sorted by id. */
export const tierClubIds = (clubs: Record<string, Club>, tier: Tier): string[] =>
  Object.values(clubs)
    .filter((c) => c.tier === tier)
    .map((c) => c.id)
    .sort();

/** Plays one round of another league (the week's fixtures) into its table. */
function playOtherRound(season: Season, tier: Tier, table: TableRow[], clubs: Record<string, Club>, week: number): TableRow[] {
  const ids = table.map((r) => r.clubId);
  let out = table;
  for (const fx of leagueFixtures(season, tier, ids).filter((f) => f.week === week)) {
    const home = clubs[fx.homeId];
    const away = clubs[fx.awayId];
    if (!home || !away) continue;
    out = applyResult(out, fx.homeId, fx.awayId, quickScore(home, away, hashSeed(season.seed, 'quick', fx.matchId)));
  }
  return out;
}

/**
 * Makes sure the season has a table for every other league. Older saves get
 * them now, with the rounds already played caught up (so every table has the
 * same number of games).
 */
export function ensureLeagues(season: Season, clubs: Record<string, Club>): Season {
  const others: Partial<Record<Tier, TableRow[]>> = { ...(season.others ?? {}) };
  let changed = !season.others;
  for (const tier of otherTiers(season.tier)) {
    if (others[tier]) continue;
    const ids = tierClubIds(clubs, tier);
    if (ids.length < 2 || ids.length % 2 !== 0) continue;
    let table = emptyTable(ids);
    for (let w = 1; w < season.week; w++) table = playOtherRound(season, tier, table, clubs, w);
    others[tier] = table;
    changed = true;
  }
  return changed ? { ...season, others, startTier: startTierOf(season) } : season;
}

/** Plays this week's round of every other league. */
export function playOtherLeagues(season: Season, clubs: Record<string, Club>): Season {
  const s = ensureLeagues(season, clubs);
  const others: Partial<Record<Tier, TableRow[]>> = {};
  for (const [k, table] of Object.entries(s.others ?? {})) {
    const tier = Number(k) as Tier;
    others[tier] = table ? playOtherRound(s, tier, table, clubs, s.week) : table;
  }
  return { ...s, others };
}

/** The table of any league this season (the persona's own, or another one). */
export function leagueTable(season: Season, tier: Tier): TableRow[] | null {
  if (tier === season.tier) return season.table;
  return season.others?.[tier] ?? null;
}
