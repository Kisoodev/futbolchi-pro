/**
 * The season system of docs/SEASON.md: every league plays every week, the top
 * two go up, the winter and summer transfer windows, squad roles and the
 * season awards.
 */
import { describe, expect, it } from 'vitest';
import {
  answerWindow,
  clubAvg,
  compactHistory,
  currentSeason,
  makeOffers,
  newGame,
  openSeason,
  personaMatchRole,
  playMatchDay,
  playWeek,
  roundMonth,
  seasonFacts,
  seasonWeeks,
  sortTable,
  startNextSeason,
  trainDay,
  trainingOffer,
  TRANSFER,
  type GameState,
  type Tier,
} from '../src';
import * as C from '../src/constants';

const start = (seed = 1): GameState =>
  newGame({ seed, persona: { id: 'p1', name: 'Aziz', position: 'W', bonus: { pace: 5, dribbling: 5 } } });

/** Plays weeks until `week` is the next one to play (answering any winter window with "stay"). */
function playTo(state: GameState, week: number): GameState {
  let s = state;
  while (s.phase === 'training' && currentSeason(s).week < week) {
    if (s.window) s = answerWindow(s, null);
    s = playWeek(s, trainingOffer(s)[0]).state;
  }
  return s;
}
const playSeason = (s: GameState) => playTo(s, 99);

describe('every league plays every week', () => {
  it('a new season has a table for every league', () => {
    const s = currentSeason(start());
    for (const t of C.TIERS) {
      const rows = t === s.tier ? s.table : s.others?.[t];
      expect(rows).toHaveLength(C.CLUBS_PER_TIER);
    }
  });

  it('all leagues have played the same rounds, with real points', () => {
    const s = playTo(start(3), 11);
    const season = currentSeason(s);
    for (const t of C.TIERS) {
      const rows = t === season.tier ? season.table : season.others![t]!;
      for (const r of rows) {
        expect(r.played).toBe(10);
        expect(r.points).toBe(r.won * 3 + r.drawn);
      }
      expect(rows.reduce((a, r) => a + r.gf, 0)).toBe(rows.reduce((a, r) => a + r.ga, 0));
    }
  }, 60_000);

  it('older saves (no other tables) catch up on the next match day', () => {
    const s = playTo(start(5), 6);
    const season = currentSeason(s);
    const old: GameState = { ...s, seasons: [{ ...season, others: undefined, startTier: undefined }] };
    const day1 = trainDay(old, trainingOffer(old)[0]).state;
    const next = playMatchDay(day1).state;
    const after = currentSeason(next);
    for (const t of C.TIERS.filter((x) => x !== after.tier)) for (const r of after.others![t]!) expect(r.played).toBe(6);
  }, 60_000);

  it('the calendar runs August to May with a winter break after round 15', () => {
    expect(roundMonth(1)).toBe(7);
    expect(roundMonth(C.WINTER_BREAK_AFTER)).toBe(10);
    expect(roundMonth(C.WINTER_BREAK_AFTER + 1)).toBe(1);
    expect(roundMonth(30)).toBe(4);
  });
});

describe('promotion: the top two go up', () => {
  it('moves the top two of each lower league up and the bottom two down, in every league', () => {
    const end = playSeason(start(8));
    const season = currentSeason(end);
    const awards = season.awards!;
    expect(awards.leagues).toHaveLength(C.TIERS.length);
    for (const l of awards.leagues) {
      if (l.tier > C.TOP_TIER) {
        expect(l.promoted).toHaveLength(C.PROMOTION_SPOTS);
        for (const id of l.promoted) expect(end.clubs[id].tier).toBe(l.tier - 1);
      } else expect(l.promoted).toHaveLength(0);
      if (l.tier < 4) {
        expect(l.relegated).toHaveLength(C.RELEGATION_SPOTS);
        for (const id of l.relegated) expect(end.clubs[id].tier).toBe(l.tier + 1);
      } else expect(l.relegated).toHaveLength(0);
      const table = l.tier === season.tier ? season.table : season.others![l.tier as Tier]!;
      expect(sortTable(table, end.clubs)[0].clubId).toBe(l.champion);
    }
    for (const t of C.TIERS) expect(Object.values(end.clubs).filter((c) => c.tier === t)).toHaveLength(C.CLUBS_PER_TIER);
  }, 60_000);

  it('keeps the league leaders and drops the per-player lines', () => {
    const end = playSeason(start(9));
    const season = currentSeason(end);
    expect(season.players).toBeUndefined();
    const a = season.awards!;
    expect(a.topScorers.length).toBeGreaterThan(0);
    for (let i = 1; i < a.topScorers.length; i++) expect(a.topScorers[i - 1].value).toBeGreaterThanOrEqual(a.topScorers[i].value);
    for (const l of a.bestRated) expect(l.apps).toBeGreaterThanOrEqual(10);
    expect(a.personaRanks.goals).toBeGreaterThanOrEqual(0);
  }, 60_000);
});

describe('transfer windows', () => {
  it('the winter window opens after round 15 and lapses when the week goes on', () => {
    const s = playTo(start(12), C.WINTER_BREAK_AFTER + 1);
    expect(s.window?.kind).toBe('winter');
    expect(currentSeason(s).week).toBe(C.WINTER_BREAK_AFTER + 1);
    const trained = trainDay(s, trainingOffer(s)[0]).state;
    expect(trained.window).toBeNull();
  }, 60_000);

  it('accepting a winter offer moves the persona; the season goes on in the new league', () => {
    let s = playTo(start(14), C.WINTER_BREAK_AFTER + 1);
    // make sure there is a free offer from a club of another league
    const target = Object.values(s.clubs).find((c) => c.tier === 3)!;
    s = { ...s, window: { kind: 'winter', seasonIndex: 1, offers: [{ clubId: target.id, role: 'rotation', level: 'up' }] } };
    const moved = answerWindow(s, target.id);
    expect(moved.window).toBeNull();
    expect(moved.persona.clubId).toBe(target.id);
    expect(moved.persona.squadRole).toBe('rotation');
    const season = currentSeason(moved);
    expect(season.tier).toBe(3);
    expect(season.clubIds).toContain(target.id);
    expect(season.moves).toEqual([{ week: C.WINTER_BREAK_AFTER + 1, from: 'etiqod', to: target.id }]);
    // the next round is played in the new league, all tables stay level
    const after = playWeek(moved, trainingOffer(moved)[0]).state;
    const s2 = currentSeason(after);
    for (const t of C.TIERS) {
      const rows = t === s2.tier ? s2.table : s2.others![t]!;
      for (const r of rows) expect(r.played).toBe(C.WINTER_BREAK_AFTER + 1);
    }
    const last = after.matches[s2.matchIds[s2.matchIds.length - 1]];
    expect([last.homeId, last.awayId]).toContain(target.id);
  }, 60_000);

  it('a blocked winter offer cannot be taken', () => {
    let s = playTo(start(15), C.WINTER_BREAK_AFTER + 1);
    s = { ...s, window: { kind: 'winter', seasonIndex: 1, offers: [{ clubId: 'masiya', role: 'key', level: 'same', blocked: 'rival' }] } };
    expect(() => answerWindow(s, 'masiya')).toThrow();
    expect(answerWindow(s, null).persona.clubId).toBe('etiqod');
  }, 60_000);

  it('winter offers from the same league are blocked (the club does not help a rival)', () => {
    const s = playTo(start(16), C.WINTER_BREAK_AFTER + 1);
    const boosted: GameState = { ...s, persona: { ...s.persona, stats: { pace: 72, shooting: 72, passing: 72, dribbling: 72, defending: 72, physical: 72 } } };
    for (const o of makeOffers(boosted, 'winter')) if (boosted.clubs[o.clubId].tier === boosted.clubs.etiqod.tier) expect(o.blocked).toBe('rival');
  }, 60_000);

  it('poor form brings fewer and weaker offers than great form', () => {
    const base = playSeason(start(17));
    const season = currentSeason(base);
    const withRatings = (r: number): GameState => {
      const matches = { ...base.matches };
      for (const id of season.matchIds) matches[id] = { ...matches[id], personaStats: { ...matches[id].personaStats!, minutes: 90, rating: r } };
      return { ...base, matches };
    };
    const poor = makeOffers(withRatings(5.6), 'summer');
    const great = makeOffers(withRatings(8.2), 'summer');
    expect(poor.length).toBeLessThanOrEqual(TRANSFER.offers.average);
    expect(great.length).toBe(TRANSFER.offers.excellent);
    const strength = (offers: typeof poor) => (offers.length ? Math.max(...offers.map((o) => clubAvg(base.clubs[o.clubId]))) : 0);
    expect(strength(great)).toBeGreaterThan(strength(poor));
  }, 60_000);
});

describe('squad roles', () => {
  it('the first club always starts the persona; a backup often starts on the bench', () => {
    let s = start(20);
    s = trainDay(s, trainingOffer(s)[0]).state;
    expect(personaMatchRole(s)).toBe('start');
    let benched = 0;
    for (let w = 1; w <= 30; w++) {
      const x: GameState = { ...s, persona: { ...s.persona, squadRole: 'backup' }, seasons: [{ ...currentSeason(s), week: w }] };
      if (personaMatchRole(x) !== 'start') benched++;
    }
    expect(benched).toBeGreaterThan(12);
  });

  it('a benched persona sits on the bench of the lineup and may come on', () => {
    let s = start(21);
    s = { ...s, persona: { ...s.persona, squadRole: 'backup' } };
    let cameOn = 0;
    let unused = 0;
    for (let i = 0; i < 12 && s.phase === 'training'; i++) {
      if (s.window) s = answerWindow(s, null);
      const day1 = trainDay(s, trainingOffer(s)[0]).state;
      const role = personaMatchRole(day1);
      const r = playMatchDay(day1);
      const m = r.state.matches[r.matchId];
      const mine = m.lineups![m.personaSide!];
      if (role === 'start') expect(mine.starters.some((p) => p.persona)).toBe(true);
      else if (role !== 'injured') {
        expect(mine.bench[0].persona).toBe(true);
        expect(mine.bench.length).toBeLessThanOrEqual(7);
        if (m.personaStats!.minutes > 0) {
          cameOn++;
          expect(m.personaStats!.role).toBe('sub');
        } else unused++;
      }
      s = r.state;
    }
    expect(cameOn + unused).toBeGreaterThan(0);
  }, 60_000);

  it('the season-start banner is remembered', () => {
    const s = start(22);
    expect(currentSeason(s).opened).toBeFalsy();
    expect(currentSeason(openSeason(s)).opened).toBe(true);
  });

  it('a 3-season career with transfers stays consistent, and old seasons are compacted', () => {
    let s = start(23);
    const factsBefore: number[] = [];
    for (let k = 0; k < 3; k++) {
      s = playTo(s, 99);
      expect(s.phase).toBe('seasonSummary');
      factsBefore.push(seasonFacts(s, currentSeason(s).id).goals);
      const offer = s.transferOffers.find((o) => o.level === 'up') ?? null;
      s = startNextSeason(s, offer?.clubId ?? null);
      const season = currentSeason(s);
      expect(season.clubIds).toContain(s.persona.clubId);
      expect(seasonWeeks(season)).toBe(30);
      for (const t of C.TIERS) expect(Object.values(s.clubs).filter((c) => c.tier === t)).toHaveLength(C.CLUBS_PER_TIER);
    }
    // seasons 1 and 2 are older than the last finished one: no replay data, same numbers
    for (const id of ['s1', 's2']) {
      const old = s.seasons.find((x) => x.id === id)!;
      expect(old.fixtures).toHaveLength(0);
      for (const mid of old.matchIds) {
        expect(s.matches[mid].lineups).toBeUndefined();
        expect(s.matches[mid].events).toEqual([]);
        expect(s.matches[mid].personaStats).toBeTruthy();
      }
    }
    expect(seasonFacts(s, 's1').goals).toBe(factsBefore[0]);
    expect(seasonFacts(s, 's2').goals).toBe(factsBefore[1]);
    // the last finished season keeps its matches whole
    for (const mid of s.seasons.find((x) => x.id === 's3')!.matchIds) expect(s.matches[mid].lineups).toBeTruthy();
    // compacting again changes nothing
    expect(compactHistory(s)).toBe(s);
  }, 120_000);
});
