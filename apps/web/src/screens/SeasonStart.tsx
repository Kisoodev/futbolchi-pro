/**
 * The season-start banner (docs/SEASON.md): the league, how many clubs and
 * rounds, how points are won, who goes up and down, the calendar with the
 * winter break, and what the club aims for.
 */
import { seasonPreview, tierName, type GameState, type Tier } from '@futbolchi/engine';
import { lang } from '../i18n';
import { seasonTexts } from '../i18n/season';
import { Banner, Fact } from '../components/Banner';
import { Crest } from '../components/Crest';

export function SeasonStart({ state, onStart }: { state: GameState; onStart: () => void }) {
  const t = seasonTexts();
  const p = seasonPreview(state);
  const club = state.clubs[state.persona.clubId];
  const league = tierName(p.tier, lang);
  const fav = state.clubs[p.favouriteId];
  return (
    <Banner
      tone="sky"
      label={t.startTitle(p.seasonIndex)}
      eyebrow={t.startEyebrow}
      title={t.startTitle(p.seasonIndex)}
      sub={
        <span className="banner-club">
          {club.name} · <b>{league}</b>
        </span>
      }
      emblem={<Crest club={club} size={64} />}
      footer={
        <button className="primary big" onClick={onStart} autoFocus>
          {t.startButton}
        </button>
      }
    >
      <div className="start-grid">
        <ul className="facts">
          <Fact icon="🏟️">{t.facts.clubs(p.clubs)}</Fact>
          <Fact icon="📅">{t.facts.rounds(p.rounds, p.homeGames)}</Fact>
          <Fact icon="⭐">{t.facts.points(p.pointsWin, p.pointsDraw)}</Fact>
          {p.promotionSpots ? (
            <Fact icon="⬆️" tone="up">
              {t.facts.up(p.promotionSpots, tierName((p.tier - 1) as Tier, lang))}
            </Fact>
          ) : (
            <Fact icon="🏆" tone="up">
              {t.facts.top}
            </Fact>
          )}
          {p.relegationSpots ? (
            <Fact icon="⬇️" tone="down">
              {t.facts.down(p.relegationSpots, tierName((p.tier + 1) as Tier, lang))}
            </Fact>
          ) : (
            <Fact icon="🛡️">{t.facts.noDown}</Fact>
          )}
          <Fact icon="❄️">{t.facts.winter(p.winterAfter)}</Fact>
          <Fact icon="🗓️">{t.facts.calendar(t.months[p.firstMonth], t.months[p.lastMonth])}</Fact>
        </ul>
        <section className="aim-box">
          <p className="aim-label">{t.goalLabel}</p>
          <p className={`aim-goal ${p.goal}`}>{t.goals[p.goal]}</p>
          <ul className="aim-lines">
            <li>{t.predicted(p.predicted)}</li>
            {fav && fav.id !== club.id && <li>{t.favourite(fav.name)}</li>}
            <li>{t.teamStrength(p.teamOvr.toFixed(1))}</li>
            {p.last && <li>{t.last(p.last.position, tierName(p.last.tier, lang), p.last.outcome)}</li>}
          </ul>
          <p className="aim-label">{t.yourRole}</p>
          <p className={`role-pill ${p.squadRole}`}>
            <b>{t.roles[p.squadRole]}</b> <span>{t.roleHints[p.squadRole]}</span>
          </p>
        </section>
      </div>
    </Banner>
  );
}
