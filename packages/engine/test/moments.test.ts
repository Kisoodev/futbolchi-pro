import { describe, expect, it } from 'vitest';
import { newGame, playMatchDay, playWeek, trainDay, trainingOffer, type GameState, type PersonaChoice } from '../src';
import { runMatch, type SimEvent } from '../src/sim';

/** A match day of a fresh academy career (the persona always starts). */
function matchDay(seed: number): GameState {
  let s = newGame({ seed, persona: { id: 'p', name: 'Aziz', position: 'W', bonus: {} } });
  for (let w = 0; w < 2; w++) s = playWeek(s, trainingOffer(s)[0]).state;
  return trainDay(s, trainingOffer(s)[0]).state;
}

function logOf(state: GameState, choices?: PersonaChoice[]): { log: SimEvent[]; state: GameState; matchId: string } {
  const r = playMatchDay(state, choices ? { choices } : {});
  const m = r.state.matches[r.matchId];
  return { log: runMatch({ matchId: m.id, seed: m.seed, lineups: m.lineups!, persona: m.simPersona }).log, state: r.state, matchId: r.matchId };
}

/** A match day with at least one decision moment of the given kind. */
function withMoment(kind: 'duel' | 'shot') {
  for (let seed = 1; seed < 60; seed++) {
    const s = matchDay(seed);
    const { log } = logOf(s, []);
    const i = log.findIndex((a) => a.decision?.kind === kind);
    if (i >= 0) return { s, log, i };
  }
  throw new Error(`no ${kind} moment found`);
}

describe('decision moments', () => {
  it('only exist when the player decides: a match without choices is played exactly as before', () => {
    const s = matchDay(3);
    const plain = logOf(s);
    expect(plain.log.some((a) => a.decision)).toBe(false);
    const open = logOf(s, []);
    // not deciding changes nothing in the game itself
    expect(open.log.map(({ decision, ...a }) => a)).toEqual(plain.log);
    expect(open.state.matches[open.matchId].score).toEqual(plain.state.matches[plain.matchId].score);
  });

  it('a choice changes the match only from its moment on, and the same choices give the same match', () => {
    const { s, log, i } = withMoment('duel');
    const n = log[i].decision!.n;
    const picked = logOf(s, [{ n, pick: 'back' }]);
    expect(picked.log.slice(0, i).map(({ decision, ...a }) => a)).toEqual(log.slice(0, i).map(({ decision, ...a }) => a));
    expect(picked.log[i].decision).toMatchObject({ n, kind: 'duel', pick: 'back' });
    expect(['BACK_PASS', 'SHORT_PASS']).toContain(picked.log[i].type);
    expect(logOf(s, [{ n, pick: 'back' }]).log).toEqual(picked.log);
  });

  it('a duel offers three choices with their chances, and a dribble is a dribble', () => {
    const { s, log, i } = withMoment('duel');
    const odds = log[i].decision!.odds!;
    for (const k of ['dribble', 'pass', 'back'] as const) expect(odds[k]).toBeGreaterThan(0);
    const r = logOf(s, [{ n: log[i].decision!.n, pick: 'dribble' }]);
    expect(['DRIBBLE', 'KNOCK_AND_RUN']).toContain(r.log[i].type);
    const ev = r.state.matches[r.matchId].events.find((e) => e.type === 'moment' && e.seq === i);
    expect(ev?.detail?.moment).toMatchObject({ kind: 'duel', pick: 'dribble' });
    expect(['beat', 'lost', 'fouled']).toContain(ev?.detail?.moment?.result);
  });

  it('a shot is aimed: the keeper dives one way, and the ball goes where it was aimed', () => {
    const { s, log, i } = withMoment('shot');
    const n = log[i].decision!.n;
    const r = logOf(s, [{ n, pick: 'left' }]);
    const shot = r.log[i];
    expect(shot.decision).toMatchObject({ n, kind: 'shot', pick: 'left' });
    expect(['left', 'centre', 'right']).toContain(shot.decision!.dive);
    if (shot.outcome === 'GOAL') {
      // left from the shooter's view: lower y for home (attacking x = 100), higher for away
      expect(shot.side === 'home' ? shot.to!.y < 50 : shot.to!.y > 50).toBe(true);
    }
  });

  it('comes a few times a match, not all the time', () => {
    let total = 0;
    for (let seed = 1; seed <= 12; seed++) total += logOf(matchDay(seed), []).log.filter((a) => a.decision).length;
    expect(total / 12).toBeGreaterThan(1);
    expect(total / 12).toBeLessThanOrEqual(18);
  });
});

describe('the persona is the hero at moments', () => {
  it('a shot away from where the keeper dived is always a goal', () => {
    let checked = 0;
    for (let seed = 1; seed < 80 && checked < 6; seed++) {
      const s = matchDay(seed);
      const first = logOf(s, []).log.find((a) => a.decision?.kind === 'shot');
      if (!first) continue;
      for (const aim of ['left', 'centre', 'right'] as const) {
        const shot = logOf(s, [{ n: first.decision!.n, pick: aim }]).log.find((a) => a.decision?.n === first.decision!.n)!;
        if (shot.decision!.dive !== aim) {
          expect(shot.outcome).toBe('GOAL');
          checked++;
        }
      }
    }
    expect(checked).toBeGreaterThan(0);
  });
});
