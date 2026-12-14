/**
 * A decision moment, full screen: the stadium, the persona seen from behind
 * and, in front, the defender (duel) or the goal with the keeper (shot). The
 * player picks; then the scene plays what came of it (beats the man, loses
 * the ball, the pass, the shot and the keeper's dive) and hands back to the
 * replay. Flat illustrated style (no images): SVG shapes animated with CSS.
 */
import { useEffect, useMemo, useState } from 'react';
import type { DuelPick, Kit, ShotAim } from '@futbolchi/engine';
import { momentTexts } from '../i18n/moments';
import { uiTexts } from '../i18n/ui';

export interface SceneFigure {
  name: string;
  kit: Kit;
  skin: string;
  hair: string;
  number: number;
}

export type SceneResult =
  | { kind: 'duel'; pick: DuelPick; outcome: 'beat' | 'lost' | 'fouled' | 'passed' | 'cut' }
  | { kind: 'shot'; pick: ShotAim; outcome: 'goal' | 'saved' | 'wide' | 'blocked'; dive?: ShotAim };

interface Props {
  kind: 'duel' | 'shot';
  minute: number;
  me: SceneFigure;
  opp: SceneFigure;
  odds?: Partial<Record<DuelPick, number>>;
  /** Set once the match has been played again with the pick. */
  result: SceneResult | null;
  onPick: (pick: DuelPick | ShotAim) => void;
  onDone: () => void;
}

/** How long the result plays before the replay goes on. */
const PLAY_MS = 2600;

const riskOf = (p: number | undefined) => (p === undefined ? null : p >= 0.72 ? 'safe' : p >= 0.48 ? 'mid' : 'risky');

/** Little pseudo-random numbers for the crowd (stable per render). */
function crowd(seed: number, colors: string[], skins: string[]) {
  const out: { x: number; y: number; c: string; s: string }[] = [];
  let v = seed;
  const r = () => ((v = (v * 16807) % 2147483647) / 2147483647);
  for (let row = 0; row < 7; row++)
    for (let col = 0; col < 16; col++) out.push({ x: 8 + col * 24.5 + (row % 2) * 12, y: 116 + row * 18, c: colors[Math.floor(r() * colors.length)], s: skins[Math.floor(r() * skins.length)] });
  return out;
}

function Stadium({ me, opp }: { me: SceneFigure; opp: SceneFigure }) {
  const people = useMemo(() => crowd(7, [me.kit.shirt, me.kit.shirt, opp.kit.shirt, '#ffffff', me.kit.secondary], ['#c98e60', '#8d5a3b', '#e2b48c']), [me.kit, opp.kit]);
  return (
    <g>
      <rect x="0" y="0" width="390" height="760" fill="#0b1726" />
      {/* floodlights along the stand roof */}
      {Array.from({ length: 15 }, (_, i) => {
        const a = Math.PI * (0.08 + (0.84 * i) / 14);
        return <circle key={i} cx={195 - Math.cos(a) * 230} cy={56 - Math.sin(a) * 40} r="6" fill="#f4f1d8" opacity="0.9" />;
      })}
      <ellipse cx="195" cy="88" rx="260" ry="30" fill="#1a2c45" opacity="0.6" />
      <rect x="0" y="104" width="390" height="140" fill="#13243a" />
      {people.map((p, i) => (
        <g key={i}>
          <circle cx={p.x} cy={p.y + 7} r="7.5" fill={p.c} />
          <circle cx={p.x} cy={p.y - 2} r="5" fill={p.s} />
        </g>
      ))}
      <rect x="0" y="236" width="390" height="524" fill="#3c8c3a" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <rect key={i} x="0" y={266 + i * 92} width="390" height="46" fill="#45973f" />
      ))}
      <path d="M0 300 L390 286" stroke="#e9f5e4" strokeWidth="4" opacity="0.8" />
    </g>
  );
}

/** A player facing us (the defender, the keeper). */
function Facing({ f, keeper = false }: { f: SceneFigure; keeper?: boolean }) {
  const shirt = keeper ? '#f2c230' : f.kit.shirt;
  return (
    <g>
      <ellipse cx="0" cy="268" rx="62" ry="12" fill="#000" opacity="0.22" />
      {/* legs, socks, boots */}
      <rect x="-34" y="178" width="26" height="84" rx="8" fill={f.skin} />
      <rect x="8" y="178" width="26" height="84" rx="8" fill={f.skin} />
      <rect x="-35" y="214" width="28" height="44" rx="6" fill={keeper ? '#111' : f.kit.socks} />
      <rect x="7" y="214" width="28" height="44" rx="6" fill={keeper ? '#111' : f.kit.socks} />
      <ellipse cx="-22" cy="262" rx="20" ry="9" fill="#e9e6df" />
      <ellipse cx="22" cy="262" rx="20" ry="9" fill="#e9e6df" />
      <rect x="-48" y="128" width="96" height="62" rx="12" fill={keeper ? '#111' : f.kit.shorts} />
      {/* arms (a keeper spreads them) */}
      <g transform={keeper ? 'rotate(62 -64 6)' : undefined}>
        <rect x="-78" y="0" width="28" height="104" rx="13" fill={shirt} />
        <circle cx="-64" cy="110" r="14" fill={keeper ? '#f6f6f6' : f.skin} />
      </g>
      <g transform={keeper ? 'rotate(-62 64 6)' : undefined}>
        <rect x="50" y="0" width="28" height="104" rx="13" fill={shirt} />
        <circle cx="64" cy="110" r="14" fill={keeper ? '#f6f6f6' : f.skin} />
      </g>
      <path d="M-56 -6 Q0 -22 56 -6 L52 140 L-52 140 Z" fill={shirt} />
      <text x="0" y="90" textAnchor="middle" fontSize="62" fontWeight="800" fill={keeper ? '#111' : f.kit.secondary === shirt ? '#fff' : f.kit.secondary} fontFamily="DM Sans, sans-serif">
        {f.number}
      </text>
      {/* head */}
      <rect x="-14" y="-36" width="28" height="24" fill={f.skin} />
      <circle cx="0" cy="-66" r="40" fill={f.skin} />
      <path d="M-42 -70 Q-40 -118 0 -116 Q42 -118 42 -70 Q30 -96 0 -94 Q-30 -96 -42 -70 Z" fill={f.hair} />
      <path d="M-24 -76 l14 4 M24 -76 l-14 4" stroke="#1d130c" strokeWidth="5" strokeLinecap="round" />
      <ellipse cx="-15" cy="-62" rx="5" ry="4" fill="#1d130c" />
      <ellipse cx="15" cy="-62" rx="5" ry="4" fill="#1d130c" />
      <path d="M-10 -38 Q0 -42 10 -38" stroke="#5b3a26" strokeWidth="4" fill="none" strokeLinecap="round" />
    </g>
  );
}

/** The persona from behind (the camera is over their shoulder). */
function FromBehind({ f }: { f: SceneFigure }) {
  return (
    <g>
      <rect x="-82" y="10" width="40" height="150" rx="19" fill={f.kit.shirt} />
      <rect x="42" y="10" width="40" height="150" rx="19" fill={f.kit.shirt} />
      <circle cx="-62" cy="168" r="18" fill={f.skin} />
      <circle cx="62" cy="168" r="18" fill={f.skin} />
      <path d="M-78 0 Q0 -26 78 0 L72 230 L-72 230 Z" fill={f.kit.shirt} />
      <text x="0" y="62" textAnchor="middle" fontSize="22" fontWeight="800" letterSpacing="2" fill="#fff" fontFamily="DM Sans, sans-serif">
        {f.name.toUpperCase().slice(0, 10)}
      </text>
      <text x="0" y="170" textAnchor="middle" fontSize="110" fontWeight="800" fill={f.kit.secondary === f.kit.shirt ? '#fff' : f.kit.secondary} fontFamily="DM Sans, sans-serif">
        {f.number}
      </text>
      <rect x="-72" y="224" width="144" height="90" rx="10" fill={f.kit.shorts} />
      <rect x="-20" y="-50" width="40" height="40" fill={f.skin} />
      <circle cx="0" cy="-96" r="62" fill={f.skin} />
      {/* back of the head: mostly hair */}
      <path d="M-64 -86 Q-70 -172 0 -168 Q70 -172 64 -86 Q56 -46 0 -40 Q-56 -46 -64 -86 Z" fill={f.hair} />
      <path d="M-30 -120 q30 -18 60 0 M-36 -96 q36 -16 72 0" stroke="#000" strokeOpacity="0.18" strokeWidth="5" fill="none" />
    </g>
  );
}

function Ball() {
  return (
    <g>
      <circle r="24" fill="#fff" stroke="#1d2733" strokeWidth="3" />
      <path d="M0 -9 L9 -3 L6 8 L-6 8 L-9 -3 Z" fill="#1d2733" />
    </g>
  );
}

/** The goal and its net (shot scene). */
function Goal() {
  return (
    <g>
      <rect x="40" y="130" width="310" height="180" fill="#ffffff" opacity="0.06" />
      {Array.from({ length: 16 }, (_, i) => (
        <line key={`v${i}`} x1={40 + i * 20} y1="130" x2={40 + i * 20} y2="310" stroke="#fff" strokeOpacity="0.22" strokeWidth="1.5" />
      ))}
      {Array.from({ length: 10 }, (_, i) => (
        <line key={`h${i}`} x1="40" y1={130 + i * 20} x2="350" y2={130 + i * 20} stroke="#fff" strokeOpacity="0.22" strokeWidth="1.5" />
      ))}
      <path d="M40 314 L40 126 L350 126 L350 314" fill="none" stroke="#fff" strokeWidth="10" strokeLinejoin="round" />
    </g>
  );
}

/** Good news or bad news (the caption's colour). */
const TONE: Record<SceneResult['outcome'], 'good' | 'bad'> = { beat: 'good', passed: 'good', goal: 'good', fouled: 'good', lost: 'bad', cut: 'bad', saved: 'bad', wide: 'bad', blocked: 'bad' };

export function MomentScene({ kind, minute, me, opp, odds, result, onPick, onDone }: Props) {
  const t = momentTexts();
  const u = uiTexts();
  const [picked, setPicked] = useState<DuelPick | ShotAim | null>(null);

  // the result plays, then the replay goes on
  useEffect(() => {
    if (!result) return;
    const id = setTimeout(onDone, PLAY_MS);
    return () => clearTimeout(id);
  }, [result, onDone]);

  const pick = (p: DuelPick | ShotAim) => {
    if (picked) return;
    setPicked(p);
    onPick(p);
  };

  const resClass = result ? `play res-${result.outcome} pick-${result.pick}${result.kind === 'shot' && result.dive ? ` dive-${result.dive}` : ''}` : picked ? 'waiting' : 'ask';
  const caption = result ? t.caption[result.outcome] : '';

  return (
    <div className={`moment-scene ${kind} ${resClass}`} role="dialog" aria-modal="true" aria-label={kind === 'duel' ? t.duelTitle : t.shotTitle}>
      <svg className="ms-art" viewBox="0 0 390 760" preserveAspectRatio="xMidYMid slice" aria-hidden>
        <Stadium me={me} opp={opp} />
        {kind === 'shot' ? (
          <>
            <Goal />
            <g className="ms-keeper-wrap" transform="translate(195 212) scale(0.5)">
              <g className="ms-keeper">
                <Facing f={opp} keeper />
              </g>
            </g>
            {!result &&
              (['left', 'centre', 'right'] as const).map((a) => (
                <g key={a} className="ms-target" transform={`translate(${a === 'left' ? 92 : a === 'centre' ? 195 : 298} ${a === 'centre' ? 160 : 178})`}>
                  <circle r="22" fill="none" stroke="#ffcf33" strokeWidth="5" />
                  <circle r="6" fill="#ffcf33" />
                </g>
              ))}
          </>
        ) : (
          <g className="ms-opp-wrap" transform="translate(252 262) scale(0.72)">
            <g className="ms-opp">
              <Facing f={opp} />
            </g>
          </g>
        )}
        <g className="ms-ball-wrap" transform="translate(228 500)">
          <g className="ms-ball">
            <Ball />
          </g>
        </g>
        <g className="ms-me-wrap" transform="translate(112 468) scale(0.78)">
          <g className="ms-me">
            <FromBehind f={me} />
          </g>
        </g>
      </svg>

      <span className="ms-minute">{minute}′</span>
      {result && (
        <p className={`ms-caption ${TONE[result.outcome]}`} aria-live="assertive">
          {caption}
        </p>
      )}
      {result?.kind === 'shot' && result.outcome === 'goal' && <span className="ms-confetti" aria-hidden />}

      {!result && (
        <div className="ms-panel">
          <p className="ma-title">⚡ {kind === 'duel' ? t.duelTitle : t.shotTitle}</p>
          <p className="ma-text">{kind === 'duel' ? t.duelText(opp.name) : t.shotText(opp.name)}</p>
          {kind === 'duel' ? (
            <div className="ma-choices">
              {(['dribble', 'pass', 'back'] as const).map((p) => {
                const odd = odds?.[p];
                const risk = riskOf(odd);
                return (
                  <button key={p} type="button" className={`ma-choice ${p} ${picked === p ? 'on' : ''}`} disabled={!!picked} onClick={() => pick(p)}>
                    <b>{t.duel[p].label}</b>
                    <small>{t.duel[p].hint}</small>
                    {risk && odd !== undefined && (
                      <span className={`ma-risk ${risk}`}>
                        {t.risk[risk]} · {Math.round(odd * 100)}%
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="ms-aims">
              {(['left', 'centre', 'right'] as const).map((a) => (
                <button key={a} type="button" className={`ms-aim ${picked === a ? 'on' : ''}`} disabled={!!picked} onClick={() => pick(a)}>
                  {a === 'left' ? '↖ ' : a === 'right' ? '' : '↑ '}
                  {t.aim[a]}
                  {a === 'right' ? ' ↗' : ''}
                </button>
              ))}
            </div>
          )}
          <p className="ms-you">
            {u.you}: {me.name}
          </p>
        </div>
      )}
    </div>
  );
}
