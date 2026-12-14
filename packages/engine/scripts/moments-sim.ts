/**
 * Decision moments: how often they come and what the player's picks do to the
 * persona and the team (docs/MATCH_ENGINE.md, decision moments).
 *   npx tsx packages/engine/scripts/moments-sim.ts [matches=120] [none,random,dribble,pass,back,mirror] [firstSeed=100]
 */
import { newGame, playWeek, trainingOffer, playMatchDay, trainDay, currentSeason, type GameState, type PersonaChoice, type DuelPick, type ShotAim } from '../src';
import { runMatch } from '../src/sim';

type Policy = 'none' | 'auto' | 'random' | 'dribble' | 'pass' | 'back' | 'mirror';
function playOne(state: GameState, policy: Policy, rnd: () => number) {
  if (policy === 'none') return playMatchDay(state, {});
  let choices: PersonaChoice[] = [];
  let r = playMatchDay(state, { choices });
  for (let guard = 0; guard < 12; guard++) {
    const m = r.state.matches[r.matchId];
    if (!m.simPersona || !m.lineups) break;
    const log = runMatch({ matchId: m.id, seed: m.seed, lineups: m.lineups, persona: m.simPersona }).log;
    const open = log.find((a) => a.decision && !a.decision.pick);
    if (!open || policy === 'auto') break;
    const d = open.decision!;
    const aims: ShotAim[] = ['left', 'centre', 'right'];
    const mirror = open.type === 'DRIBBLE' || open.type === 'KNOCK_AND_RUN' ? 'dribble' : open.type === 'BACK_PASS' ? 'back' : 'pass';
    const pick = policy === 'mirror' && d.kind === 'duel' ? (mirror as DuelPick) : d.kind === 'shot' ? aims[Math.floor(rnd() * 3)] : policy === 'random' ? (['dribble', 'pass', 'back'] as DuelPick[])[Math.floor(rnd() * 3)] : (policy as DuelPick);
    choices = [...choices, { n: d.n, pick }];
    r = playMatchDay(state, { choices });
  }
  return r;
}
let seed = 1;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const policies: Policy[] = (process.argv[3]?.split(',') as Policy[]) ?? ['none', 'random', 'dribble', 'pass', 'back'];
const N = Number(process.argv[2] ?? 120);
for (const pol of policies) {
  let gf = 0, ga = 0, goals = 0, assists = 0, rating = 0, rated = 0, duels = 0, shots = 0, wins = 0, played = 0;
  for (let i = 0; i < N; i++) {
    let s = newGame({ seed: Number(process.argv[4] ?? 100) + i, persona: { id: 'p', name: 'Aziz', position: (['ST', 'W', 'CAM', 'CM'] as const)[i % 4], bonus: {} } });
    for (let w = 0; w < 2; w++) s = playWeek(s, trainingOffer(s)[0]).state;
    s = trainDay(s, trainingOffer(s)[0]).state;
    const r = playOne(s, pol, rnd);
    const m = r.state.matches[r.matchId];
    const ps = m.personaStats;
    if (ps && ps.minutes > 0) {
      played++;
      goals += ps.goals; assists += ps.assists;
      if (ps.rating != null) { rating += ps.rating; rated++; }
    }
    const side = m.personaSide === 'home' ? 0 : 1;
    if (m.score[side] > m.score[1 - side]) wins++;
    gf += m.score[side]; ga += m.score[1 - side];
    if (m.simPersona && m.lineups) {
      const log = runMatch({ matchId: m.id, seed: m.seed, lineups: m.lineups, persona: m.simPersona }).log;
      duels += log.filter((a) => a.decision?.kind === 'duel').length;
      shots += log.filter((a) => a.decision?.kind === 'shot').length;
    }
  }
  console.log(pol.padEnd(8), 'goals/m', (goals / played).toFixed(2), 'ast/m', (assists / played).toFixed(2), 'rating', (rating / rated).toFixed(2), 'win%', Math.round((wins / N) * 100), 'gf', (gf / N).toFixed(2), 'ga', (ga / N).toFixed(2), 'duel/m', (duels / N).toFixed(1), 'shot/m', (shots / N).toFixed(1));
}
