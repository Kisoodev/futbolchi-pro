/**
 * Transfers (docs/SEASON.md).
 *
 * Twice a season clubs may bid for the persona: in the winter window (after
 * round 15) and in the summer (after the last round). Who bids depends on how
 * the persona plays:
 *
 *  - clubs judge a "market level": the persona's OVR, lifted or lowered by
 *    their recent form (average match rating) and by a team fighting at the top;
 *  - a club bids only when that level is within reach of its own squad, so a
 *    player in great form hears from stronger clubs (often a league up), an
 *    average one from clubs like their own, a struggling one mostly from
 *    weaker clubs;
 *  - every offer names the place in the squad (key player, rotation, backup):
 *    a big club may want the persona only as a backup, a small one as its
 *    star — so the best offer is not always the biggest club;
 *  - in winter the persona's club can refuse to let them go (it does not
 *    strengthen a league rival, and does not sell a key player while it
 *    fights for promotion). In summer every move is free.
 *
 * At a new club the squad role decides how often the persona starts; good
 * form and a rising OVR earn a bigger role at every window. At the first
 * club (the academy) the persona always starts.
 */
import * as C from './constants';
import { clubAvg, sortTable } from './league';
import { ensureLeagues, leagueFixtures, startTierOf } from './leagues';
import { personaLevel } from './progression';
import { createRng, hashSeed } from './rng';
import { squadAvg } from './npc';
import type { Club, GameState, OfferLevel, PersonaRole, Season, SquadRole, TransferOffer, TransferWindow } from './types';

export const TRANSFER = {
  /** Market level = OVR + clamp((form − pivot) × weight, min, max) (+ bonus when the team is in the top places). */
  formPivot: 6.5,
  formWeight: 4,
  formMin: -5,
  formMax: 6,
  topTeamBonus: 1,
  /** How many recent games the form counts (and how many it needs to mean anything). */
  formGames: 12,
  formMinGames: 4,
  /** A club bids when market level ≥ its squad average − reach. */
  reach: 3,
  /** Clubs this much stronger / weaker than the persona's club count as "up" / "down". */
  levelBand: 1.5,
  /** Offers in a window by form (summer; winter has one fewer). */
  offers: { excellent: 3, good: 2, average: 1 },
  formExcellent: 7.2,
  formGood: 6.8,
  formAverage: 6.3,
  /** The squad place a club offers: OVR − club average ≥ key → key player, ≥ rotation → rotation, else backup. */
  roleKey: 2,
  roleRotation: -2,
  /** How often each role starts, and when not starting, how often it comes off the bench. */
  start: { key: 1, rotation: 0.65, backup: 0.25 } satisfies Record<SquadRole, number>,
  sub: { key: 1, rotation: 0.7, backup: 0.5 } satisfies Record<SquadRole, number>,
  /** A tired rotation or backup player is rested more often (fatigue ≥ tiredAt). */
  tiredAt: 60,
  tiredRest: 0.15,
  /** Role review at each window: this average over the last reviewGames played games earns one step up. */
  reviewRating: 7.0,
  reviewGames: 6,
  /** Winter: weight of a bid from a club of the persona's own league (such bids are refused). */
  winterRivalWeight: 0.25,
};

const ROLE_ORDER: SquadRole[] = ['backup', 'rotation', 'key'];

/** Ratings of the persona's played games, oldest first (all seasons). */
function playedRatings(state: GameState): number[] {
  return state.seasons.flatMap((s) =>
    s.matchIds.map((id) => state.matches[id]?.personaStats?.rating).filter((r): r is number => typeof r === 'number'),
  );
}

/** The persona's recent form: average rating of the last games (null with too few games). */
export function recentForm(state: GameState, games: number = TRANSFER.formGames): number | null {
  const last = playedRatings(state).slice(-games);
  if (last.length < TRANSFER.formMinGames) return null;
  return last.reduce((a, b) => a + b, 0) / last.length;
}

/**
 * The persona's club place in its league table this season (1-based; 0 when
 * unknown). Searches every league: after the season the club may already be
 * listed in its next league.
 */
export function clubPlace(state: GameState, season: Season = state.seasons[state.seasons.length - 1]): number {
  const id = state.persona.clubId;
  for (const table of [season.table, ...Object.values(season.others ?? {})]) {
    if (table?.some((r) => r.clubId === id)) return sortTable(table, state.clubs).findIndex((r) => r.clubId === id) + 1;
  }
  return 0;
}

/** What clubs think the persona is worth, on the OVR scale. */
export function marketLevel(state: GameState): number {
  const T = TRANSFER;
  const form = recentForm(state) ?? T.formPivot;
  const place = clubPlace(state);
  const top = place > 0 && place <= C.PROMOTION_SPOTS ? T.topTeamBonus : 0;
  return personaLevel(state.persona) + Math.min(T.formMax, Math.max(T.formMin, (form - T.formPivot) * T.formWeight)) + top;
}

/** The squad place a club would give the persona. */
export function offeredRole(personaOvr: number, club: Club): SquadRole {
  const d = personaOvr - clubAvg(club);
  return d >= TRANSFER.roleKey ? 'key' : d >= TRANSFER.roleRotation ? 'rotation' : 'backup';
}

const levelOf = (club: Club, mine: number): OfferLevel => {
  const d = clubAvg(club) - mine;
  return d > TRANSFER.levelBand ? 'up' : d < -TRANSFER.levelBand ? 'down' : 'same';
};

/**
 * Offers for a window. Deterministic: the same state and window give the
 * same offers. `winter` offers may be blocked by the persona's club.
 */
export function makeOffers(state: GameState, kind: 'winter' | 'summer'): TransferOffer[] {
  const T = TRANSFER;
  const season = state.seasons[state.seasons.length - 1];
  const persona = state.persona;
  const club = state.clubs[persona.clubId];
  if (!club || !season) return [];
  const rng = createRng(hashSeed(season.seed, 'offers', kind, persona.clubId));
  const form = recentForm(state);
  const market = marketLevel(state);
  const ovr = personaLevel(persona);
  const mine = clubAvg(club);

  // how many clubs bid
  let n = 0;
  if (form !== null && form >= T.formExcellent) n = T.offers.excellent;
  else if (form !== null && form >= T.formGood) n = rng.chance(0.5) ? T.offers.excellent : T.offers.good;
  else if (form === null || form >= T.formAverage) n = rng.chance(0.5) ? T.offers.good : T.offers.average;
  else n = rng.chance(0.6) ? T.offers.average : 0;
  if (kind === 'winter') n = Math.max(0, n - 1);
  if (n === 0) return [];

  // clubs that would bid: within reach of the market level
  const candidates = Object.values(state.clubs)
    .filter((c) => c.id !== club.id && C.TIERS.includes(c.tier) && market >= clubAvg(c) - T.reach)
    .sort((a, b) => a.id.localeCompare(b.id));
  if (!candidates.length) return [];
  const goodForm = form !== null && form >= T.formGood;
  const weight = (c: Club): number => {
    const lv = levelOf(c, mine);
    const base = lv === 'up' ? (goodForm ? 1.4 : 0.5) : lv === 'same' ? 1 : goodForm ? 0.4 : 1.2;
    // mid-season, clubs of the persona's own league rarely bid (and are refused: a rival)
    return kind === 'winter' && c.tier === club.tier ? base * T.winterRivalWeight : base;
  };

  const picked: Club[] = [];
  // great form: the strongest club within reach always calls
  if (form !== null && form >= T.formExcellent) {
    const best = candidates.slice().sort((a, b) => clubAvg(b) - clubAvg(a))[0];
    if (best && levelOf(best, mine) === 'up') picked.push(best);
  }
  const pool = candidates.filter((c) => !picked.includes(c));
  while (picked.length < n && pool.length) {
    const total = pool.reduce((s, c) => s + weight(c), 0);
    let r = rng.range(0, total);
    let i = 0;
    for (; i < pool.length - 1; i++) {
      r -= weight(pool[i]);
      if (r < 0) break;
    }
    picked.push(pool.splice(i, 1)[0]);
  }

  // winter: the persona's club may say no (a rival of its league; or a key player while it is in the promotion places)
  const place = clubPlace(state, season);
  const race = place > 0 && place <= C.PROMOTION_SPOTS && club.tier > C.TOP_TIER && (persona.squadRole ?? 'key') === 'key';
  return picked
    .sort((a, b) => clubAvg(b) - clubAvg(a))
    .map((c) => {
      const offer: TransferOffer = { clubId: c.id, role: offeredRole(ovr, c), level: levelOf(c, mine) };
      if (kind === 'winter') {
        if (c.tier === club.tier) offer.blocked = 'rival';
        else if (race) offer.blocked = 'promotionRace';
      }
      return offer;
    });
}

/** A bigger role after good form or when the persona has outgrown the squad (never smaller). */
export function reviewRole(state: GameState): SquadRole | undefined {
  const role = state.persona.squadRole;
  if (!role || role === 'key') return role;
  const club = state.clubs[state.persona.clubId];
  if (!club) return role;
  const byOvr = offeredRole(personaLevel(state.persona), club);
  let next = ROLE_ORDER.indexOf(byOvr) > ROLE_ORDER.indexOf(role) ? byOvr : role;
  const form = recentForm(state, TRANSFER.reviewGames);
  if (form !== null && form >= TRANSFER.reviewRating && next !== 'key') next = ROLE_ORDER[ROLE_ORDER.indexOf(next) + 1];
  return next;
}

/** Opens the winter window (after the first half). Reviews the persona's role too. */
export function openWinterWindow(state: GameState): GameState {
  const season = state.seasons[state.seasons.length - 1];
  const roleBefore = state.persona.squadRole;
  const squadRole = reviewRole(state);
  const reviewed: GameState = squadRole === roleBefore ? state : { ...state, persona: { ...state.persona, squadRole } };
  const window: TransferWindow = { kind: 'winter', seasonIndex: season.index, offers: makeOffers(reviewed, 'winter'), ...(roleBefore && squadRole !== roleBefore ? { roleBefore } : {}) };
  return { ...reviewed, window };
}

/**
 * The persona moves to another club now (winter) — the season continues in
 * that club's league, with the tables as they are.
 */
export function moveClub(state: GameState, offer: TransferOffer): GameState {
  const club = state.clubs[offer.clubId];
  if (!club) throw new Error('no such club');
  const from = state.persona.clubId;
  const persona = { ...state.persona, clubId: club.id, squadRole: offer.role ?? 'key' };
  let season = ensureLeagues(state.seasons[state.seasons.length - 1], state.clubs);
  if (!season.finished) {
    if (club.tier !== season.tier) season = switchLeague(season, club.tier);
    season = {
      ...season,
      moves: [...(season.moves ?? []), { week: season.week, from, to: club.id }],
      teamStartOvr: Math.round(squadAvg(club.squad) * 10) / 10,
    };
  }
  return { ...state, persona, seasons: [...state.seasons.slice(0, -1), season] };
}

/** The season goes on in another league (the persona's new club plays there). */
function switchLeague(season: Season, tier: Season['tier']): Season {
  const others = { ...(season.others ?? {}) };
  const table = others[tier];
  if (!table) throw new Error(`no table for league ${tier}`);
  others[season.tier] = season.table;
  delete others[tier];
  const clubIds = table.map((r) => r.clubId).sort();
  return {
    ...season,
    startTier: startTierOf(season),
    tier,
    table,
    clubIds,
    fixtures: leagueFixtures(season, tier, clubIds),
    others,
    // the new league's players are counted from now on
    players: {},
  };
}

/**
 * The persona's answer to the winter window: a club id (move now) or null
 * (stay). Blocked offers cannot be taken.
 */
export function answerWindow(state: GameState, clubId: string | null): GameState {
  const window = state.window;
  if (!window) throw new Error('no transfer window is open');
  if (clubId === null) return { ...state, window: null };
  const offer = window.offers.find((o) => o.clubId === clubId);
  if (!offer) throw new Error('no such offer');
  if (offer.blocked) throw new Error('the club does not let you go');
  return { ...moveClub(state, offer), window: null };
}

/** How the persona takes part in this week's match: start, from the bench, or not at all. */
export function personaMatchRole(state: GameState): PersonaRole {
  const p = state.persona;
  if (p.injuryWeeksLeft > 0) return 'injured';
  const role = p.squadRole ?? 'key';
  if (role === 'key') return 'start';
  const season = state.seasons[state.seasons.length - 1];
  const T = TRANSFER;
  const rng = createRng(hashSeed(season.seed, 'selection', season.week, p.clubId));
  const start = T.start[role] - (p.fatigue >= T.tiredAt ? T.tiredRest : 0);
  if (rng.chance(start)) return 'start';
  return rng.chance(T.sub[role]) ? 'sub' : 'bench';
}
