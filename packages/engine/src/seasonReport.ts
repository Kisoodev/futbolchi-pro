/**
 * Numbers for the season banners (docs/SEASON.md): the season-start preview,
 * the mid-season report shown with the winter window, and the persona's
 * season line. Pure functions of the state; the app turns them into words.
 */
import * as C from './constants';
import { clubAvg, sortTable } from './league';
import { leagueTable } from './leagues';
import { personaLevel } from './progression';
import { squadAvg } from './npc';
import type { GameState, Season, SeasonOutcome, SquadRole, TableRow, Tier } from './types';

/** What the club aims for this season (from where its squad ranks in the league). */
export type SeasonGoal = 'title' | 'promotion' | 'topHalf' | 'survive';

export interface SeasonPreview {
  seasonIndex: number;
  tier: Tier;
  clubs: number;
  rounds: number;
  /** Home games (the other half are away). */
  homeGames: number;
  promotionSpots: number;
  relegationSpots: number;
  pointsWin: number;
  pointsDraw: number;
  /** Rounds before the winter break (and the winter transfer window). */
  winterAfter: number;
  /** Months (0 = January) of the first and the last round. */
  firstMonth: number;
  lastMonth: number;
  /** The club's squad strength rank in the league (1 = strongest): the experts' prediction. */
  predicted: number;
  goal: SeasonGoal;
  /** The strongest squad of the league. */
  favouriteId: string;
  teamOvr: number;
  personaOvr: number;
  squadRole: SquadRole;
  /** How last season ended (none in the first season). */
  last?: { position: number; tier: Tier; outcome: SeasonOutcome; clubId: string };
}

/** The persona's numbers over some of their matches. */
export interface PersonaLine {
  matches: number;
  apps: number;
  starts: number;
  goals: number;
  assists: number;
  saves: number;
  cleanSheets: number;
  /** Rated 8.0 or more. */
  greatGames: number;
  avgRating: number | null;
}

export interface MidSeasonReport {
  place: number;
  row: TableRow;
  clubs: number;
  /** Points to the last promotion place (0 when in it; negative = ahead of the first club below it). */
  gapToPromotion: number;
  /** Points above the first relegation place (null when the league has none). */
  aboveRelegation: number | null;
  persona: PersonaLine;
  /** The last five results of the club: W, D, L. */
  form: ('W' | 'D' | 'L')[];
}

const GREAT_GAME = 8;

/** The club's aim from its squad rank (and the league: a top league has no promotion). */
export function seasonGoal(predicted: number, tier: Tier, clubs = C.CLUBS_PER_TIER): SeasonGoal {
  if (predicted <= 2) return tier === C.TOP_TIER ? 'title' : 'promotion';
  if (predicted <= 5) return tier === C.TOP_TIER ? 'topHalf' : 'promotion';
  // nobody goes down from the bottom league: there the aim is the top half
  if (predicted <= clubs / 2 + 1 || tier === C.TIERS[C.TIERS.length - 1]) return 'topHalf';
  return 'survive';
}

export function seasonPreview(state: GameState, season: Season = state.seasons[state.seasons.length - 1]): SeasonPreview {
  const club = state.clubs[state.persona.clubId];
  const ids = season.clubIds;
  const byStrength = ids.slice().sort((a, b) => clubAvg(state.clubs[b]) - clubAvg(state.clubs[a]) || a.localeCompare(b));
  const predicted = byStrength.indexOf(club.id) + 1;
  const prev = state.seasons.find((s) => s.index === season.index - 1);
  const rounds = 2 * (ids.length - 1);
  const bottomTier = C.TIERS[C.TIERS.length - 1];
  return {
    seasonIndex: season.index,
    tier: season.tier,
    clubs: ids.length,
    rounds,
    homeGames: rounds / 2,
    promotionSpots: season.tier > C.TOP_TIER ? C.PROMOTION_SPOTS : 0,
    relegationSpots: season.tier < bottomTier ? C.RELEGATION_SPOTS : 0,
    pointsWin: C.POINTS_WIN,
    pointsDraw: C.POINTS_DRAW,
    winterAfter: C.WINTER_BREAK_AFTER,
    firstMonth: C.ROUND_MONTHS[0],
    lastMonth: C.ROUND_MONTHS[Math.min(rounds, C.ROUND_MONTHS.length) - 1],
    predicted,
    goal: seasonGoal(predicted, season.tier, ids.length),
    favouriteId: byStrength[0],
    teamOvr: Math.round(squadAvg(club.squad) * 10) / 10,
    personaOvr: personaLevel(state.persona),
    squadRole: state.persona.squadRole ?? 'key',
    ...(prev?.finished && prev.finalPosition
      ? { last: { position: prev.finalPosition, tier: prev.tier, outcome: prev.outcome ?? 'stayed', clubId: lastClubOf(state, prev) } }
      : {}),
  };
}

/** The club the persona finished a season with (the last match's club). */
function lastClubOf(state: GameState, season: Season): string {
  const m = state.matches[season.matchIds[season.matchIds.length - 1]];
  if (!m) return state.persona.clubId;
  return m.personaSide === 'away' ? m.awayId : m.homeId;
}

/** The persona's numbers over a set of their matches. */
export function personaLine(state: GameState, matchIds: string[]): PersonaLine {
  const out: PersonaLine = { matches: 0, apps: 0, starts: 0, goals: 0, assists: 0, saves: 0, cleanSheets: 0, greatGames: 0, avgRating: null };
  let sum = 0;
  for (const id of matchIds) {
    const m = state.matches[id];
    const ps = m?.personaStats;
    if (!m || !ps) continue;
    out.matches++;
    if (ps.rating === null || ps.minutes <= 0) continue;
    out.apps++;
    if (ps.role === 'start') out.starts++;
    out.goals += ps.goals;
    out.assists += ps.assists;
    out.saves += ps.saves;
    const conceded = m.personaSide === 'home' ? m.score[1] : m.score[0];
    if (conceded === 0) out.cleanSheets++;
    if (ps.rating >= GREAT_GAME) out.greatGames++;
    sum += ps.rating;
  }
  if (out.apps) out.avgRating = Math.round((sum / out.apps) * 10) / 10;
  return out;
}

/** The club's last results (W/D/L), oldest first. */
export function clubForm(state: GameState, season: Season, n = 5): ('W' | 'D' | 'L')[] {
  return season.matchIds
    .map((id) => state.matches[id])
    .filter((m): m is NonNullable<typeof m> => !!m && !!m.personaSide)
    .slice(-n)
    .map((m) => {
      const [mine, theirs] = m.personaSide === 'home' ? m.score : [m.score[1], m.score[0]];
      return mine > theirs ? 'W' : mine < theirs ? 'L' : 'D';
    });
}

/** Where the persona's club stands at the winter break, and the persona's first half. */
export function midSeasonReport(state: GameState, season: Season = state.seasons[state.seasons.length - 1]): MidSeasonReport | null {
  const club = state.clubs[state.persona.clubId];
  const table = club ? leagueTable(season, club.tier) : null;
  if (!table) return null;
  const rows = sortTable(table, state.clubs);
  const i = rows.findIndex((r) => r.clubId === club.id);
  if (i < 0) return null;
  const row = rows[i];
  const n = rows.length;
  const promo = season.tier > C.TOP_TIER ? C.PROMOTION_SPOTS : 0;
  const bottomTier = C.TIERS[C.TIERS.length - 1];
  const releg = season.tier < bottomTier ? C.RELEGATION_SPOTS : 0;
  // in the promotion places: minus the lead over the first club below them; outside: points behind the last place up
  let gapToPromotion = 0;
  if (promo) gapToPromotion = i < promo ? -(row.points - (rows[promo]?.points ?? row.points)) : rows[promo - 1].points - row.points;
  // above the drop zone: points above its first place; in it: minus the points to safety
  let aboveRelegation: number | null = null;
  if (releg) aboveRelegation = i >= n - releg ? row.points - rows[n - releg - 1].points : row.points - rows[n - releg].points;
  return {
    place: i + 1,
    row,
    clubs: n,
    gapToPromotion,
    aboveRelegation,
    persona: personaLine(state, season.matchIds),
    form: clubForm(state, season),
  };
}
