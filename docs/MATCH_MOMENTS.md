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
| The question card, the stop and the zoom | `apps/web/src/replay/LiveReplay.tsx`, `apps/web/src/replay/MomentAsk.tsx` |
| Texts (uz, en, ru) | `apps/web/src/i18n/moments.ts` |
| Balance check | `npx tsx packages/engine/scripts/moments-sim.ts [matches] [policies] [firstSeed]` |

## 1. The two moments

**Duel ("Nima qilasan?").** The persona has the ball in the opponent's half
(attack frame x 50–84) with a defender closing in. Three choices:

- **Aldab o'tish** — take the defender on (dribbling and pace against his
  defending and pace; two defenders make it much harder);
- **Sherikka pas** — the best forward pass the engine sees (passing against the
  markers);
- **Orqaga pas** — the safe ball back to the defence.

Each shows its chance of working in words (Xavfsiz ≥ 72%, O'rtacha ≥ 48%,
Xavfli below) and as a percentage. A good choice is not always the safe one:
the forward pass may be cut out, the back pass gives up the attack.

**Shot ("Qayerga tepasan?").** Every open-play shot of the persona (not
headers, not set pieces): left, middle or right. The keeper dives left 42%,
middle 16%, right 42%; a keeper with good positioning reads the shot first
(GK_POS 60 → 12.5%, at most 35%).

| | On target | Goal if on target, keeper guessed it | Keeper went the other way |
|---|---|---|---|
| Corner (left / right) | × 0.92 | × 0.6 | × 1.9 |
| Middle | × 1.06 | × 0.35 | × 1.5 |

The ball flies to the aimed side and the keeper dives where he guessed, so the
player sees why a shot went in or was saved.

## 2. How often

At most 3 duels and 4 shots a match, at least 7 minutes between two duels (a
shot may follow a beaten defender at once). Measured: about 2 duels and 1.5
shots per match.

## 3. Fair to the player

- Not deciding changes nothing: a match with choices switched on but not yet
  answered is played exactly as before.
- The player's own call gets +4% success (full focus).
- Measured over 300 matches (seeds 5000–5299): persona goals per match 0.36
  without moments, 0.35 with random answers; wins 35% and 32% (within noise:
  another 240 matches gave 38% / 31%, 300 others 35% / 37% with the engine's
  own picks). Good answers (taking on a weak defender, aiming away from the
  keeper) do better.

## 4. Saves and old matches

Moments exist only when the match was played with `choices` (new matches in
the app). Matches played before have none and replay as they were. The answers
are stored in the match (`simPersona.choices`), so the replay shows the same
match later.
