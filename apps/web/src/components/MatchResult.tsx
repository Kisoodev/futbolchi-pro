/**
 * After the match: the result, the player's game, what grew, the account
 * level and missions, and where the club stands now — one page, then on to
 * the next week.
 */
import { useEffect, useMemo } from 'react';
import {
  missionAt,
  normalizeAccount,
  personaView,
  PROGRESSION_CONFIG,
  sortTable,
  tierName,
  xpToNext,
  type GameState,
  type StatKey,
} from '@futbolchi/engine';
import { lang, tx } from '../i18n';
import { progressTexts } from '../i18n/progress';
import { uiTexts } from '../i18n/ui';
import { Avatar } from '../art/Avatar';
import { Crest } from './Crest';
import { CARD_COLORS } from './RatingCard';
import { shortClubName } from './names';
import { IconArrow, IconShare, IconStar } from './icons';
import { cardTier } from '@futbolchi/engine';
import type { GrowthData } from './GrowthReveal';

export function MatchResult({ data, state, onClose }: { data: GrowthData; state: GameState; onClose: () => void }) {
  const u = uiTexts();
  const pt = progressTexts();
  const match = data.matchId ? state.matches[data.matchId] : undefined;
  const persona = personaView(state.persona);
  const club = state.clubs[persona.clubId];
  const season = state.seasons.find((s) => s.id === match?.seasonId) ?? state.seasons[state.seasons.length - 1];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Enter' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const rows = useMemo(
    () =>
      (Object.keys(data.after) as StatKey[])
        .map((k) => ({ k, from: data.before[k], to: data.after[k] }))
        .filter((r) => r.to - r.from > 0.005)
        .sort((x, y) => Math.floor(y.to) - Math.floor(y.from) - (Math.floor(x.to) - Math.floor(x.from)) || y.to - y.from - (x.to - x.from)),
    [data],
  );

  if (!match) return null;
  const side = match.personaSide ?? (match.homeId === club.id ? 'home' : 'away');
  const [mine, theirs] = side === 'home' ? match.score : [match.score[1], match.score[0]];
  const res: 'W' | 'D' | 'L' = mine > theirs ? 'W' : mine < theirs ? 'L' : 'D';
  const ps = match.personaStats;
  const rating = data.rating ?? null;
  const star = rating !== null && rating >= PROGRESSION_CONFIG.MOTM_RATING;
  const home = state.clubs[match.homeId];
  const away = state.clubs[match.awayId];

  const acc = normalizeAccount(data.account);
  const need = xpToNext(acc.level);
  const leveled = data.reward.levelAfter > data.reward.levelBefore;

  const table = sortTable(season.table, state.clubs);
  const idx = table.findIndex((r) => r.clubId === club.id);
  const start = Math.max(0, Math.min(idx - 1, table.length - 3));
  const around = table.slice(start, start + 3);
  const moved = data.placeBefore && data.placeAfter ? data.placeBefore - data.placeAfter : 0;

  const share = async () => {
    const text = u.shareMatch(persona.name, shortClubName(home.name), match.score[0], match.score[1], shortClubName(away.name), rating !== null ? rating.toFixed(1) : null);
    try {
      if (navigator.share) await navigator.share({ text, url: location.origin });
      else await navigator.clipboard?.writeText(`${text} ${location.origin}`);
    } catch {
      /* the player closed the share sheet */
    }
  };

  const tierColor = CARD_COLORS[cardTier(data.levelAfter)];
  const almost = rows.find((r) => Math.floor(r.to) === Math.floor(r.from));

  return (
    <div className="result-page" role="dialog" aria-modal="true" aria-label={u.outcome[res]}>
      <div className={`rp-band res-${res}`}>
        {res === 'W' && <span className="rp-confetti" aria-hidden />}
        <p className="eyebrow-s">
          {u.roundOf(match.week)} · {tierName(season.tier, lang)}
        </p>
        <h1 className="rp-title">{u.outcome[res]}</h1>
        <div className="rp-score">
          <span className="rp-team">{shortClubName(home.name)}</span>
          <Crest club={home} size={28} />
          <b>
            {match.score[0]} : {match.score[1]}
          </b>
          <Crest club={away} size={28} />
          <span className="rp-team">{shortClubName(away.name)}</span>
        </div>
      </div>

      <div className="rp-body">
        <section className="c-card rp-me">
          <span className="rp-face">
            <Avatar appearance={persona.appearance} kit={club.color} scale={1.5} className="pc-avatar" />
          </span>
          <div className="rp-me-main">
            {star && (
              <span className="chip star">
                <IconStar size={13} /> {u.matchStar}
              </span>
            )}
            {rating !== null ? (
              <p className="rp-rating">
                <b className={rating >= 7 ? 'good' : rating < 6 ? 'low' : ''}>{rating.toFixed(1)}</b>
                <span>{u.matchRating}</span>
              </p>
            ) : (
              <p className="rp-rating">
                <b className="low">–</b>
                <span>{u.benchedTitle}</span>
              </p>
            )}
            {ps && ps.minutes > 0 && <p className="rp-line">{u.statLine(ps.goals, ps.assists, ps.keyChances)}</p>}
          </div>
        </section>

        <section className="c-card rp-grow">
          <div className="rp-head">
            <span className="eyebrow-s">{u.statsGrew}</span>
            <span className="chip" style={{ background: tierColor, color: '#fff' }}>
              {u.ratingMove(data.levelBefore, data.levelAfter)}
            </span>
          </div>
          {rows.length ? (
            <ul className="rp-rows">
              {rows.slice(0, 4).map((r) => {
                const a = Math.floor(r.from);
                const b = Math.floor(r.to);
                const pct = Math.round((r.to - b) * 100);
                return (
                  <li key={r.k} className={b > a ? 'up' : ''}>
                    <span>{tx.stats[r.k]}</span>
                    <span className="bar">
                      <i style={{ width: `${Math.min(100, r.to)}%` }} />
                    </span>
                    <span className="rp-val">{b > a ? `${a} → ${b}` : b}</span>
                    <span className={`chip ${b > a ? 'good' : 'blue'}`}>{b > a ? `+${b - a}` : `${pct}%`}</span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="muted small">{data.benched ? pt.benched : pt.noGrowth}</p>
          )}
          {almost && <p className="muted small rp-note">{u.almostPoint(tx.stats[almost.k], Math.round((almost.to - Math.floor(almost.to)) * 100))}</p>}
        </section>

        <section className="c-card rp-level">
          <div className="rp-head">
            <span className="rp-lvl">{acc.level}</span>
            <span className="rp-lvl-main">
              <b>{leveled ? pt.levelUp(acc.level) : u.newLevel(acc.level)}</b>
              <span className="bar xp">
                <i style={{ width: `${(acc.xp / need) * 100}%` }} />
              </span>
            </span>
            <span className="chip purple">+{data.reward.xp} XP</span>
          </div>
          {data.reward.missionsDone.length > 0 && (
            <ul className="rp-missions">
              {data.reward.missionsDone.map((m) => (
                <li key={m.index}>
                  <span className="tick" aria-hidden>
                    ✓
                  </span>
                  <span>{pt.missionNames[missionAt(m.index).kind](m.target)}</span>
                  <b>+{m.xp}</b>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="c-card rp-table">
          <div className="rp-head">
            <span className="eyebrow-s">{u.tableTitle}</span>
            {data.placeAfter ? (
              <span className={`chip ${moved > 0 ? 'good' : moved < 0 ? 'bad' : 'blue'}`}>{moved ? u.moved(moved, data.placeAfter) : u.stayed(data.placeAfter)}</span>
            ) : null}
          </div>
          <table>
            <tbody>
              {around.map((r) => {
                const gd = r.gf - r.ga;
                return (
                  <tr key={r.clubId} className={r.clubId === club.id ? 'me' : ''}>
                    <td>{table.indexOf(r) + 1}</td>
                    <td>{state.clubs[r.clubId]?.name}</td>
                    <td>{gd > 0 ? `+${gd}` : gd < 0 ? `−${-gd}` : 0}</td>
                    <td>
                      <b>{r.points}</b>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      </div>

      <div className="rp-foot">
        <button type="button" className="ghost-btn" onClick={() => void share()}>
          <IconShare /> {pt.share.replace(/^\S+\s/, '')}
        </button>
        <button type="button" className="go-btn" onClick={onClose}>
          {u.nextWeek} <IconArrow />
        </button>
      </div>
    </div>
  );
}
