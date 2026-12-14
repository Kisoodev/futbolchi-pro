/**
 * Season loop. All functions take a GameState and return a NEW GameState
 * (no mutation), so state can be stored, replayed and diffed as plain JSON.
 */
import * as C from './constants';
import { applyResult, clubAvg, doubleRoundRobin, emptyTable, generateWorld, sortTable } from './league';
import { simulateMatch } from './match';
import { addFatigue, createPersona, personaOvr, type CreatePersonaInput } from './persona';
import { applyMatchGrowth, applyXp, matchXp, milestonesBetween, personaLevel, PROGRESSION_CONFIG as PC, trainingXp, upgradeAttribute } from './progression';
import { getTrainingOption } from './training';
import { statDeltas } from './persona';
import { driftSquad, ratingsFromSquad, squadAvg, tierOvrRange } from './npc';
import { academySquad } from './roster';
import { ETIQOD } from './academyLeague';
import { teamGrowth } from './teamGrowth';
import { pickLineup } from './lineup';
import { applyAccountEvents, normalizeAccount, type AccountEvent, type AccountReward } from './account';
import { createRng, hashSeed } from './rng';
import { seasonFacts, seasonStoryUz } from './story';
import { applyTrainingDay, offerTraining, weeklyRecovery, type TrainingId } from './training';
import { ensureLeagues, playOtherLeagues, tierClubIds } from './leagues';
import { makeOffers, offeredRole, openWinterWindow, personaMatchRole, reviewRole } from './transfers';
import type {
  PersonaOrder,
  PersonaChoice,
  Club,
  GameState,
  LeagueLeader,
  LeagueOutcome,
  Match,
  MatchLineup,
  Persona,
  PersonaRole,
  PlayerMatchLine,
  Season,
  SeasonAwards,
  SeasonOutcome,
  SeasonPlayerLine,
  Side,
  StatKey,
  TableRow,
  Tier,
  WeekDay,
} from './types';

export interface NewGameInput {
  seed: number;
  persona: Omit<CreatePersonaInput, 'clubId' | 'seed'>;
}

export function newGame(input: NewGameInput): GameState {
  const clubs = generateWorld(input.seed);
  // every career starts at Etiqod Akademiyasi (docs/LEAGUE.md)
  const picked = clubs[ETIQOD];
  // the persona's first club plays with the academy team of docs/CHARACTERS.md
  const squad = academySquad(picked.id, input.seed, picked.squad);
  const club = { ...picked, squad, ratings: ratingsFromSquad(squad) };
  clubs[club.id] = club;
  const persona = createPersona({ ...input.persona, clubId: club.id, seed: input.seed });
  const state: GameState = {
    version: 2,
    seed: input.seed,
    persona,
    clubs,
    seasons: [],
    matches: {},
    phase: 'training',
    transferOffers: [],
  };
  return { ...state, seasons: [createSeason(state, 1)] };
}

export function createSeason(state: GameState, index: number): Season {
  const tier = state.clubs[state.persona.clubId].tier;
  const id = `s${index}`;
  const seed = hashSeed(state.seed, 'season', index);
  const clubIds = tierClubIds(state.clubs, tier);
  // every other league plays too (docs/SEASON.md)
  const others: Partial<Record<Tier, TableRow[]>> = {};
  for (const t of C.TIERS) if (t !== tier) others[t] = emptyTable(tierClubIds(state.clubs, t));
  return {
    id,
    index,
    tier,
    seed,
    clubIds,
    fixtures: doubleRoundRobin(clubIds, id, seed),
    week: 1,
    table: emptyTable(clubIds),
    trainingLog: [],
    matchIds: [],
    finished: false,
    startOvr: personaLevel(state.persona),
    teamStartOvr: Math.round(squadAvg(state.clubs[state.persona.clubId].squad) * 10) / 10,
    startTier: tier,
    others,
    players: {},
  };
}

/** The round's month (0 = January) on the season calendar. */
export const roundMonth = (week: number): number => C.ROUND_MONTHS[Math.min(C.ROUND_MONTHS.length, Math.max(1, week)) - 1];

/** The season-start banner has been seen. */
export function openSeason(state: GameState): GameState {
  const s = currentSeason(state);
  if (s.opened) return state;
  return { ...state, seasons: [...state.seasons.slice(0, -1), { ...s, opened: true }] };
}

export const currentSeason = (state: GameState): Season => state.seasons[state.seasons.length - 1];
export const seasonWeeks = (s: Season): number => Math.max(...s.fixtures.map((f) => f.week));

export function trainingOffer(state: GameState): TrainingId[] {
  const s = currentSeason(state);
  return offerTraining(state.persona, hashSeed(s.seed, 'training', s.week));
}

/** P(start) for the persona at their current club. */
export function startChance(persona: Persona, club: Club): number {
  const p = 0.5 + (personaOvr(persona) - clubAvg(club) + C.SELECTION_OFFSET) * C.SELECTION_SLOPE;
  return Math.min(C.SELECTION_HI, Math.max(C.SELECTION_LO, p));
}


export interface WeekResult {
  state: GameState;
  /** The persona's club match this week. */
  matchId: string;
}

/** Both teams' lineups for this week's match of the persona (same input → same XI). */
export function weekLineups(state: GameState, homeId: string, awayId: string): Record<'home' | 'away', MatchLineup> {
  const season = currentSeason(state);
  const seed = hashSeed(season.seed, 'lineup-week', season.week);
  const p = state.persona;
  // a rotation or backup player may start on the bench (transfers.ts)
  const role = personaMatchRole(state);
  const me = { id: p.id, name: p.name, position: p.position, injuryWeeksLeft: p.injuryWeeksLeft, ovr: personaLevel(p), bench: role === 'sub' || role === 'bench' };
  const of = (id: string) => pickLineup(state.clubs[id], { seed, persona: id === p.clubId ? me : undefined });
  return { home: of(homeId), away: of(awayId) };
}

/** The persona's team for this week's match (for the lineup board before kick-off). */
export function nextLineup(state: GameState): MatchLineup | null {
  const season = currentSeason(state);
  const fx = season.fixtures.find((f) => f.week === season.week && (f.homeId === state.persona.clubId || f.awayId === state.persona.clubId));
  if (!fx) return null;
  const l = weekLineups(state, fx.homeId, fx.awayId);
  return fx.homeId === state.persona.clubId ? l.home : l.away;
}

/** Today's day of the week (older saves have no day: training). */
export const dayOf = (state: GameState): WeekDay => state.day ?? 'training';

export interface TrainingDayResult {
  state: GameState;
  /** XP the day was worth (it went straight into the trained attributes). */
  xp: number;
  /** Attribute changes, for the growth animation. */
  deltas: Partial<Record<StatKey, number>>;
  levelBefore: number;
  levelAfter: number;
  milestones: number[];
  reward: AccountReward;
}

/**
 * Day 1 of a week: the player picks ONE of the day's offered trainings. Its XP
 * (§4.2: sessionsPerDay × xpPerSession × league multiplier) goes straight into
 * the attributes that training works on, at the §5 prices. Rest grows nothing
 * but brings fatigue down. The match is on the next day (playMatchDay).
 */
export function trainDay(state: GameState, optionId: TrainingId): TrainingDayResult {
  if (state.phase !== 'training') throw new Error('season is over; start the next season');
  if (dayOf(state) !== 'training') throw new Error('today is match day');
  const offer = trainingOffer(state);
  if (!offer.includes(optionId)) throw new Error(`option ${optionId} not offered this week`);
  const season = currentSeason(state);
  const before = state.persona;
  const day = applyTrainingDay(before, optionId);
  const focus = getTrainingOption(optionId).focus;
  const injured = before.injuryWeeksLeft > 0;
  const xp = focus.length && !injured ? trainingXp(PC.TRAINING.sessionsPerDay, season.tier) : 0;
  const persona = applyXp(day.persona, focus, xp);
  const levelBefore = personaLevel(before);
  const levelAfter = personaLevel(persona);
  const { account, reward } = applyAccountEvents(normalizeAccount(state.account), [
    { type: 'training' },
    { type: 'ovr', delta: levelAfter - levelBefore },
  ]);
  const nextSeason: Season = { ...season, trainingLog: [...season.trainingLog, { week: season.week, optionId }] };
  return {
    state: {
      ...state,
      persona,
      day: 'match',
      pendingInjuryRisk: day.injuryRiskBonus,
      account,
      seasons: [...state.seasons.slice(0, -1), nextSeason],
      // an unanswered winter window closes when the week goes on (the offers lapse)
      window: null,
    },
    xp,
    deltas: statDeltas(before, persona),
    levelBefore,
    levelAfter,
    milestones: milestonesBetween(levelBefore, levelAfter),
    reward,
  };
}

export interface MatchDayResult extends WeekResult {
  /** XP earned in the match (0 when the persona did not play); it grew the main attributes. */
  xp: number;
  deltas: Partial<Record<StatKey, number>>;
  levelBefore: number;
  levelAfter: number;
  milestones: number[];
  reward: AccountReward;
}

/** Day 2 of a week: the match. The performance earns XP; then the week ends. */
/**
 * `orders`: the player's instructions to the persona during the match. The
 * app plays the match day again from the same state when they change (the
 * engine is deterministic, so everything before the order's minute stays the same).
 */
export function playMatchDay(state: GameState, opts: { orders?: PersonaOrder[]; choices?: PersonaChoice[] } = {}): MatchDayResult {
  if (state.phase !== 'training') throw new Error('season is over; start the next season');
  if (dayOf(state) !== 'match') throw new Error('train first: today is training day');
  // older saves get the other leagues' tables now (caught up to this week)
  const season = ensureLeagues(currentSeason(state), state.clubs);
  const before = state.persona;
  let persona = before;
  let grownStats = before.stats;
  // at the first club the persona (like the core characters) always starts unless injured;
  // at a club they signed for, their squad role decides (transfers.ts)
  const role: PersonaRole = personaMatchRole(state);
  const injuryRiskBonus = state.pendingInjuryRisk ?? 0;
  const players: Record<string, SeasonPlayerLine> = { ...(season.players ?? {}) };

  let table = season.table;
  const matches = { ...state.matches };
  let personaMatchId = '';
  let xp = 0;
  const events: AccountEvent[] = [];
  for (const fx of season.fixtures.filter((f) => f.week === season.week)) {
    const involved = fx.homeId === persona.clubId || fx.awayId === persona.clubId;
    const seed = hashSeed(season.seed, 'match', fx.matchId);
    const side: Side = fx.homeId === persona.clubId ? 'home' : 'away';
    // the persona's league is played by the possession-chain engine with both clubs' XIs; other leagues use the quick engine
    const myLeague = state.clubs[fx.homeId].tier === state.clubs[persona.clubId].tier;
    const lineups = myLeague ? weekLineups(state, fx.homeId, fx.awayId) : undefined;
    const simPersona = involved ? { side, position: persona.position, stats: persona.stats, fatigue: persona.fatigue, role, injuryRiskBonus, ...(opts.orders?.length ? { orders: opts.orders } : {}), ...(opts.choices ? { choices: opts.choices } : {}) } : null;
    const result = simulateMatch({
      matchId: fx.matchId,
      seed,
      home: { id: fx.homeId, ratings: state.clubs[fx.homeId].ratings },
      away: { id: fx.awayId, ratings: state.clubs[fx.awayId].ratings },
      persona: simPersona,
      lineups,
    });
    table = applyResult(table, fx.homeId, fx.awayId, result.score);
    if (result.players) addSeasonLines(players, result.players, fx.homeId, fx.awayId, persona.id);
    if (involved && result.personaStats) {
      // the role says what really happened: a benched persona who came on was a substitute
      const ps0 = result.personaStats;
      if (ps0.role === 'bench' && ps0.minutes > 0) ps0.role = 'sub';
      else if (ps0.role === 'sub' && ps0.minutes === 0) ps0.role = 'bench';
    }
    if (involved) {
      personaMatchId = fx.matchId;
      const match: Match = {
        id: fx.matchId,
        seasonId: season.id,
        week: season.week,
        seed,
        homeId: fx.homeId,
        awayId: fx.awayId,
        score: result.score,
        personaSide: side,
        personaStats: result.personaStats,
        events: result.events,
        lineups,
        players: result.players,
        ...(result.engine ? { engine: result.engine, simPersona } : {}),
      };
      matches[match.id] = match;
      const ps = result.personaStats!;
      const [mine, theirs] = side === 'home' ? result.score : [result.score[1], result.score[0]];
      if (ps.minutes > 0) {
        const opponent = state.clubs[side === 'home' ? fx.awayId : fx.homeId];
        xp = matchXp({
          rating: ps.rating ?? PC.MATCH_XP.ratingPivot,
          minutes: ps.minutes,
          goals: ps.goals,
          assists: ps.assists,
          cleanSheet: theirs === 0,
          position: persona.position,
          result: mine > theirs ? 'win' : mine === theirs ? 'draw' : 'loss',
          tier: season.tier,
          opponentOvr: clubAvg(opponent),
          personaOvr: personaLevel(persona),
        });
        // high effort tires more (ps.load, from the match orders)
        persona = addFatigue(persona, (C.FATIGUE_PER_FULL_MATCH * ps.minutes * (ps.load ?? 1)) / 90);
        persona = applyMatchGrowth(persona, xp);
        grownStats = persona.stats;
        persona = {
          ...persona,
          career: {
            ...persona.career,
            apps: persona.career.apps + 1,
            goals: persona.career.goals + ps.goals,
            assists: persona.career.assists + ps.assists,
            saves: persona.career.saves + ps.saves,
          },
        };
      }
      events.push({ type: 'match', played: ps.minutes > 0, won: mine > theirs, rating: ps.rating, contributions: ps.goals + ps.assists + Math.floor(ps.saves / 3) });
      persona = weeklyRecovery(persona);
      if (ps.injuryWeeks > 0) persona = { ...persona, injuryWeeksLeft: ps.injuryWeeks };
    }
  }

  const levelBefore = personaLevel(before);
  const levelAfter = personaLevel(persona);
  events.push({ type: 'ovr', delta: levelAfter - levelBefore });
  const { account, reward } = applyAccountEvents(normalizeAccount(state.account), events);
  // the other leagues play their round of the week too
  const played = playOtherLeagues({ ...season, table, players }, state.clubs);
  const nextSeason: Season = {
    ...played,
    week: season.week + 1,
    matchIds: [...season.matchIds, personaMatchId],
  };
  let next: GameState = {
    ...state,
    // the squad grows week by week (faster when the persona trained), Odil too
    clubs: teamGrowth(state, season),
    persona,
    matches,
    day: 'training',
    pendingInjuryRisk: 0,
    account,
    seasons: [...state.seasons.slice(0, -1), nextSeason],
  };
  // the first half is over: winter break and the winter transfer window
  if (nextSeason.week === C.WINTER_BREAK_AFTER + 1 && nextSeason.week <= seasonWeeks(nextSeason)) next = openWinterWindow(next);
  let seasonReward = reward;
  if (nextSeason.week > seasonWeeks(nextSeason)) {
    next = finalizeSeason(next);
    const promoted = currentSeason(next).outcome === 'promoted';
    const done = applyAccountEvents(normalizeAccount(next.account), [{ type: 'season', promoted }]);
    next = { ...next, account: done.account };
    seasonReward = {
      xp: reward.xp + done.reward.xp,
      levelBefore: reward.levelBefore,
      levelAfter: done.reward.levelAfter,
      missionsDone: [...reward.missionsDone, ...done.reward.missionsDone],
    };
  }
  return {
    state: next,
    matchId: personaMatchId,
    xp,
    deltas: statDeltas(before, { ...before, stats: grownStats }),
    levelBefore,
    levelAfter,
    milestones: milestonesBetween(levelBefore, levelAfter),
    reward: seasonReward,
  };
}

export interface UpgradeResult {
  state: GameState;
  /** OVR (as shown) before and after. */
  levelBefore: number;
  levelAfter: number;
  /** Milestones (60, 65, …) reached by this upgrade. */
  milestones: number[];
  reward: AccountReward;
}

/** Spends XP on +1 of an attribute (docs/PROGRESSION_SYSTEM.md §5). */
export function upgradeInGame(state: GameState, key: StatKey): UpgradeResult {
  const levelBefore = personaLevel(state.persona);
  const persona = upgradeAttribute(state.persona, key);
  const levelAfter = personaLevel(persona);
  const { account, reward } = applyAccountEvents(normalizeAccount(state.account), [{ type: 'ovr', delta: levelAfter - levelBefore }]);
  return { state: { ...state, persona, account }, levelBefore, levelAfter, milestones: milestonesBetween(levelBefore, levelAfter), reward };
}

/** A whole week at once (training day + match day). Kept for tests and tools. */
export function playWeek(state: GameState, optionId: TrainingId): WeekResult {
  if (state.phase !== 'training') throw new Error('season is over; start the next season');
  const day1 = dayOf(state) === 'training' ? trainDay(state, optionId).state : state;
  const r = playMatchDay(day1);
  return { state: r.state, matchId: r.matchId };
}

/** Final order of a league: its real table (every league plays), or rating + noise when a very old save has none. */
function rankTier(state: GameState, season: Season, tier: Tier): string[] {
  const table = tier === season.tier ? season.table : season.others?.[tier];
  if (table?.length) return sortTable(table, state.clubs).map((r) => r.clubId);
  const rng = createRng(hashSeed(season.seed, 'rank', tier));
  return Object.values(state.clubs)
    .filter((c) => c.tier === tier)
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((c) => ({ id: c.id, score: clubAvg(c) + rng.range(-C.UNSIMULATED_TIER_NOISE, C.UNSIMULATED_TIER_NOISE) }))
    .sort((a, b) => b.score - a.score)
    .map((x) => x.id);
}

/**
 * A club in its (possibly new) tier after a season: every NPC changes −2…+3
 * and stays in the tier's range. A promoted club also signs players
 * (+PROMOTED_SQUAD_BOOST each, inside the new range).
 */
function driftClub(c: Club, tier: Tier, seed: number, promoted = false): Club {
  let squad = driftSquad(c.squad, tier, hashSeed(seed, 'drift', c.id));
  if (promoted) {
    const [lo, hi] = tierOvrRange(tier);
    // Odil grows at his own pace (teamGrowth.ts): the rival race stays fair
    squad = squad.map((p) => (p.characterKey === 'odil' ? p : { ...p, ovr: Math.max(lo, Math.min(hi, p.ovr + C.PROMOTED_SQUAD_BOOST)) }));
  }
  return { ...c, tier, squad, ratings: ratingsFromSquad(squad) };
}

/** Adds one match's player lines to the season's numbers of the persona's league. */
function addSeasonLines(players: Record<string, SeasonPlayerLine>, lines: PlayerMatchLine[], homeId: string, awayId: string, personaId: string): void {
  for (const l of lines) {
    if (l.minutes <= 0) continue;
    const clubId = l.side === 'home' ? homeId : awayId;
    const prev = players[l.id];
    players[l.id] = {
      name: l.name,
      clubId,
      apps: (prev?.apps ?? 0) + 1,
      goals: (prev?.goals ?? 0) + l.goals,
      assists: (prev?.assists ?? 0) + l.assists,
      ratingSum: Math.round(((prev?.ratingSum ?? 0) + l.rating) * 100) / 100,
      ...(l.id === personaId ? { persona: true } : {}),
    };
  }
}

/** Players need this many games for the best-average list (a third of the season, at least 5). */
export const minAppsForRating = (weeks: number): number => Math.max(5, Math.floor(weeks / 3));

/** Top lists of the persona's league and every league's outcome (kept when the season ends). */
export function seasonAwards(season: Season, leagues: LeagueOutcome[]): SeasonAwards {
  const lines = Object.entries(season.players ?? {}).map(([id, l]) => ({ id, ...l }));
  const minApps = minAppsForRating(season.week - 1);
  const avg = (l: SeasonPlayerLine) => Math.round((l.ratingSum / Math.max(1, l.apps)) * 100) / 100;
  const leader = (l: (typeof lines)[number], value: number): LeagueLeader => ({ id: l.id, name: l.name, clubId: l.clubId, value, apps: l.apps, ...(l.persona ? { persona: true } : {}) });
  const top = (value: (l: SeasonPlayerLine) => number, eligible: (l: SeasonPlayerLine) => boolean): LeagueLeader[] =>
    lines
      .filter((l) => eligible(l) && value(l) > 0)
      .sort((a, b) => value(b) - value(a) || a.apps - b.apps || a.name.localeCompare(b.name))
      .slice(0, 5)
      .map((l) => leader(l, value(l)));
  /** 1 + how many players did better (0 when the persona has nothing in this list). */
  const rankOf = (value: (l: SeasonPlayerLine) => number, eligible: (l: SeasonPlayerLine) => boolean): number => {
    const me = lines.find((l) => l.persona);
    if (!me || !eligible(me) || value(me) <= 0) return 0;
    return 1 + lines.filter((l) => eligible(l) && value(l) > value(me)).length;
  };
  const any = () => true;
  const enough = (l: SeasonPlayerLine) => l.apps >= minApps;
  return {
    tier: season.tier,
    topScorers: top((l) => l.goals, any),
    topAssists: top((l) => l.assists, any),
    bestRated: top(avg, enough),
    personaRanks: { goals: rankOf((l) => l.goals, any), assists: rankOf((l) => l.assists, any), rating: rankOf(avg, enough) },
    leagues,
  };
}

/** Average of the persona's last `n` match ratings. */
export function recentAvgRating(state: GameState, n = 10): { avg: number; count: number } {
  const all = state.seasons.flatMap((s) => personaSeasonRatings(state, s));
  const last = all.slice(-n);
  return { avg: last.length ? last.reduce((a, b) => a + b, 0) / last.length : 0, count: last.length };
}

export function personaSeasonRatings(state: GameState, season: Season): number[] {
  return season.matchIds
    .map((id) => state.matches[id]?.personaStats?.rating)
    .filter((r): r is number => typeof r === 'number');
}

/**
 * The season is over (docs/SEASON.md): every league's final table decides who
 * goes up (the top two) and who goes down (the bottom two of the league
 * above), squads change for next season, the league's leaders are kept, and
 * the summer transfer window opens.
 */
export function finalizeSeason(state: GameState): GameState {
  const season = ensureLeagues(currentSeason(state), state.clubs);
  const ranking = rankTier(state, season, season.tier);
  const position = ranking.indexOf(state.persona.clubId) + 1;
  const n = ranking.length;

  // Move clubs across every tier boundary, then every squad changes a little.
  const newTier: Record<string, Tier> = {};
  for (const c of Object.values(state.clubs)) newTier[c.id] = c.tier;
  const leagues: LeagueOutcome[] = C.TIERS.map((tier) => ({ tier, champion: rankTier(state, season, tier)[0] ?? '', promoted: [], relegated: [] }));
  const outcomeOf = (tier: Tier) => leagues.find((l) => l.tier === tier)!;
  for (const upper of C.TIERS.slice(0, -1)) {
    const lower = (upper + 1) as Tier;
    const down = rankTier(state, season, upper).slice(-C.RELEGATION_SPOTS);
    const up = rankTier(state, season, lower).slice(0, C.PROMOTION_SPOTS);
    for (const id of down) newTier[id] = lower;
    for (const id of up) newTier[id] = upper;
    outcomeOf(upper).relegated = down;
    outcomeOf(lower).promoted = up;
  }
  const clubs: Record<string, Club> = {};
  for (const c of Object.values(state.clubs)) clubs[c.id] = driftClub(c, newTier[c.id], season.seed, newTier[c.id] < c.tier);

  let outcome: SeasonOutcome = 'stayed';
  const bottomTier = C.TIERS[C.TIERS.length - 1];
  if (season.tier > C.TOP_TIER && position <= C.PROMOTION_SPOTS) outcome = 'promoted';
  else if (season.tier < bottomTier && position > n - C.RELEGATION_SPOTS) outcome = 'relegated';

  const persona: Persona = { ...state.persona, career: { ...state.persona.career, seasons: state.persona.career.seasons + 1 } };
  // the per-player lines are dropped: the leaders stay (saves stay small)
  const { players: _lines, ...rest } = season;
  void _lines;
  const finished: Season = { ...rest, finished: true, outcome, finalPosition: position, awards: seasonAwards(season, leagues) };
  let next: GameState = {
    ...state,
    persona,
    clubs,
    phase: 'seasonSummary',
    transferOffers: [],
    window: null,
    seasons: [...state.seasons.slice(0, -1), finished],
  };
  // the summer window: clubs bid on what they saw this season (transfers.ts)
  next = { ...next, transferOffers: makeOffers(next, 'summer') };
  const story = seasonStoryUz(seasonFacts(next, finished.id));
  next = { ...next, seasons: [...next.seasons.slice(0, -1), { ...finished, storyUz: story }] };
  return next;
}

/**
 * Keeps saves small over a long career (a full match is ~14 KB, a season
 * ~0.4 MB; browsers store about 5 MB). Matches of seasons older than the last
 * finished one keep their score and the persona's numbers (all the season
 * reports need) but drop the replay data; their fixture lists go too.
 * Safe to run on any save: compacted data stays as it is.
 */
export function compactHistory(state: GameState): GameState {
  const keep = new Set(state.seasons.slice(-2).map((s) => s.id));
  let changed = false;
  const matches: Record<string, Match> = {};
  for (const [id, m] of Object.entries(state.matches)) {
    if (keep.has(m.seasonId) || (!m.lineups && !m.players && !m.events.length)) {
      matches[id] = m;
      continue;
    }
    changed = true;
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
      events: [],
    };
  }
  const seasons = state.seasons.map((s) => {
    if (keep.has(s.id) || !s.fixtures.length) return s;
    changed = true;
    return { ...s, fixtures: [] };
  });
  return changed ? { ...state, matches, seasons } : state;
}

/**
 * Second meaningful choice: accept a summer offer (clubId) or stay (null).
 * Staying, the coach reviews the persona's squad role for the new season.
 */
export function startNextSeason(state: GameState, acceptClubId: string | null): GameState {
  if (state.phase !== 'seasonSummary') throw new Error('season still in progress');
  let clubId = state.persona.clubId;
  let squadRole = reviewRole(state);
  if (acceptClubId !== null) {
    const offer = state.transferOffers.find((o) => o.clubId === acceptClubId);
    if (!offer) throw new Error('no such offer');
    clubId = acceptClubId;
    // older saves' offers name no role: the club takes the persona as it sees them
    squadRole = offer.role ?? offeredRole(personaLevel(state.persona), state.clubs[clubId]);
  }
  const persona: Persona = { ...state.persona, clubId, age: state.persona.age + 1, fatigue: 0, ...(squadRole ? { squadRole } : {}) };
  const base: GameState = { ...state, persona, phase: 'training', transferOffers: [], window: null };
  return compactHistory({ ...base, seasons: [...base.seasons, createSeason(base, currentSeason(state).index + 1)] });
}
