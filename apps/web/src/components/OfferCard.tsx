/**
 * One transfer offer (docs/SEASON.md): the club, its league and strength
 * compared with the persona's club, the squad role it promises, and either
 * the accept button or why the persona's club refuses.
 */
import { clubAvg, tierName, type Club, type TransferOffer } from '@futbolchi/engine';
import { lang } from '../i18n';
import { seasonTexts } from '../i18n/season';
import { Crest } from './Crest';

interface Props {
  offer: TransferOffer;
  clubs: Record<string, Club>;
  /** The persona's club now (its strength is compared). */
  mineId: string;
  onAccept?: (clubId: string) => void;
}

export function OfferCard({ offer, clubs, mineId, onAccept }: Props) {
  const t = seasonTexts();
  const club = clubs[offer.clubId];
  if (!club) return null;
  const level = offer.level ?? 'up';
  const role = offer.role ?? 'key';
  const theirs = clubAvg(club);
  const mine = clubs[mineId] ? clubAvg(clubs[mineId]) : theirs;
  const diff = theirs - mine;
  return (
    <article className={`offer-card lv-${level} ${offer.blocked ? 'blocked' : ''}`}>
      <header className="offer-head">
        <Crest club={club} size={34} />
        <div className="offer-name">
          <strong>{club.name}</strong>
          <span>
            {tierName(club.tier, lang)} · {t.strength(theirs.toFixed(1))}
            <em className={diff > 0.05 ? 'plus' : diff < -0.05 ? 'minus' : ''}> ({diff >= 0 ? '+' : ''}{diff.toFixed(1)})</em>
          </span>
        </div>
        <span className={`offer-level ${level}`}>{t.level[level]}</span>
      </header>
      <p className={`offer-role ${role}`}>
        <b>{t.roles[role]}</b> — {t.roleHints[role]}
      </p>
      {offer.blocked ? (
        <p className="offer-blocked">🔒 {t.blocked[offer.blocked]}</p>
      ) : (
        onAccept && (
          <button type="button" className="offer-accept" onClick={() => onAccept(club.id)}>
            {t.moveTo(club.name)}
          </button>
        )
      )}
    </article>
  );
}
