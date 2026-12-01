import { useState } from 'react';
import {
  captainOf,
  squadAvg,
  nextLineup,
  currentSeason,
  dayOf,
  getTrainingOption,
  missionProgress,
  normalizeAccount,
  personaLevel,
  personaView,
  sortTable,
  tierName,
  seasonWeeks,
  trainingOffer,
  STAT_KEYS,
  constants as C,
  type GameState,
  type PersonaView,
  type TrainingId,
} from '@futbolchi/engine';
import { lang, tx } from '../i18n';
import { LeagueBoard } from '../components/LeagueBoard';
import { seasonTexts } from '../i18n/season';
import { uiTexts } from '../i18n/ui';
import { SeasonStart } from './SeasonStart';
import { WinterWindow } from './WinterWindow';
import { Avatar } from '../art/Avatar';
import { CoachGuide } from '../coach/CoachGuide';
import { progressTexts } from '../i18n/progress';
import { RatingCard } from '../components/RatingCard';
import { LeaguePath } from '../components/LeaguePath';
import { LineupBoard } from '../components/LineupBoard';
import { Crest } from '../components/Crest';
import { shortClubName } from '../components/names';
import { IconArrow, IconCheck, IconPlayer, IconTrophy, IconWeek } from '../components/icons';
import type { HubView } from '../components/GameBar';

interface Props {
  state: GameState;
  /** The section on show (phone: one at a time; PC: the week shows all three columns). */
  view: HubView;
  onView: (v: HubView) => void;
  /** Day 1: the chosen training (one of the three offered). */
  onTrain: (option: TrainingId) => void;
  /** Day 2: play the match. */
  onPlayMatch: () => void;
  /** The season-start banner was read. */
  onOpenSeason: () => void;
  /** The answer to the winter transfer window: a club to move to, or null to stay. */
  onWindow: (clubId: string | null) => void;
  /** The coach waits while another sheet is open. */
  coachHold?: boolean;
}

/** 0–3 blocks: how tiring a training is. */
const fatigueBlocks = (f: number) => (f < 0 ? 0 : f <= 5 ? 1 : f <= 10 ? 2 : 3);

/** What a training strengthens (▲), whether it risks an injury, and how tiring it is. */
function TrainingChoice({ id, on, onPick }: { id: TrainingId; on: boolean; onPick: () => void }) {
  const opt = getTrainingOption(id);
  const pt = progressTexts();
  const u = uiTexts();
  const rest = opt.focus.length === 0;
  const f = opt.fatigue;
  const tiring = f < 0 ? u.fatigueShort.down : f <= 5 ? u.fatigueShort.low : f <= 10 ? u.fatigueShort.mid : u.fatigueShort.high;
  const blocks = fatigueBlocks(f);
  return (
    <button type="button" role="radio" aria-checked={on} className={`tchoice ${on ? 'on' : ''}`} onClick={onPick}>
      <span className="tc-tick" aria-hidden>
        {on && <IconCheck />}
      </span>
      <span className="tc-main">
        <b className="tc-name">{tx.trainingNames[id]}</b>
        <span className="tc-chips">
          {rest ? (
            <>
              <span className="chip blue">{u.restChips[0]}</span>
              <span className="chip grey">{u.restChips[1]}</span>
            </>
          ) : (
            opt.focus.map((k) => (
              <span key={k} className="chip good">
                ▲ {tx.stats[k]}
              </span>
            ))
          )}
          {opt.injuryRisk > 0 && <span className="chip bad">{pt.injuryRisk}</span>}
        </span>
        <span className="tc-tiring">{tiring}</span>
      </span>
      <span className="tc-pips" aria-label={tiring}>
        <small>{tx.fatigue}</small>
        <span>
          {[0, 1, 2].map((i) => (
            <i key={i} className={i < blocks ? 'on' : ''} />
          ))}
        </span>
      </span>
    </button>
  );
}

/** Attributes, the key ones (★) first, then fatigue. */
function StatList({ persona }: { persona: PersonaView }) {
  const w = C.POSITION_WEIGHTS[persona.position];
  const keys = [...STAT_KEYS].sort((a, b) => Number(w[b] >= 0.15) - Number(w[a] >= 0.15));
  const fatigue = Math.round(persona.fatigue);
  return (
    <ul className="slist">
      {keys.map((k) => {
        const key = w[k] >= 0.15;
        return (
          <li key={k} className={key ? 'key' : ''}>
            <span className="sl-name">
              {key ? '★ ' : ''}
              {tx.stats[k]}
            </span>
            <span className="bar">
              <i style={{ width: `${Math.min(100, persona.stats[k])}%` }} />
            </span>
            <b>{Math.floor(persona.stats[k])}</b>
          </li>
        );
      })}
      <li className={`fat ${fatigue >= 70 ? 'high' : fatigue >= 40 ? 'mid' : 'low'}`}>
        <span className="sl-name">{tx.fatigue}</span>
        <span className="bar">
          <i style={{ width: `${fatigue}%` }} />
        </span>
        <b>{fatigue}%</b>
      </li>
    </ul>
  );
}

export function WeekScreen({ state, view, onView, onTrain, onPlayMatch, onOpenSeason, onWindow, coachHold }: Props) {
  const season = currentSeason(state);
  const offer = trainingOffer(state);
  const [choice, setChoice] = useState<TrainingId | null>(null);
  const [board, setBoard] = useState(false);
  const persona = personaView(state.persona);
  const club = state.clubs[persona.clubId];
  const fx = season.fixtures.find((f) => f.week === season.week && (f.homeId === club.id || f.awayId === club.id));
  const st = seasonTexts();
  const u = uiTexts();
  const pt = progressTexts();
  // the big moments of a season come first: its start, then the winter break
  const startBanner = season.week === 1 && dayOf(state) === 'training' && !season.opened;
  const winter = !!state.window;
  const role = state.persona.squadRole;
  const fatigue = Math.round(persona.fatigue);
  const rows = sortTable(season.table, state.clubs);
  const placeOf = (id: string) => rows.findIndex((r) => r.clubId === id) + 1;
  const form = season.matchIds
    .map((id) => state.matches[id])
    .filter((m): m is NonNullable<typeof m> => !!m)
    .slice(-5)
    .map((m) => {
      const [mine, theirs] = m.homeId === club.id ? m.score : [m.score[1], m.score[0]];
      return mine > theirs ? 'W' : mine < theirs ? 'L' : 'D';
    }) as ('W' | 'D' | 'L')[];
  const atHome = fx ? fx.homeId === club.id : false;
  const day = dayOf(state);
  const lastTraining = (season.trainingLog.find((l) => l.week === season.week)?.optionId as TrainingId | undefined) ?? null;
  const level = personaLevel(persona);
  const captain = club.squad?.length ? captainOf(club.squad) : undefined;
  const gap = captain ? captain.ovr - level : null;
  // the rival from the bible (Odil), when he is in this squad
  const rival = club.squad?.find((p) => p.characterKey === 'odil');
  const teamNow = club.squad?.length ? squadAvg(club.squad) : null;
  const teamDelta = teamNow !== null ? teamNow - (season.teamStartOvr ?? teamNow) : 0;
  const acc = normalizeAccount(state.account);
  const rounds = seasonWeeks(season);

  // ---- pieces
  const opp = fx ? state.clubs[atHome ? fx.awayId : fx.homeId] : null;
  const nextMatch = fx && (
    <section className="nm fixture" aria-label={tx.nextMatch(state.clubs[fx.homeId].name, state.clubs[fx.awayId].name)}>
      <div className="nm-top">
        <span className="nm-eyebrow">
          <span className="d-only">{u.nextMatch(season.week, tierName(season.tier, lang))}</span>
          <span className="m-only">{u.nextMatch(season.week, tierName(season.tier, lang)).split(' · ').filter((_, i) => i !== 1).join(' · ')}</span>
        </span>
        <span className="chip navy">{atHome ? tx.homeLabel : tx.awayLabel}</span>
      </div>
      <div className="nm-teams">
        {[fx.homeId, fx.awayId].map((id, i) => (
          <span key={id} className={`nm-team ${i ? 'away' : 'home'} ${id === club.id ? 'me' : ''}`}>
            <Crest club={state.clubs[id]} size={44} />
            <span className="nm-name">
              <b>{shortClubName(state.clubs[id].name)}</b>
              <small>{u.place(placeOf(id))}</small>
            </span>
          </span>
        ))}
        <span className="nm-vs" aria-hidden>
          {u.vs}
        </span>
      </div>
      <div className="nm-foot">
        {opp?.style ? (
          <span className="nm-style">
            <span className="d-only">{pt.opponentStyle}</span>
            <span className="m-only">{u.opponent}</span>: <b>{pt.clubStyles[opp.style]}</b>
          </span>
        ) : (
          <span />
        )}
        <span className="nm-form" aria-label={`${tx.formLabel}: ${form.map((r) => tx.formNames[r]).join(', ') || u.formNone}`}>
          {u.form}
          {form.length ? (
            form.map((r, i) => (
              <i key={i} className={`f-${r}`} title={tx.formNames[r]}>
                {tx.formLetters[r]}
              </i>
            ))
          ) : (
            <em>{u.formNone}</em>
          )}
        </span>
      </div>
    </section>
  );

  const rivalCard = (where: string) =>
    rival || (captain && gap !== null) ? (
      <section className={`c-card rival ${where}`}>
        <span className="rv-badge" aria-hidden>
          {(rival ?? captain)!.name.slice(0, 1)}
        </span>
        <div className="rv-main">
          <span className="eyebrow-s">{rival ? u.rivalEyebrow(rival.name) : u.captainEyebrow(captain!.name)}</span>
          <b>
            {(() => {
              const other = rival ?? captain!;
              const g = other.ovr - level;
              return g > 0 ? u.rivalBehind(other.name, g) : g < 0 ? u.rivalAhead(other.name, -g) : u.rivalEven(other.name);
            })()}
          </b>
        </div>
        <div className="rv-nums">
          <span>
            {(rival ?? captain)!.name} <b>{(rival ?? captain)!.ovr}</b>
          </span>
          <span>
            {u.you} <b>{level}</b>
          </span>
        </div>
      </section>
    ) : null;

  const personaCard = (
    <section className="c-card pcard">
      <div className="pc-top">
        <span className="pc-figure" style={{ ['--club' as string]: club.color }}>
          <Avatar appearance={persona.appearance} kit={club.color} scale={1.5} className="pc-avatar" />
        </span>
        <div className="pc-info">
          <h2 className="pc-name">{persona.name}</h2>
          <p className="pc-meta">
            {tx.positions[persona.position]} · {tx.age(persona.age)}
          </p>
          <p className="pc-club">
            <Crest club={club} size={16} /> {club.name}
          </p>
          <div className="pc-rating">
            <RatingCard level={level} size="lg" />
            <span className="pc-career">
              {u.apps(persona.career.apps)} · {u.goals(persona.career.goals)}
              <br />
              {u.assists(persona.career.assists)}
            </span>
          </div>
        </div>
      </div>
      {role && (
        <p className={`role-pill ${role}`} title={st.roleHints[role]}>
          <b>{st.roles[role]}</b> <span>{st.roleHints[role]}</span>
        </p>
      )}
      {persona.injuryWeeksLeft > 0 && <p className="warn">{tx.injured(persona.injuryWeeksLeft)}</p>}
      <p className="eyebrow-s pc-stats-title">{u.statsTitle}</p>
      <StatList persona={persona} />
    </section>
  );

  const missions = (
    <section className="c-card missions">
      <p className="eyebrow-s">{u.missionsWeek}</p>
      <ul>
        {acc.missions.map((m) => {
          const p = missionProgress(acc, m);
          return (
            <li key={m.index}>
              <span className="ms-top">
                <span>{pt.missionNames[p.def.kind](p.def.target)}</span>
                <b>+{p.def.xp}</b>
              </span>
              <span className="bar xp">
                <i style={{ width: `${Math.min(100, (p.value / p.def.target) * 100)}%` }} />
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );

  const steps = (
    <ol className="steps" aria-label={u.days}>
      <li className={day === 'training' ? 'now' : 'done'}>
        <i>{day === 'training' ? 1 : <IconCheck size={12} />}</i>
        {u.stepTrain}
      </li>
      <li className="line" aria-hidden />
      <li className={day === 'match' ? 'now' : ''}>
        <i>2</i>
        {u.stepMatch}
      </li>
    </ol>
  );

  const today =
    day === 'match' ? (
      <section className="c-card today train-card">
        <p className="eyebrow-s green d-only">{pt.dayChip(2)}</p>
        {steps}
        <div className="match-day">
          <h2 className="px-title">{pt.matchDayTitle}</h2>
          <p className="muted">{pt.matchDayText}</p>
          <p className="trained-line">{lastTraining === 'rest' || lastTraining === null ? pt.todayRested : pt.todayTrained(tx.trainingNames[lastTraining as TrainingId])}</p>
          <div className="today-actions">
            <button type="button" className="ghost-btn lineup-btn" onClick={() => setBoard(true)}>
              {pt.lineupButton}
            </button>
            <button type="button" className="go-btn play-btn" onClick={onPlayMatch}>
              {pt.playMatch.replace(/\s*⚽\s*$/, '')} <IconArrow />
            </button>
          </div>
        </div>
      </section>
    ) : (
      <section className="c-card today train-card">
        <p className="eyebrow-s green d-only">{u.days}</p>
        {steps}
        <h2 className="px-title">{tx.trainingTitle}</h2>
        <p className="muted hint">{u.chooseOne}</p>
        <div className="options tgrid" role="radiogroup" aria-label={tx.trainingTitle}>
          {offer.map((id) => (
            <TrainingChoice key={id} id={id} on={choice === id} onPick={() => setChoice(id)} />
          ))}
        </div>
        <div className="fat-now m-only">
          <span>{u.fatigueNow}</span>
          <span className={`bar ${fatigue >= 70 ? 'high' : fatigue >= 40 ? 'mid' : 'low'}`}>
            <i style={{ width: `${fatigue}%` }} />
          </span>
          <b>{fatigue}%</b>
        </div>
        <div className="today-actions cta">
          <button type="button" className="go-btn play-btn" disabled={!choice} onClick={() => choice && onTrain(choice)}>
            {pt.trainButton} <IconArrow />
          </button>
        </div>
      </section>
    );

  const details = (
    <section className="c-card details">
      <p className="eyebrow-s">{u.careerTitle}</p>
      <LeaguePath tier={season.tier} />
      {gap !== null && <p className="detail-line">👑 {gap > 0 ? pt.captainGap(gap) : pt.captainAbove(-gap)}</p>}
      {rival && <p className="detail-line">{pt.rivalLine(rival.name, rival.ovr, level)}</p>}
      {teamNow !== null && <p className="detail-line">{pt.teamLine(teamNow.toFixed(1), `${teamDelta >= 0 ? '▲' : '▼'}${Math.abs(teamDelta).toFixed(1)}`)}</p>}
    </section>
  );

  const table = (
    <section className="c-card table-card">
      <div className="tc-head">
        <h2 className="px-title">{tierName(season.tier, lang)}</h2>
        <span className="chip blue">{st.round(Math.min(season.week, rounds), rounds)}</span>
      </div>
      <LeagueBoard key={`${season.id}-${season.tier}`} season={season} clubs={state.clubs} highlightId={club.id} personaName={persona.name} matches={state.matches} />
    </section>
  );

  return (
    <div className={`screen hub view-${view} day-${day}`}>
      <div className="hub-left">
        {personaCard}
        {rivalCard('d-only')}
        {view === 'me' && details}
        {view === 'me' && missions}
      </div>
      <div className="hub-center">
        {nextMatch}
        {today}
        {rivalCard('m-only')}
        <div className="d-only">{missions}</div>
      </div>
      <div className="hub-right">
        {table}
      </div>

      {startBanner && <SeasonStart state={state} onStart={onOpenSeason} />}
      {!startBanner && winter && <WinterWindow state={state} onAnswer={onWindow} />}

      {board &&
        (() => {
          const l = nextLineup(state);
          return l ? <LineupBoard lineup={l} onClose={() => setBoard(false)} /> : null;
        })()}

      {/* First week: the coach explains the screen (once, skippable) */}
      <CoachGuide
        key={day}
        lesson={day === 'training' ? 'week' : 'matchDay'}
        vars={{ name: persona.name, g: persona.appearance.gender }}
        onView={(v) => onView(v === 'train' ? 'week' : v)}
        hold={coachHold || startBanner || winter}
      />

      <nav className="m-tabs" aria-label={u.navLabel}>
        {(
          [
            ['me', u.nav.player, <IconPlayer key="i" />],
            ['week', u.nav.week, <IconWeek key="i" />],
            ['table', u.nav.table, <IconTrophy key="i" />],
          ] as const
        ).map(([v, label, icon]) => (
          <button key={v} type="button" className={view === v ? 'on' : ''} aria-current={view === v ? 'page' : undefined} onClick={() => onView(v)}>
            {icon}
            {label}
          </button>
        ))}
      </nav>
    </div>
  );
}
