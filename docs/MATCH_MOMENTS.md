# FUTPRO.UZ — Decision moments in the live match

In a live match the player makes the persona's big calls. The replay stops,
zooms in on the persona and asks a question. After the answer, the match is
played again from that moment with the choice, exactly like the match orders
(Harakat / Uslub / Ishonch): the engine is deterministic, so everything before
the moment stays the same.

Source of truth:

| Topic | Code |
|---|---|
| When a moment comes, the three duel choices, the shot aim and the keeper's dive | `packages/engine/src/sim/engine.ts` (`duelOptions`, `shoot`) |
| Tunable numbers | `packages/engine/src/sim/config.ts` (`MATCH_CONFIG.moments`) |
| Types | `packages/engine/src/types.ts` (`PersonaChoice`, `DuelPick`, `ShotAim`, the `moment` event) |
| The stop, and the full-screen scene with its result animation | `apps/web/src/replay/LiveReplay.tsx`, `apps/web/src/replay/MomentScene.tsx` |
| Texts (uz, en, ru) | `apps/web/src/i18n/moments.ts` |
| Balance check | `npx tsx packages/engine/scripts/moments-sim.ts [matches] [policies] [firstSeed]` |

## 1. The scene

Each moment takes the whole screen, in the flat illustrated style of the ads:
the stadium (floodlights, a crowd in both teams' colours), the persona seen
from behind with their name and number, and in front of them the defender
(duel) or the goal with the keeper (shot). The choices sit at the bottom on a
phone and beside the scene on a PC. After the pick the scene plays what came
of it — the persona runs past a falling defender, the defender takes the
ball, the pass flies, the ball goes to the aimed corner while the keeper dives
— with a big word over it (ALDAB O'TDING!, GOL!, QAYTARDI! …), then the replay
goes on from there.

## 2. The two moments

**Duel ("Nima qilasan?").** The persona has the ball past their own third
(attack frame x 30–90) with a defender closing in:

- **Aldab o'tish** — take the defender on;
- **Sherikka pas** — the best forward pass the engine sees;
- **Orqaga pas** — the safe ball back.

The persona is the hero: the player's own call gets a focus bonus (dribble
+22%, forward pass +12%, back pass +6%). Each choice shows that chance in
words (Xavfsiz ≥ 72%, O'rtacha ≥ 48%, Xavfli below) and as a percentage.

**Shot ("Qayerga tepasan?").** Every open-play shot of the persona: left,
middle or right. The keeper dives left 40%, middle 20%, right 40%; a keeper
with good positioning reads some shots first (at most 25%).

- **The keeper went the other way: always a goal.** An aimed shot is never
  blocked.
- The keeper guessed it: on target × 0.95 (corner) / × 1.05 (middle), and a
  goal only rarely (× 0.5 / × 0.3 of the usual chance).

## 3. How often and how strong

At most 10 duels and 8 shots a match, at least 2 minutes between two duels (a
shot may follow at once). Measured (150 matches, seeds 5000–5149):

| | Moments a match | Persona goals a match | Rating | Team wins |
|---|---|---|---|---|
| No moments (as before) | 0 | 0.35 | 6.76 | 33% |
| Random answers | 4.9 duels, 1.8 shots | 1.32 | 7.79 | 56% |
| Always dribble, random aims | 5.1 duels, 2.2 shots | 1.60 | 8.13 | 61% |

Not deciding changes nothing: a match with choices switched on but not yet
answered is played exactly as before.

## 4. Saves and old matches

Moments exist only when the match was played with `choices` (new matches in
the app). Matches played before have none and replay as they were. The answers
are stored in the match (`simPersona.choices`), so the replay shows the same
match later.
