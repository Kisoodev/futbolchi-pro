/**
 * The live 2D replay of a v2 match: every highlight is played as the chain of
 * actions that led to it, with all 22 players — small faces, names, kits —
 * moving in their team shape. The persona is drawn in gold.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  constants,
  HAIR_COLORS,
  HAIR_STYLES_BY_GENDER,
  HEAD_SHAPES,
  hashSeed,
  rosterLook,
  type Appearance,
  type CharacterKey,
  type Club,
  type Match,
  type Point,
  type Kit,
  type LineupPlayer,
  type OrderLevel,
  type PersonaChoice,
  type PersonaOrder,
  type Side,
  type SimEvent,
} from '@futbolchi/engine';
import { tx } from '../i18n';
import { eventText } from '../i18n/events';
import { replayTexts } from '../i18n/replay';
import { progressTexts } from '../i18n/progress';
import { drawAvatar, HAIR_HEX, headBox, SKIN_HEX } from '../art/avatarRects';
import { kitStroke, matchKits, paintShirt } from './kits';
import { buildScenes, liveFrameAt, livePlayers, ownerBefore, pitchAt, rebuildLog, type LivePlayer, type PitchState, type Scene } from './liveScenes';
import { COLORS, drawPitchBase, PIXEL_FONT, SPEEDS, useFitPitch, type ReplayProps } from './PitchReplay';
import { Crest } from '../components/Crest';
import { uiTexts } from '../i18n/ui';
import { IconPause, IconPlay, IconSkip } from '../components/icons';
import { MomentScene, type SceneFigure, type SceneResult } from './MomentScene';

const GK_KITS = ['#ffd23f', '#ff7a1a'];

/** A deterministic, plain look for players without their own (most NPCs). */
function npcLook(id: string): Appearance {
  const h = hashSeed('look', id);
  const pick = <T,>(xs: readonly T[], salt: number) => xs[hashSeed(h, salt) % xs.length];
  const skins = ['light', 'medium', 'medium', 'tan', 'tan'] as const;
  const hairColors = HAIR_COLORS.filter((c) => c !== 'red' && c !== 'blonde');
  const styles = HAIR_STYLES_BY_GENDER.male.filter((x) => ['short', 'sidepart', 'spiky', 'buzz', 'curly'].includes(x));
  return {
    ...constants.DEFAULT_APPEARANCE,
    gender: 'male',
    headShape: pick(HEAD_SHAPES, 1),
    skinTone: pick(skins, 2),
    hairStyle: pick([...styles, 'short', 'sidepart'], 3),
    hairColor: pick([...hairColors, 'black', 'black'], 4),
    facialHair: 'none',
  };
}

type HeadCache = Map<string, HTMLCanvasElement>;

/** The player's face, cut from the pixel avatar (cached per player). */
function headSprite(cache: HeadCache, p: LivePlayer, look: Appearance, kit: string): HTMLCanvasElement {
  const key = `${p.id}|${kit}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const full = document.createElement('canvas');
  full.width = 128;
  full.height = 256;
  const fctx = full.getContext('2d')!;
  drawAvatar(fctx, look, kit, 0, 0, 2);
  const hb = headBox(look);
  const box = { x: hb.x * 2, y: hb.y * 2, w: hb.w * 2, h: hb.h * 2 };
  const c = document.createElement('canvas');
  c.width = box.w;
  c.height = box.h;
  c.getContext('2d')!.drawImage(full, box.x, box.y, box.w, box.h, 0, 0, box.w, box.h);
  cache.set(key, c);
  return c;
}

/** How far the pitch zooms in on a decision moment (keep in sync with .pitch-wrap.asking in redesign.css). */
const ZOOM = 1.5;
/** Shirt numbers by slot (the scene shows them big). */
const SHIRT_NUMBER: Record<string, number> = { GK: 1, RB: 2, LB: 3, LCB: 4, RCB: 5, CDM: 6, RW: 7, CM: 8, ST: 9, CAM: 10, LW: 11 };

export function LiveReplay({ match, clubs, personaName, personaLook, onFinished, sideTop, sideBottom, hold = false, orders = [], onOrders, onChoice }: ReplayProps) {
  const rt = replayTexts();
  const { areaRef, boardRef, frameW } = useFitPitch();
  const log = useMemo(() => rebuildLog(match) ?? [], [match]);
  const players = useMemo(() => livePlayers(match), [match]);
  const { scenes, total } = useMemo(() => buildScenes(match, log), [match, log]);
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(!hold);
  useEffect(() => setPlaying(!hold), [hold]);
  const [speed, setSpeed] = useState(1);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const finishedRef = useRef(false);
  const heads = useRef<HeadCache>(new Map());

  // ---- decision moments: the replay stops where the persona must decide (the match is then played again from there)
  const stops = useMemo(
    () =>
      onChoice
        ? scenes.flatMap((sc) =>
            sc.steps.filter((st) => sc.actions[st.j].decision && !sc.actions[st.j].decision!.pick).map((st) => ({ t: st.start, a: sc.actions[st.j], scene: sc })),
          )
        : [],
    [scenes, onChoice],
  );
  const stopsRef = useRef(stops);
  stopsRef.current = stops;
  /** Moments already answered (the new match may arrive a frame later). */
  const answered = useRef(new Set<number>());
  const reached = useRef<(typeof stops)[number] | null>(null);
  const [asking, setAsking] = useState<(typeof stops)[number] | null>(null);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = now - last;
      last = now;
      setT((prev) => {
        const next = Math.min(total, prev + dt * speed);
        const stop = stopsRef.current.find((x) => x.t > prev - 0.5 && x.t <= next && !answered.current.has(x.a.decision!.n));
        if (stop) {
          reached.current = stop;
          return stop.t;
        }
        return next;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed, total]);

  useEffect(() => {
    if (t >= total && !finishedRef.current) {
      finishedRef.current = true;
      setPlaying(false);
      onFinished?.();
    }
  }, [t, total, onFinished]);

  useEffect(() => {
    const st = reached.current;
    if (st && t === st.t) {
      reached.current = null;
      setPlaying(false);
      setAsking(st);
    }
  }, [t]);
  const choose = (pick: PersonaChoice['pick']) => {
    if (!asking || !onChoice) return;
    answered.current.add(asking.a.decision!.n);
    // the match is played again with the pick; the scene shows what came of it
    onChoice({ n: asking.a.decision!.n, pick });
  };
  /** What came of the answered moment (from the match played again). */
  const sceneResult = useMemo((): SceneResult | null => {
    if (!asking) return null;
    const a = log.find((x) => x.decision?.n === asking.a.decision!.n && x.decision.pick);
    if (!a) return null;
    const pick = a.decision!.pick!;
    if (a.decision!.kind === 'shot') {
      const outcome = a.outcome === 'GOAL' ? 'goal' : a.outcome === 'SAVED_CAUGHT' || a.outcome === 'SAVED_PARRIED' ? 'saved' : a.outcome === 'BLOCKED' ? 'blocked' : 'wide';
      return { kind: 'shot', pick: pick as SceneResult['pick'] as never, outcome, dive: a.decision!.dive };
    }
    const outcome =
      a.type === 'DRIBBLE' || a.type === 'KNOCK_AND_RUN'
        ? a.outcome === 'BEAT' ? 'beat' : a.outcome === 'FOUL_WON' ? 'fouled' : 'lost'
        : a.outcome === 'COMPLETE' || a.outcome === 'LOOSE_KEPT' ? 'passed' : 'cut';
    return { kind: 'duel', pick: pick as never, outcome };
  }, [asking, log]);
  const sceneDone = useCallback(() => {
    setAsking(null);
    setPlaying(true);
  }, []);

  const frame = liveFrameAt(scenes, t);
  const scene: Scene | undefined = scenes[frame.sceneIndex];
  const current = scene?.event;
  const action = scene && frame.j >= 0 ? scene.actions[frame.j] : undefined;
  const state = scene ? pitchAt(scene, frame.j, frame.k) : null;

  const looks = useMemo(() => {
    const m = new Map<string, Appearance>();
    for (const p of players.values()) {
      if (p.persona && personaLook) m.set(p.id, personaLook);
      else if (p.characterKey) m.set(p.id, rosterLook(p.characterKey as CharacterKey));
      else m.set(p.id, npcLook(p.id));
    }
    return m;
  }, [players, personaLook]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const w = wrap.clientWidth;
    const h = Math.round((w * 68) / 105);
    const dpr = window.devicePixelRatio || 1;
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.height = `${h}px`;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
    drawPitchBase(ctx, w, h);
    if (state && scene) drawLive(ctx, w, h, state, scene, action?.playerId ?? null, action?.targetId ?? null, players, looks, heads.current, match, clubs);
    if (current?.type === 'goal' && frame.arrived) drawGoalBanner(ctx, w, h, current.actor === 'persona', rt.outcome.GOAL ?? '');
  });

  const visible = scenes.slice(0, frame.sceneIndex + (frame.arrived ? 1 : 0)).map((s) => s.event);
  const home = clubs[match.homeId];
  const away = clubs[match.awayId];
  const done = t >= total;
  const shownScore = done ? match.score : frame.score;
  const minute = done ? 90 : action?.minute ?? current?.minute ?? 0;
  const actorName = action ? players.get(action.playerId)?.name : undefined;
  const targetName = action?.targetId ? players.get(action.targetId)?.name : undefined;
  const isPass = action && ['SHORT_PASS', 'LONG_PASS', 'THROUGH_BALL', 'BACK_PASS', 'KICK_OFF', 'THROW_IN'].includes(action.type);
  const actionLine = action
    ? `${rt.action[action.type]} · ${isPass && actorName && targetName && action.outcome !== 'INTERCEPTED' ? rt.passTo(actorName, targetName) : actorName ?? ''}${frame.k > 0.85 && rt.outcome[action.outcome] ? ` — ${rt.outcome[action.outcome]}` : ''}`
    : '';

  // ---- live numbers: everything in the log up to the action on screen
  const upTo = done ? log.length - 1 : scene ? scene.firstIndex + Math.max(0, frame.j) - (asking ? 1 : 0) : -1;
  const live = useMemo(() => liveStats(log, upTo), [log, upTo]);
  const pt = progressTexts();

  // ---- the persona's orders (three levels each); a new order counts from the next minute
  const meId = match.lineups?.[match.personaSide ?? 'home'].starters.find((p) => p.persona)?.id ?? '';
  const personaOn = !!match.personaStats && match.personaStats.role === 'start' && !!meId && !live.off.has(meId);
  const now = orderAt(orders, minute);
  const give = (key: 'effort' | 'mentality' | 'confidence', level: OrderLevel) => {
    if (!onOrders || done) return;
    const from = Math.min(90, minute + 1);
    onOrders([...orders.filter((o) => o.from < from), { from, effort: now.effort, mentality: now.mentality, confidence: now.confidence, [key]: level }]);
  };
  const [tab, setTab] = useState<'key' | 'all' | 'lineups'>('key');
  const nameOf = (id: string) => (players.get(id)?.persona ? personaName : players.get(id)?.name ?? '');
  const u = uiTexts();

  // ---- the persona's own numbers so far
  const myGoals = visible.filter((e) => e.type === 'goal' && e.actor === 'persona').length;
  const myAssists = visible.filter((e) => e.type === 'goal' && e.detail?.assistByPersona).length;
  let myShots = 0;
  for (let i = 0; i <= upTo && i < log.length; i++) {
    const a = log[i];
    if (a.playerId === meId && (a.type === 'SHOOT' || a.type === 'HEADER' || a.type === 'PENALTY')) myShots++;
  }
  const ps = match.personaStats;
  const played = !!ps && ps.minutes > 0;
  const restart = () => {
    setT(0);
    finishedRef.current = false;
    setPlaying(true);
  };

  // ---- the feed: the key moments first, the rest one tap away
  const isKey = (e: (typeof visible)[number]) =>
    e.type === 'goal' || e.type === 'card' || e.type === 'injury' || e.actor === 'persona' || !!e.detail?.assistByPersona || (e.type === 'substitution' && e.detail?.personaIn !== undefined);
  const feed = visible.map((e, i) => ({ e, i })).filter(({ e }) => tab !== 'key' || isKey(e));
  const hidden = visible.length - visible.filter(isKey).length;
  const half: 1 | 2 = minute > 45 ? 2 : 1;
  const askOppId = (() => {
    if (!asking) return '';
    const a = asking.a;
    if (a.decision!.kind === 'duel' && a.opponentIds[0]) return a.opponentIds[0];
    // no one closing in (or a shot): the nearest defender / the keeper
    for (const [id, r] of asking.scene.roster) if (r.side !== a.side && (a.decision!.kind === 'shot' ? r.slot === 'GK' : r.slot === 'LCB' || r.slot === 'RCB')) return id;
    return '';
  })();
  const sceneKits = matchKits(home, away);
  const figureOf = (side: Side, id: string): SceneFigure => {
    const look = looks.get(id);
    const slot = asking?.scene.roster.get(id)?.slot;
    const p = players.get(id);
    return {
      name: p?.persona ? personaName : p?.name ?? '…',
      kit: sceneKits[side],
      skin: look ? SKIN_HEX[look.skinTone] : '#c98e60',
      hair: look ? HAIR_HEX[look.hairColor] : '#2b1d14',
      number: slot ? SHIRT_NUMBER[slot] : 17,
    };
  };
  // zoom in on the moment (the ball), in % of the pitch
  const zoomAt = asking ? { x: Math.min(85, Math.max(15, asking.a.from.x)), y: Math.min(80, Math.max(20, asking.a.from.y)) } : null;

  return (
    <div className="replay live">
      <div className="replay-main">
        <div ref={areaRef} className="pitch-area">
          <div className="pitch-frame" style={frameW ? { width: frameW } : undefined}>
            <div ref={boardRef} className="board">
              <div className="sb">
                <span className="sb-team home">
                  <Crest club={home} size={30} />
                  <span>{home.name}</span>
                </span>
                <span className="sb-mid">
                  <b className="sb-score">
                    {shownScore[0]}
                    <i>:</i>
                    {shownScore[1]}
                  </b>
                  <span className="sb-min">{done ? tx.fullTime : `${minute}′ · ${u.half(half)}`}</span>
                </span>
                <span className="sb-team away">
                  <span>{away.name}</span>
                  <Crest club={away} size={30} />
                </span>
              </div>
              <div className="live-stats">
                <span className="ls-num">{live.possession[0]}%</span>
                <span className="ls-bar" aria-label={rt.stats.possession}>
                  <i style={{ width: `${live.possession[0]}%` }} />
                </span>
                <span className="ls-num">{live.possession[1]}%</span>
                <span className="ls-label">
                  {rt.stats.possession} · {rt.stats.shots} {live.shots[0]}–{live.shots[1]} · {rt.stats.onTarget} {live.onTarget[0]}–{live.onTarget[1]}
                </span>
              </div>
            </div>
            <div ref={wrapRef} className={`pitch-wrap ${asking ? 'asking' : ''}`}>
              <canvas ref={canvasRef} className="pitch" aria-label={tx.pitchLabel} style={zoomAt ? { transformOrigin: `${zoomAt.x}% ${zoomAt.y}%` } : undefined} />
              {asking && zoomAt && (
                <span className="ma-spot" aria-hidden style={{ left: `${zoomAt.x + (asking.a.from.x - zoomAt.x) * ZOOM}%`, top: `${zoomAt.y + (asking.a.from.y - zoomAt.y) * ZOOM}%` }} />
              )}
              {action && !frame.arrived && !done && !asking && <div className="action-line">{actionLine}</div>}
              {current && frame.arrived && !done && (
                <div className={`caption ${current.actor === 'persona' ? 'me' : ''}`}>
                  <b>{current.minute}′</b> {eventText(current, match, clubs, personaName)}
                </div>
              )}
            </div>
          </div>
        </div>
        {asking && (
          <MomentScene
            kind={asking.a.decision!.kind}
            minute={asking.a.minute}
            me={figureOf(asking.a.side, meId)}
            opp={figureOf(asking.a.side === 'home' ? 'away' : 'home', askOppId)}
            odds={asking.a.decision!.odds}
            result={sceneResult}
            onPick={choose}
            onDone={sceneDone}
          />
        )}
        <div className={`play-controls ${asking ? 'hidden' : ''}`}>
          <button type="button" onClick={() => (done ? restart() : setPlaying(!playing))}>
            {playing ? <IconPause /> : <IconPlay size={14} />} {playing ? tx.pause : tx.play}
          </button>
          <button type="button" aria-label={`${tx.speed}: ${speed}×`} onClick={() => setSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length])}>
            {tx.speed} {speed}×
          </button>
          <button type="button" onClick={() => setT(total)} disabled={done}>
            <IconSkip /> {tx.skip}
          </button>
        </div>
      </div>
      <aside className="replay-side">
        {sideTop}
        <section className="my-game">
          <p className="eyebrow-s">{played || !ps ? u.yourGame : u.benchGame}</p>
          <div className="mg-stats">
            <span>
              <b className="gold">{done && ps?.rating != null ? ps.rating.toFixed(1) : '–'}</b>
              <small title={done ? undefined : u.ratingLater}>{u.rating}</small>
            </span>
            <span>
              <b>{myGoals}</b>
              <small>{u.goals(myGoals).replace(/^\d+\s*/, '')}</small>
            </span>
            <span>
              <b>{myAssists}</b>
              <small>{u.assists(myAssists).replace(/^\d+\s*/, '')}</small>
            </span>
            <span>
              <b>{myShots}</b>
              <small>{u.shots}</small>
            </span>
          </div>
          {onOrders && match.personaStats?.role === 'start' && (
            <div className={`orders ${personaOn && !done ? '' : 'off'}`}>
              {(['effort', 'mentality', 'confidence'] as const).map((key) => (
                <div key={key} className="order-row" role="radiogroup" aria-label={rt.orders[key]} title={personaOn ? rt.orders.hints[key][now[key]] : rt.orders.offPitch}>
                  <span className="order-name">{rt.orders[key]}</span>
                  <span className="order-seg">
                    {([0, 1, 2] as OrderLevel[]).map((lv) => (
                      <button
                        key={lv}
                        type="button"
                        role="radio"
                        aria-checked={now[key] === lv}
                        className={now[key] === lv ? 'on' : ''}
                        disabled={!personaOn || done}
                        onClick={() => now[key] !== lv && give(key, lv)}
                      >
                        {rt.orders.levels[key][lv]}
                      </button>
                    ))}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
        <div className="feed-head">
          <div className="side-tabs" role="tablist">
            {(
              [
                ['key', u.important],
                ['all', u.all],
                ['lineups', rt.tabs.lineups],
              ] as const
            ).map(([id, label]) => (
              <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>
                {label}
              </button>
            ))}
          </div>
          {tab === 'key' && hidden > 0 && <small>{u.hidden(hidden)}</small>}
        </div>
        {tab !== 'lineups' ? (
          <ol className="event-feed">
            {visible.length === 0 && done && <li className="muted">{tx.noEvents}</li>}
            {feed
              .slice()
              .reverse()
              .map(({ e, i }) => (
                <li
                  key={e.id}
                  className={`${e.actor === 'persona' ? 'me' : ''} ${e.type === 'goal' && (e.actor === 'persona' || e.detail?.assistByPersona) ? 'my-goal' : ''}`}
                  onClick={() => {
                    setT(scenes[i].start);
                    finishedRef.current = false;
                  }}
                >
                  <span className="min">{e.minute}′</span>
                  <span className="ev-icon">{tx.eventIcons[e.type]}</span>
                  <span>{eventText(e, match, clubs, personaName)}</span>
                </li>
              ))}
          </ol>
        ) : (
          <div className="lineups">
            {/* only our own bench */}
            {[match.personaSide ?? 'home'].map((side) => {
              const lu = match.lineups?.[side];
              const club = side === 'home' ? home : away;
              if (!lu) return null;
              const row = (p: LineupPlayer, starter: boolean) => (
                <li key={p.id} className={`${p.persona ? 'me' : ''} ${live.off.has(p.id) ? 'gone' : ''}`}>
                  <span className="lu-pos">{starter ? p.slot : p.position}</span>
                  <span className="lu-name">
                    {p.persona ? personaName : p.name}
                    {live.on.get(p.id) !== undefined && (
                      <em className="lu-in">
                        {' '}
                        ▲{live.on.get(p.id)}'{live.replaced.get(p.id) ? ` ↔ ${nameOf(live.replaced.get(p.id)!)}` : ''}
                      </em>
                    )}
                    {live.subOff.get(p.id) !== undefined && <em className="lu-out"> ▼{live.subOff.get(p.id)}'</em>}
                    {live.red.has(p.id) && <em className="lu-red"> 🟥</em>}
                  </span>
                  <span className="lu-ovr">{p.ovr}</span>
                </li>
              );
              return (
                <section key={side} className="lu-team">
                  <h4>
                    <Crest club={club} size={16} /> {club.name}
                    <small>4-3-3{lu.style ? ` · ${pt.clubStyles[lu.style]}` : ''}</small>
                  </h4>
                  {/* the starters are on the pitch above: only the bench here */}
                  <ul>{lu.bench.map((p) => row(p, false))}</ul>
                </section>
              );
            })}
          </div>
        )}
        {sideBottom}
      </aside>
    </div>
  );
}

/** Possession, shots and changes from the log up to (and including) action `upTo`. */
function liveStats(log: SimEvent[], upTo: number) {
  const poss = [0, 0];
  const shots = [0, 0];
  const onTarget = [0, 0];
  const on = new Map<string, number>();
  /** Who each substitute replaced. */
  const replaced = new Map<string, string>();
  const subOff = new Map<string, number>();
  const red = new Set<string>();
  const off = new Set<string>();
  const sideIdx = (s: string) => (s === 'home' ? 0 : 1);
  for (let i = 0; i <= upTo && i < log.length; i++) {
    const a = log[i];
    if (BALL_ACTIONS.has(a.type)) poss[sideIdx(ownerBefore(a))]++;
    if (a.type === 'SHOOT' || a.type === 'HEADER' || a.type === 'PENALTY') {
      shots[sideIdx(a.side)]++;
      if (a.outcome === 'GOAL' || a.outcome === 'SAVED_CAUGHT' || a.outcome === 'SAVED_PARRIED') onTarget[sideIdx(a.side)]++;
    }
    if (a.type === 'SUB') {
      subOff.set(a.playerId, a.minute);
      off.add(a.playerId);
      if (a.targetId) {
        on.set(a.targetId, a.minute);
        replaced.set(a.targetId, a.playerId);
      }
    }
    if (a.type === 'FOUL' && a.outcome === 'RED') {
      red.add(a.playerId);
      off.add(a.playerId);
    }
  }
  const all = poss[0] + poss[1];
  const h = all ? Math.round((poss[0] / all) * 100) : 50;
  return { possession: [h, 100 - h], shots, onTarget, on, replaced, subOff, red, off };
}

const BALL_ACTIONS = new Set(['SHORT_PASS', 'LONG_PASS', 'THROUGH_BALL', 'CROSS', 'DRIBBLE', 'KNOCK_AND_RUN', 'CARRY', 'SHOOT', 'HOLD_UP', 'CLEAR', 'BACK_PASS']);

type Levels = { effort: OrderLevel; mentality: OrderLevel; confidence: OrderLevel };
/** The orders in force at a minute (normal when none were given). */
function orderAt(orders: PersonaOrder[], minute: number): Levels {
  let o: Levels = { effort: 1, mentality: 1, confidence: 1 };
  for (const x of orders.slice().sort((p, q) => p.from - q.from)) if (x.from <= minute + 1) o = x;
  return o;
}

function drawLive(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  state: PitchState,
  scene: Scene,
  actorId: string | null,
  targetId: string | null,
  players: Map<string, LivePlayer>,
  looks: Map<string, Appearance>,
  heads: HeadCache,
  match: Match,
  clubs: Record<string, Club>,
) {
  const X = (x: number) => (x / 100) * w;
  const Y = (y: number) => (y / 100) * h;
  const u = w / 105; // pixels per metre
  const kits = matchKits(clubs[match.homeId], clubs[match.awayId]);
  const kitOf = (side: Side, gk: boolean): Kit => {
    if (!gk) return kits[side];
    const c = side === 'home' ? GK_KITS[0] : GK_KITS[1];
    return { shirt: c, secondary: '#111111', shorts: '#111111', socks: c, pattern: 'plain' };
  };
  const wide = w >= 480;
  const involved = new Set([actorId, targetId, state.holder, ...(scene.actions.flatMap((a) => a.opponentIds) ?? [])].filter(Boolean) as string[]);

  // farther players first, so the nearer ones overlap them
  const order = [...state.players.entries()].sort((a, b) => a[1].y - b[1].y);
  const headSize = Math.max(9, Math.min(22, u * 2.7));
  const fontPx = Math.max(8, Math.min(12, u * 1.45));
  const labels: { x: number; y: number; text: string; me: boolean; hot: boolean }[] = [];

  for (const [id, p] of order) {
    const info = players.get(id);
    const r = scene.roster.get(id);
    if (!info || !r) continue;
    const gk = r.slot === 'GK';
    const k = kitOf(r.side, gk);
    const kit = k.shirt;
    const cx = X(p.x);
    const cy = Y(p.y);
    const look = looks.get(id);
    const skin = look ? SKIN_HEX[look.skinTone] : '#c98e60';
    const s = headSize * (info.persona ? 1.15 : 1);
    const neck = cy - s * 0.12;
    const feet = neck + s * 1.12;
    // shadow
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(cx, feet, s * 0.5, s * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    // ring: gold for the persona, white for the player on the ball
    if (info.persona || id === state.holder) {
      ctx.strokeStyle = info.persona ? COLORS.sun : '#ffffff';
      ctx.lineWidth = info.persona ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.ellipse(cx, feet, s * 0.68, s * 0.24, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    // a little footballer: legs and socks, shorts, shirt with sleeves, hands
    const shorts = k.shorts;
    const leg = s * 0.15;
    for (const dx of [-0.2, 0.06]) {
      ctx.fillStyle = skin;
      ctx.fillRect(cx + dx * s, neck + s * 0.74, leg, s * 0.16);
      ctx.fillStyle = k.socks;
      ctx.fillRect(cx + dx * s, neck + s * 0.88, leg, s * 0.2);
      ctx.fillStyle = '#20232a';
      ctx.fillRect(cx + dx * s - s * 0.02, neck + s * 1.06, leg + s * 0.04, s * 0.07);
    }
    ctx.fillStyle = shorts;
    ctx.fillRect(cx - s * 0.32, neck + s * 0.56, s * 0.64, s * 0.22);
    paintShirt(ctx, k, cx - s * 0.36, neck, s * 0.72, s * 0.58);
    ctx.fillStyle = k.pattern === 'sleeves' ? k.secondary : k.shirt;
    ctx.fillRect(cx - s * 0.52, neck + s * 0.02, s * 0.18, s * 0.24);
    ctx.fillRect(cx + s * 0.34, neck + s * 0.02, s * 0.18, s * 0.24);
    ctx.fillStyle = skin;
    ctx.fillRect(cx - s * 0.5, neck + s * 0.26, s * 0.13, s * 0.22);
    ctx.fillRect(cx + s * 0.37, neck + s * 0.26, s * 0.13, s * 0.22);
    ctx.strokeStyle = kitStroke(kit) === '#ffffff' ? 'rgba(255,255,255,0.5)' : 'rgba(18,50,79,0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(cx - s * 0.36, neck, s * 0.72, s * 0.58);
    // face
    if (look) ctx.drawImage(headSprite(heads, info, look, kit), cx - s / 2, neck - s * 0.9, s, s);
    const hot = involved.has(id);
    // on narrow screens: the players around the ball
    const near = Math.hypot(p.x - state.ball.x, (p.y - state.ball.y) * 0.68) < 16;
    if (info.persona || wide || hot || near) labels.push({ x: cx, y: feet + s * 0.25 + fontPx * 0.8, text: info.name, me: info.persona, hot });
  }

  // ball (with a shadow when it is in the air)
  const bx = X(state.ball.x);
  const by = Y(state.ball.y);
  const lift = state.lift * u * 3.2;
  const br = Math.max(3, u * 0.75);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(bx, by + br * 0.6, br, br * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(bx, by - lift, br, 0, Math.PI * 2);
  ctx.fillStyle = '#fff';
  ctx.fill();
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // names last, on top of everything
  ctx.textAlign = 'center';
  for (const l of labels) {
    const size = l.me ? fontPx + 2 : l.hot ? fontPx : fontPx - 1;
    ctx.font = `${l.me || l.hot ? 700 : 500} ${size}px ${PIXEL_FONT}`;
    ctx.lineWidth = 3;
    ctx.strokeStyle = COLORS.ink;
    const half = ctx.measureText(l.text).width / 2 + 2;
    const lx = Math.min(w - half, Math.max(half, l.x));
    const ly = Math.min(h - 3, l.y);
    ctx.strokeText(l.text, lx, ly);
    ctx.fillStyle = l.me ? COLORS.sun : l.hot ? '#ffffff' : 'rgba(255,255,255,0.85)';
    ctx.fillText(l.text, lx, ly);
  }
}

function drawGoalBanner(ctx: CanvasRenderingContext2D, w: number, h: number, mine: boolean, text: string) {
  ctx.fillStyle = 'rgba(18,50,79,0.45)';
  ctx.fillRect(0, h / 2 - 32, w, 64);
  ctx.font = `700 42px ${PIXEL_FONT}`;
  ctx.textAlign = 'center';
  ctx.lineWidth = 6;
  ctx.strokeStyle = COLORS.ink;
  ctx.strokeText(text, w / 2, h / 2 + 14);
  ctx.fillStyle = mine ? COLORS.sun : '#fff';
  ctx.fillText(text, w / 2, h / 2 + 14);
}

export type { Point };

function shadeHex(hex: string, amt: number): string {
  const n = parseInt(hex.replace('#', ''), 16);
  const c = (v: number) => Math.max(0, Math.min(255, v + amt));
  return '#' + [c((n >> 16) & 255), c((n >> 8) & 255), c(n & 255)].map((v) => v.toString(16).padStart(2, '0')).join('');
}
