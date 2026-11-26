/**
 * The end of a season (docs/SEASON.md), as four banners:
 *   1. the team — where the club finished, champion / promoted / relegated, the final table;
 *   2. you — the persona's season in numbers, their places in the league's lists, the story;
 *   3. the league — top scorers, assists, best ratings, and what happened in every league;
 *   4. transfers — the summer window: accept an offer or stay, then the next season.
 */
import { useMemo, useState } from 'react';
import {
  currentSeason,
  personaLevel,
  personaLine,
  seasonFacts,
  seasonStory,
  tierName,
  type GameState,
  type Tier,
} from '@futbolchi/engine';
import { progressTexts } from '../i18n/progress';
import { seasonTexts } from '../i18n/season';
import { RatingCard } from '../components/RatingCard';
import { lang, tx } from '../i18n';
import { LeadersList, LeagueTable, TableLegend } from '../components/LeagueBoard';
import { Crest } from '../components/Crest';
import { OfferCard } from '../components/OfferCard';
import { Avatar } from '../art/Avatar';
import { CoachGuide } from '../coach/CoachGuide';
import { renderShareCard, shareOrDownload } from '../share/ShareCard';

interface Props {
  state: GameState;
  onNextSeason: (acceptClubId: string | null) => void;
}

type Step = 'team' | 'you' | 'league' | 'transfer';
const STEPS: Step[] = ['team', 'you', 'league', 'transfer'];

export function SummaryScreen({ state, onNextSeason }: Props) {
  const t = seasonTexts();
  const season = currentSeason(state);
  const facts = useMemo(() => seasonFacts(state, season.id), [state, season.id]);
  const line = useMemo(() => personaLine(state, season.matchIds), [state, season.matchIds]);
  // Rebuilt from facts so it always follows the current language.
  const story = seasonStory(facts, lang);
  const club = state.clubs[state.persona.clubId];
  const [step, setStep] = useState<Step>('team');
  const [preview, setPreview] = useState<string | null>(null);
  const awards = season.awards;
  const pos = season.finalPosition ?? 0;
  const outcome = season.outcome ?? 'stayed';
  const nextTier = club.tier;
  const league = tierName(season.tier, lang);
  const row = season.table.find((r) => r.clubId === club.id);
  const tone = pos === 1 ? 'gold' : outcome === 'promoted' ? 'green' : outcome === 'relegated' ? 'red' : 'sky';
  const level = personaLevel(state.persona);
  const isGk = state.persona.position === 'GK';
  const defender = ['GK', 'CB', 'FB', 'CDM'].includes(state.persona.position);
  const offers = state.transferOffers;

  const card = () => renderShareCard(facts, story, club.color, state.persona.appearance);
  const share = async () => shareOrDownload(await card(), `futbolchi-${season.index}-mavsum.png`, tx.shareText(facts.personaName));
  const showPreview = async () => setPreview((await card()).toDataURL('image/png'));
  const i = STEPS.indexOf(step);

  return (
    <div className="screen panel season-end">
      <header className="end-head">
        <p className="eyebrow">{t.endEyebrow(season.index)}</p>
        <nav className="end-steps" aria-label={t.endEyebrow(season.index)}>
          {STEPS.map((s, k) => (
            <button key={s} type="button" className={`${s === step ? 'on' : ''} ${k < i ? 'done' : ''}`} aria-current={s === step} onClick={() => setStep(s)}>
              <b>{k + 1}</b> {t.steps[s]}
              {s === 'transfer' && offers.length > 0 && <i className="count">{offers.length}</i>}
            </button>
          ))}
        </nav>
      </header>

      <div className="panel-body end-body">
        {step === 'team' && (
          <div className="end-grid">
            <section className={`result-hero tone-${tone}`}>
              <div className="medal" aria-hidden>
                {pos === 1 ? '🏆' : outcome === 'promoted' ? '🎉' : outcome === 'relegated' ? '🌧️' : '⚽'}
              </div>
              <Crest club={club} size={72} />
              <h1>{t.finished(pos)}</h1>
              <p className="hero-club">
                {club.name} · {league}
              </p>
              <div className="ribbons">
                {pos === 1 && <span className="ribbon gold">{t.champion(league)}</span>}
                {outcome === 'promoted' && <span className="ribbon green">⬆️ {t.promotedTo(tierName(nextTier, lang))}</span>}
                {outcome === 'relegated' && <span className="ribbon red">⬇️ {t.relegatedTo(tierName(nextTier, lang))}</span>}
                {outcome === 'stayed' && pos !== 1 && <span className="ribbon stay">{t.stayedIn(league)}</span>}
              </div>
              {row && (
                <p className="hero-record">
                  <b>{t.record(row.points, row.won, row.drawn, row.lost)}</b> · {t.goalsFor(row.gf, row.ga)}
                </p>
              )}
            </section>
            <section className="end-table">
              <LeagueTable rows={season.table} tier={season.tier} clubs={state.clubs} highlightId={club.id} />
              <TableLegend tier={season.tier} />
            </section>
          </div>
        )}

        {step === 'you' && (
          <div className="end-grid you">
            <section className="you-card">
              <div className="you-head">
                <Avatar appearance={state.persona.appearance} kit={club.color} scale={1.4} crop="bust" className="mini-avatar" />
                <div>
                  <h2>{state.persona.name}</h2>
                  <p className="muted small">
                    {tx.positions[state.persona.position]} · {club.name}
                  </p>
                </div>
                <RatingCard level={level} size="md" />
              </div>
              <div className="tiles six">
                <div>
                  <strong>{line.apps}</strong>
                  <span>{t.stats.apps}</span>
                </div>
                <div>
                  <strong>{line.starts}</strong>
                  <span>{t.stats.starts}</span>
                </div>
                <div>
                  <strong>{isGk ? line.saves : line.goals}</strong>
                  <span>{isGk ? t.stats.saves : t.stats.goals}</span>
                </div>
                <div>
                  <strong>{defender ? line.cleanSheets : line.assists}</strong>
                  <span>{defender ? t.stats.cleanSheets : t.stats.assists}</span>
                </div>
                <div>
                  <strong>{line.avgRating?.toFixed(1) ?? '—'}</strong>
                  <span>{t.stats.avg}</span>
                </div>
                <div>
                  <strong>{typeof season.startOvr === 'number' ? `+${Math.max(0, level - season.startOvr)}` : line.greatGames}</strong>
                  <span>{typeof season.startOvr === 'number' ? t.stats.growth : t.stats.great}</span>
                </div>
              </div>
              {typeof season.startOvr === 'number' && <p className="season-growth">{progressTexts().seasonGrowth(season.startOvr, level)}</p>}
              <ul className="rank-lines">
                {awards && awards.personaRanks.goals > 0 && awards.personaRanks.goals <= 10 && <li>{t.rankLine.goals(awards.personaRanks.goals)}</li>}
                {awards && awards.personaRanks.assists > 0 && awards.personaRanks.assists <= 10 && <li>{t.rankLine.assists(awards.personaRanks.assists)}</li>}
                {awards && awards.personaRanks.rating > 0 && awards.personaRanks.rating <= 10 && <li>{t.rankLine.rating(awards.personaRanks.rating)}</li>}
                {facts.best && facts.apps > 1 && <li>{t.bestGame(facts.best.opponentName, facts.best.rating.toFixed(1))}</li>}
                {facts.moved && <li>{t.movedLine(facts.moved.from, facts.moved.to)}</li>}
              </ul>
            </section>
            <section className="story-card">
              <p className="story">{story}</p>
              <div className="row">
                <button onClick={share}>{tx.share}</button>
                <button onClick={showPreview}>{tx.downloadCard}</button>
              </div>
            </section>
          </div>
        )}

        {step === 'league' && (
          <div className="league-step">
            {awards ? (
              <>
                <div className="awards">
                  <section>
                    <h3>⚽ {t.topScorers}</h3>
                    <LeadersList items={awards.topScorers} clubs={state.clubs} />
                  </section>
                  <section>
                    <h3>🅰️ {t.topAssists}</h3>
                    <LeadersList items={awards.topAssists} clubs={state.clubs} />
                  </section>
                  <section>
                    <h3>⭐ {t.bestRated}</h3>
                    <LeadersList items={awards.bestRated} clubs={state.clubs} decimals={2} />
                  </section>
                </div>
                <h3 className="all-leagues">{t.otherLeagues}</h3>
                <div className="league-outcomes">
                  {awards.leagues.map((l) => (
                    <section key={l.tier} className={l.tier === season.tier ? 'mine' : ''}>
                      <h4>{tierName(l.tier as Tier, lang)}</h4>
                      {state.clubs[l.champion] && (
                        <p className="champ">
                          🏆 <Crest club={state.clubs[l.champion]} size={16} /> {state.clubs[l.champion].name}
                        </p>
                      )}
                      {l.promoted.length > 0 && (
                        <p className="moved up">
                          ⬆️ {t.wentUp}: {l.promoted.map((id) => state.clubs[id]?.name).join(', ')}
                        </p>
                      )}
                      {l.relegated.length > 0 && (
                        <p className="moved down">
                          ⬇️ {t.wentDown}: {l.relegated.map((id) => state.clubs[id]?.name).join(', ')}
                        </p>
                      )}
                    </section>
                  ))}
                </div>
              </>
            ) : (
              <p className="muted">{story}</p>
            )}
          </div>
        )}

        {step === 'transfer' && (
          <div className="transfer-step">
            <h2>{t.summerTitle}</h2>
            <p className="muted">{offers.length ? t.summerText : t.summerNone}</p>
            {offers.length > 0 && (
              <div className="offer-list wide">
                {offers.map((o) => (
                  <OfferCard key={o.clubId} offer={o} clubs={state.clubs} mineId={club.id} onAccept={(id) => onNextSeason(id)} />
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <footer className="panel-foot end-foot">
        {step !== 'transfer' ? (
          <button className="primary big" onClick={() => setStep(STEPS[i + 1])}>
            {t.next}
          </button>
        ) : (
          <button className="primary big" onClick={() => onNextSeason(null)}>
            {offers.length ? t.stayAt(club.name) : t.nextSeason}
          </button>
        )}
      </footer>

      {preview && (
        <div className="modal" role="dialog" aria-modal="true" aria-label={tx.downloadCard} onClick={() => setPreview(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <img className="card-preview" src={preview} alt={tx.summaryTitle(season.index)} />
            <div className="row">
              <a className="button primary" href={preview} download={`futbolchi-${season.index}-mavsum.png`}>
                {tx.downloadCard}
              </a>
              <button onClick={() => setPreview(null)}>{tx.close}</button>
            </div>
          </div>
        </div>
      )}
      <CoachGuide lesson="summary" vars={{ name: state.persona.name, g: state.persona.appearance.gender }} />
    </div>
  );
}
