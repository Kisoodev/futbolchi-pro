/**
 * Plays whole careers with a sensible player and reports the season system
 * (docs/SEASON.md): promotion (top two), how a promoted club does a league up,
 * the offers of the winter and summer windows and the squad roles.
 *   npx tsx packages/engine/scripts/career-sim.ts [careers=30] [seasons=4] [policy=loyal|ambitious] [position=W]
 */
import {
  answerWindow,
  currentSeason,
  dayOf,
  getTrainingOption,
  newGame,
  personaLevel,
  playMatchDay,
  PROGRESSION_CONFIG,
  startNextSeason,
  trainDay,
  trainingOffer,
  type GameState,
  type Position,
  type TransferOffer,
} from '../src';

const N = Number(process.argv[2] ?? 30);
const SEASONS = Number(process.argv[3] ?? 4);
/** loyal = always stays; ambitious = takes the strongest offer that promises at least rotation. */
const policy = process.argv[4] ?? 'loyal';
const position = (process.argv[5] ?? 'W') as Position;
/** First seed is offset + 1 (season-sim.ts uses 0). */
const seedOffset = Number(process.argv[6] ?? 1000);
const W = PROGRESSION_CONFIG.WEIGHTS[position];

function pick(s: GameState) {
  const offer = trainingOffer(s);
  if (s.persona.fatigue >= 60 && offer.includes('rest')) return 'rest';
  const score = (id: string) => getTrainingOption(id).focus.reduce((t, k) => t + W[k], 0);
  return offer.slice().sort((a, b) => score(b) - score(a))[0];
}
const choose = (offers: TransferOffer[]): string | null => {
  if (policy !== 'ambitious') return null;
  const ok = offers.filter((o) => !o.blocked && o.level === 'up' && o.role !== 'backup');
  return ok[0]?.clubId ?? null;
};

const tierName: Record<number, string> = { 2: '1-liga', 3: '2-liga', 4: 'Akademiya' };
const finishes: Record<string, number[]> = {};
const ovrBySeason: number[][] = [];
const offerStats = { winter: { windows: 0, offers: 0, up: 0, same: 0, down: 0, blocked: 0, key: 0, rotation: 0, backup: 0 }, summer: { windows: 0, offers: 0, up: 0, same: 0, down: 0, blocked: 0, key: 0, rotation: 0, backup: 0 } };
const count = (kind: 'winter' | 'summer', offers: TransferOffer[]) => {
  const o = offerStats[kind];
  o.windows++;
  o.offers += offers.length;
  for (const x of offers) {
    o[x.level ?? 'same']++;
    if (x.blocked) o.blocked++;
    o[x.role ?? 'key']++;
  }
};
let reachedTop = 0;
const seasonsToTop: number[] = [];
let starts = 0, subs = 0, benches = 0;

for (let c = 1; c <= N; c++) {
  let s = newGame({ seed: seedOffset + c, persona: { id: 'me', name: 'Aziz', position, bonus: {} } });
  let top = 0;
  for (let k = 0; k < SEASONS; k++) {
    while (s.phase === 'training') {
      if (s.window) {
        count('winter', s.window.offers);
        s = answerWindow(s, choose(s.window.offers));
      }
      if (dayOf(s) === 'training') s = trainDay(s, pick(s)).state;
      const r = playMatchDay(s);
      const role = r.state.matches[r.matchId]?.personaStats?.role;
      if (role === 'start') starts++;
      else if (role === 'sub') subs++;
      else if (role === 'bench') benches++;
      s = r.state;
    }
    const season = currentSeason(s);
    const key = `S${k + 1} ${tierName[season.tier]}`;
    (finishes[key] ??= []).push(season.finalPosition ?? 0);
    (ovrBySeason[k] ??= []).push(personaLevel(s.persona));
    count('summer', s.transferOffers);
    if (!top && s.clubs[s.persona.clubId].tier === 2) top = k + 1;
    s = startNextSeason(s, choose(s.transferOffers));
  }
  if (top) {
    reachedTop++;
    seasonsToTop.push(top);
  }
}

console.log(`careers ${N} × ${SEASONS} seasons, policy ${policy}, position ${position}`);
for (const [k, xs] of Object.entries(finishes).sort()) {
  const up = xs.filter((p) => p <= 2).length;
  const down = xs.filter((p) => p >= 15).length;
  console.log(`${k.padEnd(16)} n=${String(xs.length).padStart(3)}  avg finish ${(xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(1).padStart(4)}  top2 ${((up / xs.length) * 100).toFixed(0).padStart(3)}%  bottom2 ${((down / xs.length) * 100).toFixed(0).padStart(3)}%`);
}
console.log('persona OVR at season end:', ovrBySeason.map((xs, i) => `S${i + 1} ${(xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(1)}`).join(' · '));
console.log(`reached the 1-liga: ${((reachedTop / N) * 100).toFixed(0)}% (after ${seasonsToTop.length ? (seasonsToTop.reduce((a, b) => a + b, 0) / seasonsToTop.length).toFixed(1) : '-'} seasons)`);
for (const [kind, o] of Object.entries(offerStats)) {
  console.log(`${kind}: ${(o.offers / Math.max(1, o.windows)).toFixed(2)} offers/window · up ${o.up} same ${o.same} down ${o.down} · blocked ${o.blocked} · key ${o.key} rotation ${o.rotation} backup ${o.backup}`);
}
console.log(`match roles: start ${starts}, sub ${subs}, bench ${benches}`);
