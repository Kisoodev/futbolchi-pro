import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Appearance, Club, Match, MatchEvent, PersonaChoice, PersonaOrder, PitchPoint, Position } from '@futbolchi/engine';
import { tx } from '../i18n';
import { eventText } from '../i18n/events';
import { buildTimeline, frameAt, personaWindow, type Frame } from './timeline';
import { kitColors, kitStroke } from './kits';
import { LiveReplay } from './LiveReplay';
import { replayTexts } from '../i18n/replay';
import { Crest } from '../components/Crest';

/** Home formation (home attacks towards x = 100). Away is mirrored. */
const FORMATION: { pos: Position; x: number; y: number }[] = [
  { pos: 'GK', x: 5, y: 50 },
  { pos: 'CB', x: 20, y: 38 },
  { pos: 'CB', x: 20, y: 62 },
  { pos: 'FB', x: 24, y: 14 },
  { pos: 'FB', x: 24, y: 86 },
  { pos: 'CM', x: 40, y: 34 },
  { pos: 'CM', x: 40, y: 66 },
  { pos: 'CM', x: 46, y: 50 },
  { pos: 'W', x: 62, y: 16 },
  { pos: 'W', x: 62, y: 84 },
  { pos: 'ST', x: 68, y: 50 },
];

export interface ReplayProps {
  match: Match;
  clubs: Record<string, Club>;
  personaName: string;
  personaPosition: Position;
  /** The persona's look, for their face in the live replay. */
  personaLook?: Appearance;
  /** Live orders to the persona (v2 matches). */
  orders?: PersonaOrder[];
  onOrders?: (orders: PersonaOrder[]) => void;
  /** Decision moments: the player's call (absent: the match plays through them). */
  onChoice?: (choice: PersonaChoice) => void;
  onFinished?: () => void;
  /** Shown above / below the event feed in the side column. */
  sideTop?: ReactNode;
  sideBottom?: ReactNode;
  /** While true the replay stands still (the recorder holds it until recording runs, and on pause). */
  hold?: boolean;
}

export const SPEEDS = [1, 2];
/** Same breakpoint as the fit-to-screen layout in styles.css. */
export const FIT_QUERY = '(min-width: 900px) and (min-height: 520px)';

/** Canvas can't read CSS variables cheaply; keep in sync with styles.css. */
export const COLORS = { grassA: '#62b533', grassB: '#6cc23a', sun: '#ffcf33', ink: '#12324f' };
export const PIXEL_FONT = "'Pixelify Sans', system-ui, sans-serif";

/** v2 matches get the live replay (22 named players in their team shape); older matches the classic one. */
export function PitchReplay(props: ReplayProps) {
  return props.match.engine === 2 && props.match.lineups ? <LiveReplay {...props} /> : <ClassicReplay {...props} />;
}

function ClassicReplay({ match, clubs, personaName, personaPosition, onFinished, sideTop, sideBottom, hold = false }: ReplayProps) {
  const events = match.events;
  const { areaRef, boardRef, frameW } = useFitPitch();
  const { segments, total } = useMemo(() => buildTimeline(events), [events]);
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(!hold);
  useEffect(() => {
    setPlaying(!hold);
  }, [hold]);
  const [speed, setSpeed] = useState(1);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const finishedRef = useRef(false);

  // Animation clock
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = now - last;
      last = now;
      setT((prev) => Math.min(total, prev + dt * speed));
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

  const frame = frameAt(events, segments, t);
  const current: MatchEvent | undefined = events[frame.eventIndex];

  // Draw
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
    drawFrame(ctx, w, h, frame, current, match, clubs, personaName, personaPosition);
  });

  const visible = events.slice(0, frame.eventIndex + (frame.arrived ? 1 : 0));
  const home = clubs[match.homeId];
  const away = clubs[match.awayId];
  const done = t >= total;
  const shownScore = done ? match.score : frame.score;
  const minute = done ? 90 : current?.minute ?? 0;

  return (
    <div className="replay">
      <div className="replay-main">
        <div ref={areaRef} className="pitch-area">
          <div className="pitch-frame" style={frameW ? { width: frameW } : undefined}>
            <div ref={boardRef} className="scoreboard">
              <span className="team" style={{ borderColor: home.color }}><Crest club={home} size={18} /> {home.name}</span>
              <span className="score">
                {shownScore[0]} : {shownScore[1]}
              </span>
              <span className="team" style={{ borderColor: away.color }}><Crest club={away} size={18} /> {away.name}</span>
              <span className="minute">{done ? tx.fullTime : `${minute}'`}</span>
            </div>
            <div ref={wrapRef} className="pitch-wrap">
              <canvas ref={canvasRef} className="pitch" aria-label={tx.pitchLabel} />
              {current && frame.arrived && !done && (
                <div className={`caption ${current.actor === 'persona' ? 'me' : ''}`}>
                  {tx.eventIcons[current.type]} {eventText(current, match, clubs, personaName)}
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="controls">
          <button onClick={() => (done ? (setT(0), (finishedRef.current = false), setPlaying(true)) : setPlaying(!playing))}>
            {playing ? tx.pause : tx.play}
          </button>
          <button onClick={() => setSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length])}>
            {tx.speed}: {speed}×
          </button>
          <button onClick={() => setT(total)} disabled={done}>
            {tx.skip}
          </button>
        </div>
      </div>
      <aside className="replay-side">
        {sideTop}
      <ol className="event-feed">
        {visible.length === 0 && done && <li className="muted">{tx.noEvents}</li>}
        {visible
          .map((e, i) => ({ e, i }))
          .reverse()
          .map(({ e, i }) => (
            <li
              key={e.id}
              className={e.actor === 'persona' ? 'me' : ''}
              onClick={() => {
                setT(segments[i].start);
                finishedRef.current = false;
              }}
            >
              <span className="min">{e.minute}'</span>
              <span>{tx.eventIcons[e.type]}</span>
              <span>{eventText(e, match, clubs, personaName)}</span>
            </li>
          ))}
      </ol>
        {sideBottom}
      </aside>
    </div>
  );
}

/**
 * On PC the replay must fit the window: the pitch (with its scoreboard) gets
 * the largest 105:68 size that fits the free area. On narrow screens the page
 * scrolls normally and the pitch simply takes the full width.
 */
export function useFitPitch() {
  const areaRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const [frameW, setFrameW] = useState<number | null>(null);
  useEffect(() => {
    const area = areaRef.current;
    const board = boardRef.current;
    if (!area || !board) return;
    const mq = window.matchMedia(FIT_QUERY);
    const measure = () => {
      if (!mq.matches) return setFrameW(null);
      const free = area.clientHeight - board.offsetHeight;
      const w = Math.floor(Math.min(area.clientWidth, (free * 105) / 68));
      setFrameW(w > 120 ? w : null);
    };
    const ro = new ResizeObserver(measure);
    ro.observe(area);
    mq.addEventListener('change', measure);
    measure();
    return () => {
      ro.disconnect();
      mq.removeEventListener('change', measure);
    };
  }, []);
  return { areaRef, boardRef, frameW };
}

function drawFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  frame: Frame,
  current: MatchEvent | undefined,
  match: Match,
  clubs: Record<string, Club>,
  personaName: string,
  personaPosition: Position,
) {
  const X = (x: number) => (x / 100) * w;
  const Y = (y: number) => (y / 100) * h;

  drawPitchBase(ctx, w, h);

  // Players drift with the ball.
  const ball = frame.ball;
  const shiftX = (ball.x - 50) * 0.35;
  const shiftY = (ball.y - 50) * 0.15;
  const personaSide = match.personaSide;
  const personaSlot = FORMATION.findIndex((f) => f.pos === personaPosition);
  const onWindow = personaWindow(match);
  const minute = current?.minute ?? 0;
  const personaOnPitch = !!onWindow && minute >= onWindow.from && minute <= onWindow.to;
  const personaActing = current?.actor === 'persona';
  const kits = kitColors(clubs[match.homeId].color, clubs[match.awayId].color);

  const drawTeam = (side: 'home' | 'away') => {
    const kit = kits[side];
    FORMATION.forEach((f, i) => {
      const bx = side === 'home' ? f.x : 100 - f.x;
      const by = side === 'home' ? f.y : 100 - f.y;
      let p: PitchPoint = {
        x: Math.min(97, Math.max(3, bx + (f.pos === 'GK' ? shiftX * 0.15 : shiftX))),
        y: Math.min(96, Math.max(4, by + shiftY)),
      };
      const isPersona = personaOnPitch && side === personaSide && i === personaSlot;
      if (isPersona && personaActing && current && current.type !== 'substitution') {
        p = { x: ball.x - (side === 'home' ? 2 : -2), y: ball.y + 2 };
      }
      ctx.beginPath();
      ctx.arc(X(p.x), Y(p.y), isPersona ? 8 : 6, 0, Math.PI * 2);
      ctx.fillStyle = kit;
      ctx.fill();
      ctx.lineWidth = isPersona ? 3 : 1.5;
      ctx.strokeStyle = isPersona ? COLORS.sun : kitStroke(kit);
      ctx.stroke();
      if (isPersona) {
        ctx.font = `700 13px ${PIXEL_FONT}`;
        ctx.textAlign = 'center';
        ctx.lineWidth = 3;
        ctx.strokeStyle = COLORS.ink;
        ctx.strokeText(personaName, X(p.x), Y(p.y) - 13);
        ctx.fillStyle = COLORS.sun;
        ctx.fillText(personaName, X(p.x), Y(p.y) - 13);
      }
    });
  };
  drawTeam('home');
  drawTeam('away');

  // Ball
  ctx.beginPath();
  ctx.arc(X(ball.x), Y(ball.y), 5, 0, Math.PI * 2);
  ctx.fillStyle = '#fff';
  ctx.fill();
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  if (current?.type === 'goal' && frame.arrived) {
    ctx.fillStyle = 'rgba(18,50,79,0.45)';
    ctx.fillRect(0, h / 2 - 32, w, 64);
    ctx.font = `700 42px ${PIXEL_FONT}`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 6;
    ctx.strokeStyle = COLORS.ink;
    ctx.strokeText(replayTexts().outcome.GOAL ?? '', w / 2, h / 2 + 14);
    ctx.fillStyle = current.actor === 'persona' ? COLORS.sun : '#fff';
    ctx.fillText(replayTexts().outcome.GOAL ?? '', w / 2, h / 2 + 14);
  }
}

/** Grass and lines (shared by both replays). */
export function drawPitchBase(ctx: CanvasRenderingContext2D, w: number, h: number) {
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 ? COLORS.grassA : COLORS.grassB;
    ctx.fillRect((i * w) / 10, 0, w / 10 + 1, h);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 2;
  const m = 4;
  ctx.strokeRect(m, m, w - 2 * m, h - 2 * m);
  ctx.beginPath();
  ctx.moveTo(w / 2, m);
  ctx.lineTo(w / 2, h - m);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, h * 0.13, 0, Math.PI * 2);
  ctx.stroke();
  for (const side of [0, 1]) {
    const bx = side ? w - m - w * 0.16 : m;
    ctx.strokeRect(bx, h * 0.2, w * 0.16, h * 0.6);
    const sx = side ? w - m - w * 0.055 : m;
    ctx.strokeRect(sx, h * 0.37, w * 0.055, h * 0.26);
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillRect(side ? w - m : 0, h * 0.44, m, h * 0.12);
  }
}
