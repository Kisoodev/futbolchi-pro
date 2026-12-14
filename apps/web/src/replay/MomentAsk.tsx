/**
 * A decision moment in the live match: the replay stands still on the moment
 * (zoomed in on the persona), and this card asks what to do. Duel: take the
 * defender on, pass forward, or play it back, each with how likely it is to
 * work (it depends on the persona's attributes against the defender). Shot:
 * left, middle or right of a small goal with the keeper in it.
 */
import type { DuelPick, ShotAim } from '@futbolchi/engine';
import { momentTexts } from '../i18n/moments';

interface Props {
  kind: 'duel' | 'shot';
  /** The defender in front (duel) or the keeper (shot). */
  opponent: string;
  /** Success chance of each duel choice (engine estimate, 0–1). */
  odds?: Partial<Record<DuelPick, number>>;
  onPick: (pick: DuelPick | ShotAim) => void;
}

const riskOf = (p: number | undefined) => (p === undefined ? null : p >= 0.72 ? 'safe' : p >= 0.48 ? 'mid' : 'risky');

export function MomentAsk({ kind, opponent, odds, onPick }: Props) {
  const t = momentTexts();
  if (kind === 'shot') {
    return (
      <section className="moment-ask shot" role="group" aria-label={t.shotTitle}>
        <p className="ma-title">⚡ {t.shotTitle}</p>
        <p className="ma-text">{t.shotText(opponent)}</p>
        <div className="ma-goal">
          <span className="ma-keeper" aria-hidden />
          {(['left', 'centre', 'right'] as const).map((aim) => (
            <button key={aim} type="button" className={`ma-aim ${aim}`} onClick={() => onPick(aim)}>
              <span className="ma-target" aria-hidden />
              <b>{t.aim[aim]}</b>
            </button>
          ))}
        </div>
      </section>
    );
  }
  return (
    <section className="moment-ask duel" role="group" aria-label={t.duelTitle}>
      <p className="ma-title">⚡ {t.duelTitle}</p>
      <p className="ma-text">{t.duelText(opponent)}</p>
      <div className="ma-choices">
        {(['dribble', 'pass', 'back'] as const).map((pick) => {
          const p = odds?.[pick];
          const risk = riskOf(p);
          return (
            <button key={pick} type="button" className={`ma-choice ${pick}`} onClick={() => onPick(pick)}>
              <b>{t.duel[pick].label}</b>
              <small>{t.duel[pick].hint}</small>
              {risk && p !== undefined && (
                <span className={`ma-risk ${risk}`}>
                  {t.risk[risk]} · {Math.round(p * 100)}%
                </span>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
