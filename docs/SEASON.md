# FUTPRO.UZ — The season system

How a season runs, how every league produces a real table, who goes up and down, and how transfers work.

Source of truth in code:

| Topic | Code |
|---|---|
| Season loop, end of season, awards | `packages/engine/src/season.ts` |
| Other leagues: fixtures and the quick score model | `packages/engine/src/leagues.ts` |
| Transfer windows, offers, squad roles | `packages/engine/src/transfers.ts` (`TRANSFER`) |
| Banner numbers: season preview, mid-season report, the persona's line | `packages/engine/src/seasonReport.ts` |
| Tunable numbers | `packages/engine/src/constants.ts` (`PROMOTION_SPOTS`, `RELEGATION_SPOTS`, `WINTER_BREAK_AFTER`, `ROUND_MONTHS`, `QUICK_SIM`) |
| Screens | `apps/web/src/screens/SeasonStart.tsx`, `WinterWindow.tsx`, `SummaryScreen.tsx`, `components/LeagueBoard.tsx`, `components/OfferCard.tsx` |

## 1. The road and the calendar

Three leagues of 16 clubs each: **Akademiya ligasi → 2-liga → 1-liga**. Every career starts at Etiqod Akademiyasi in the academy league (docs/LEAGUE.md).

- **30 rounds** a season: a double round-robin, 15 home and 15 away games.
- **Points:** win 3, draw 1, loss 0. Ties are split by goal difference, then goals scored, then the club name.
- **Calendar:** rounds 1–15 from August to November; the **winter break** (December–January) brings the **winter transfer window**; rounds 16–30 from February to May. The week header shows it: "1-mavsum · 13/30-tur · Noyabr".

## 2. Every league plays every week

Every league has a real table with real points, so promotion and relegation always come from the standings.

- **The persona's league** is played by the full possession-chain match engine (docs/MATCH_ENGINE.md), both clubs with named XIs.
- **The other two leagues** use a quick, deterministic score model on the clubs' squad strength: each side's goals follow a Poisson distribution with mean `1.3 × e^(±0.113 × (gap + 1.2 home) / 2)`. Calibrated against the match engine's strength check:

| Gap (OVR) | Stronger side wins | Draws | Goals per game |
|---|---|---|---|
| 0 | 37% | 26% | 2.6 |
| 5 | 55% | 23% | 2.7 |
| 15 | 86% | 10% | 3.6 |

Fixtures of the other leagues are not stored. They are rebuilt from the season seed when needed, which keeps saves small. **Older saves** get the other tables on their next match day, with the rounds already played caught up, so every table shows the same number of games.

## 3. Promotion and relegation

- **The top two of each league go up.** The bottom two of the league above come down in their place, so every league keeps 16 clubs. Nobody goes down from the academy league, and the 1-liga has no promotion: its goal is the title.
- **Squads change over the summer.** Every NPC changes by −2…+3 and stays inside the new league's range.
- **Promoted clubs** also sign players: +2 OVR for every player, inside the new range. Odil is the exception: he grows at his own pace (`teamGrowth.ts`), so the rival race stays fair.
- **A promoted Etiqod moves up with its squad.** The squad keeps growing week by week with training (`teamGrowth.ts`), now up to the new league's range.

## 4. The season banners

1. **Season start:** shown on the first training day, once per season (`Season.opened`).
   - The league, 16 clubs and 30 rounds (15 home, 15 away), and the points rule.
   - Who goes up and who goes down, the winter break and the calendar.
   - The club's aim: title, promotion, top eight, or staying up. It comes from where the squad's strength ranks in the league: the experts' prediction.
   - The favourite (the strongest squad), last season's finish and the persona's squad role.
2. **Winter break:** opens after round 15 (`GameState.window`).
   - The club's place, points, W-D-L and goals, plus the gap to promotion or relegation.
   - The persona's first half and the coach's role review.
   - The winter offers.
   - The window lapses if the player trains without answering it.
3. **Season end:** four banners in the summary screen.
   - **Team:** the final place, with a champion, promoted, relegated or stayed ribbon, and the final table.
   - **You:** apps, starts, goals (saves for a keeper), assists (clean sheets for a defender), average rating, rating growth, the persona's places in the league's lists, the best game and the story.
   - **League:** top 5 scorers, assists and best average rating (at least a third of the season played). It also shows every league's champion and who went up and down.
   - **Transfers:** the summer window.

When a season ends, the per-player lines of the league (`Season.players`) are reduced to the top lists (`Season.awards`), which keeps saves small.

## 5. Transfers

Offers come **twice a season**:

- **Winter window:** after round 15. The move takes effect at once, and the season continues in the new club's league.
- **Summer window:** after round 30. The move takes effect for the next season.

### Who bids

Clubs judge the persona's **market level**:

```
market = OVR + clamp((form − 6.5) × 4, −5, +6) + (1 if the club sits in the top two)
```

`form` is the persona's average rating over their last 12 played games. With fewer than 4 games, it counts as 6.5.

A club bids only when `market ≥ its squad average − 3`. So:

- a player in great form hears from stronger clubs, often a league up;
- an average one hears from clubs like their own;
- a struggling one mostly hears from weaker clubs.

| Form (average rating) | Summer offers | Winter offers |
|---|---|---|
| ≥ 7.2 | 3: the strongest club within reach always calls | 2 |
| ≥ 6.8 | 2–3 | 1–2 |
| ≥ 6.3, or too few games | 1–2 | 0–1 |
| below 6.3 | 0–1 | 0 |

Which clubs bid also depends on form. In good form, stronger clubs are favoured; in poor form, weaker ones. In winter, clubs of the persona's own league rarely bid.

### Every offer names a squad role

| Role | Offered when (persona OVR − club average) | Starts | When not starting |
|---|---|---|---|
| Key player (Asosiy) | ≥ +2 | every match | — |
| Rotation (Rotatsiya) | −2 … +2 | ~65% (50% when tired, fatigue ≥ 60) | comes on 70% |
| Backup (Zaxira) | below −2 | ~25% | comes on 50% |

A big club may want the persona only as a backup, and a small one may make them its star. So the biggest offer is not always the best one: match XP needs minutes.

A benched persona sits first on the bench. A substitute comes on between minutes 60 and 75, in their own slot or replacing a tired starter whose slot suits them.

**At the first club, the academy, the persona always starts.**

### The persona's club can say no (winter only)

- It does not sell to a club of its own league (a rival).
- It does not let a key player go while it sits in the promotion places.

Refused offers are shown with the reason and cannot be taken. In summer every move is free.

### Earning a bigger role

The coach reviews the persona's role at every window. The role never gets smaller. It steps up:

- to the role the persona's OVR earns now, if that is bigger;
- one more step, if the last 6 games averaged 7.0 or more.

## 6. Measured

`npx tsx packages/engine/scripts/career-sim.ts 40 4 <policy> W 5000000` (40 careers × 4 seasons, winger, sensible training, random worlds). *loyal* always stays; *ambitious* takes the strongest "up" offer that promises at least rotation.

| | Loyal (stays at Etiqod) | Ambitious (moves up) |
|---|---|---|
| Season 1, academy: top two | 30% | 30% |
| Etiqod a second time in the academy: top two | 46% | — |
| Reached the 1-liga within 4 seasons | 53% (after 3.3 seasons) | 93% (after 3.2 seasons) |
| Persona OVR after seasons 1 / 2 / 3 / 4 | 63.4 / 69.5 / 74.2 / 78.0 | 63.4 / 70.1 / 75.5 / 79.3 |
| Offers per window: summer / winter | 2.1 / 1.0 | 2.0 / 0.9 |
| Winter offers the club refuses | 49% | 43% |
| Offers by level (summer): up / same / down | 137 / 59 / 147 | 61 / 51 / 200 |

The ambitious player meets weaker clubs' offers most of the time: they already play for strong clubs, so most clubs within reach are below them.

First-season title race (`scripts/season-sim.ts 100 W smart`, worlds 1–100): Etiqod champions 18%, top two 39%, average finish 4.5. Resting whenever possible: champions 9%, top two 18%.

## 7. Saves

Every new field is optional. Saves from before this system keep working:

- `Season.others`, `startTier`, `players`, `awards`, `moves`, `opened`;
- `GameState.window`;
- `Persona.squadRole`;
- `TransferOffer.role`, `level`, `blocked`.

Loading a save never rewrites it. Checked with saves made by the previous version: mid-season, a match day before the winter break, a season summary with an old offer, a second season. On load the persona, the account, the matches, the seasons and the clubs come back identical, then play on through the winter window and the next season.

Long careers: when a new season starts, matches of seasons older than the last finished one keep their score and the persona's numbers but drop their replay data (`compactHistory` in `season.ts`). A full match is about 14 KB and browsers keep about 5 MB, so this keeps the save from filling up.

In older saves:

- the other leagues' tables appear on the next match day;
- the season-start banner shows only on a season's first round;
- an old summer offer without a role is taken as the role the persona's OVR earns at that club.
