import { describe, expect, it } from 'vitest';
import { newGame, playWeek, serverCopy, trainingOffer, SERVER_COPY_EVENTS } from '../src';

describe('serverCopy', () => {
  it('keeps progress, drops replays and squads, and is much smaller', () => {
    let s = newGame({ seed: 7, persona: { id: 'p', name: 'Aziz', position: 'ST', bonus: {} } });
    for (let i = 0; i < 12; i++) s = playWeek(s, trainingOffer(s)[0]).state;
    const c = serverCopy(s);
    expect(c.persona).toEqual(s.persona);
    expect(c.account).toEqual(s.account);
    expect(Object.keys(c.matches)).toEqual(Object.keys(s.matches));
    for (const m of Object.values(c.matches)) {
      expect(m.score).toEqual(s.matches[m.id].score);
      expect(m.lineups).toBeUndefined();
      expect(m.players).toBeUndefined();
    }
    expect(Object.values(c.matches).filter((m) => m.events.length).length).toBeLessThanOrEqual(SERVER_COPY_EVENTS);
    expect(Object.values(c.clubs).every((x) => x.squad.length === 0)).toBe(true);
    expect(c.clubs[s.persona.clubId].name).toBe(s.clubs[s.persona.clubId].name);
    expect(c.seasons.map((z) => [z.tier, z.index, z.week, z.table])).toEqual(s.seasons.map((z) => [z.tier, z.index, z.week, z.table]));
    expect(JSON.stringify(c).length).toBeLessThan(JSON.stringify(s).length / 3);
  });
});
