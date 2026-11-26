/**
 * The winter break (docs/SEASON.md): where the club stands after the first
 * half, the persona's first half, a coach's role review, and the winter
 * transfer window — accept an offer (unless the club refuses) or stay.
 */
import { constants as C, midSeasonReport, tierName, type GameState } from '@futbolchi/engine';
import { lang } from '../i18n';
import { seasonTexts } from '../i18n/season';
import { Banner } from '../components/Banner';
import { Crest } from '../components/Crest';
import { OfferCard } from '../components/OfferCard';

export function WinterWindow({ state, onAnswer }: { state: GameState; onAnswer: (clubId: string | null) => void }) {
  const t = seasonTexts();
  const window = state.window;
  if (!window) return null;
  const club = state.clubs[state.persona.clubId];
  const r = midSeasonReport(state);
  const role = state.persona.squadRole;
  const ps = r?.persona;
  return (
    <Banner
      tone="winter"
      label={t.winterTitle}
      eyebrow={`${t.winterEyebrow} · ${t.months[11]}`}
      title={t.winterTitle}
      sub={<span className="banner-club">{t.winterText(C.WINTER_BREAK_AFTER)}</span>}
      emblem={<Crest club={club} size={56} />}
      footer={
        <button className="primary big" onClick={() => onAnswer(null)} autoFocus>
          {window.offers.some((o) => !o.blocked) ? t.stay(club.name) : t.continueSeason}
        </button>
      }
    >
      <div className="winter-grid">
        <section className="half-box">
          {r && (
            <div className="standing">
              <strong className="standing-place">{r.place}</strong>
              <div>
                <b>
                  {club.name} · {tierName(club.tier, lang)}
                </b>
                <span>{t.place(r.place, r.clubs)}</span>
                <span>{t.record(r.row.points, r.row.won, r.row.drawn, r.row.lost)}</span>
                <span>{t.goalsFor(r.row.gf, r.row.ga)}</span>
              </div>
            </div>
          )}
          {r && club.tier > C.TOP_TIER && (
            <p className={`standing-note ${r.gapToPromotion <= 0 ? 'up' : ''}`}>{r.gapToPromotion <= 0 ? t.inZone(-r.gapToPromotion) : t.gapUp(r.gapToPromotion)}</p>
          )}
          {r && r.aboveRelegation !== null && (r.aboveRelegation <= 3 || club.tier === C.TOP_TIER) && (
            <p className={`standing-note ${r.aboveRelegation <= 0 ? 'down' : ''}`}>{r.aboveRelegation > 0 ? t.safe(r.aboveRelegation) : t.danger(-r.aboveRelegation)}</p>
          )}
          {ps && (
            <>
              <p className="aim-label">{t.firstHalf}</p>
              <div className="mini-tiles">
                <div>
                  <strong>{ps.apps}</strong>
                  <span>{t.stats.apps}</span>
                </div>
                <div>
                  <strong>{state.persona.position === 'GK' ? ps.saves : ps.goals}</strong>
                  <span>{state.persona.position === 'GK' ? t.stats.saves : t.stats.goals}</span>
                </div>
                <div>
                  <strong>{ps.assists}</strong>
                  <span>{t.stats.assists}</span>
                </div>
                <div>
                  <strong>{ps.avgRating?.toFixed(1) ?? '—'}</strong>
                  <span>{t.stats.avg}</span>
                </div>
              </div>
            </>
          )}
          {window.roleBefore && role && <p className="role-up">⬆️ {t.roleUp(t.roles[window.roleBefore], t.roles[role])}</p>}
        </section>
        <section className="offers-box">
          <p className="aim-label">{t.offersTitle}</p>
          {window.offers.length ? (
            <div className="offer-list">
              {window.offers.map((o) => (
                <OfferCard key={o.clubId} offer={o} clubs={state.clubs} mineId={club.id} onAccept={(id) => onAnswer(id)} />
              ))}
            </div>
          ) : (
            <div className="no-offers">
              <p>{t.noOffers}</p>
              <p className="muted small">{t.noOffersHint}</p>
            </div>
          )}
        </section>
      </div>
    </Banner>
  );
}
