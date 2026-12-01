/**
 * League tables of every league (docs/SEASON.md): played, won, drawn, lost,
 * goal difference and points, with the promotion and relegation places
 * marked, plus the persona's league top scorers.
 */
import { useEffect, useRef, useState } from 'react';
import { constants as C, roundMonth, sortTable, tierName, type Club, type LeagueLeader, type Match, type Season, type TableRow, type Tier } from '@futbolchi/engine';
import { lang, tx } from '../i18n';
import { seasonTexts } from '../i18n/season';
import { Crest } from './Crest';
import { uiTexts } from '../i18n/ui';

const BOTTOM: Tier = C.TIERS[C.TIERS.length - 1];

/** Which rows of a league are promotion / relegation places. */
export function zoneOf(tier: Tier, index: number, n: number): 'up' | 'down' | '' {
  if (tier > C.TOP_TIER && index < C.PROMOTION_SPOTS) return 'up';
  if (tier < BOTTOM && index >= n - C.RELEGATION_SPOTS) return 'down';
  return '';
}

interface TableProps {
  rows: TableRow[];
  tier: Tier;
  clubs: Record<string, Club>;
  highlightId?: string;
  /** Shows only the rows around these places (season-end banners). */
  only?: number[];
  /** The week hub: played, goal difference and points only, with the zones named between the rows. */
  compact?: boolean;
}

export function LeagueTable({ rows, tier, clubs, highlightId, only, compact }: TableProps) {
  const t = seasonTexts();
  const sorted = sortTable(rows, clubs);
  const n = sorted.length;
  if (compact) {
    const u = uiTexts();
    return (
      <table className="league compact">
        <thead>
          <tr>
            <th className="pos">{t.cols.pos}</th>
            <th className="club">{t.cols.club}</th>
            <th title={t.colTitles.p}>{u.colsShort.p}</th>
            <th title={t.colTitles.gd}>{u.colsShort.gd}</th>
            <th className="pts" title={t.colTitles.pts}>{u.colsShort.pts}</th>
          </tr>
        </thead>
        <tbody>
          {sorted.flatMap((r, i) => {
            const gd = r.gf - r.ga;
            const club = clubs[r.clubId];
            const zone = zoneOf(tier, i, n);
            const out = [];
            // the relegation zone is named above its first row
            if (zone === 'down' && zoneOf(tier, i - 1, n) !== 'down')
              out.push(
                <tr key="zone-down" className="zone-label zl-down">
                  <td colSpan={5}>{u.zoneDown}</td>
                </tr>,
              );
            out.push(
              <tr key={r.clubId} className={`${zone} ${r.clubId === highlightId ? 'me' : ''}`}>
                <td className="pos">{i + 1}</td>
                <td className="club">
                  <span className="club-cell">
                    {club && <Crest club={club} size={16} />}
                    <span className="club-name">{club?.name ?? r.clubId}</span>
                  </span>
                </td>
                <td>{r.played}</td>
                <td>{gd > 0 ? `+${gd}` : gd < 0 ? `−${-gd}` : gd}</td>
                <td className="pts">
                  <strong>{r.points}</strong>
                </td>
              </tr>,
            );
            // the promotion zone is named below its last row
            if (zone === 'up' && zoneOf(tier, i + 1, n) !== 'up')
              out.push(
                <tr key="zone-up" className="zone-label zl-up">
                  <td colSpan={5}>{u.zoneUp}</td>
                </tr>,
              );
            return out;
          })}
        </tbody>
      </table>
    );
  }
  return (
    <table className="league">
      <thead>
        <tr>
          <th className="pos">{t.cols.pos}</th>
          <th className="club">{t.cols.club}</th>
          <th title={t.colTitles.p}>{t.cols.p}</th>
          <th className="wdl" title={t.colTitles.w}>{t.cols.w}</th>
          <th className="wdl" title={t.colTitles.d}>{t.cols.d}</th>
          <th className="wdl" title={t.colTitles.l}>{t.cols.l}</th>
          <th title={t.colTitles.gd}>{t.cols.gd}</th>
          <th className="pts" title={t.colTitles.pts}>{t.cols.pts}</th>
        </tr>
      </thead>
      <tbody>
        {sorted.map((r, i) => {
          if (only && !only.includes(i + 1)) return null;
          const gd = r.gf - r.ga;
          const club = clubs[r.clubId];
          return (
            <tr key={r.clubId} className={`${zoneOf(tier, i, n)} ${r.clubId === highlightId ? 'me' : ''}`}>
              <td className="pos">{i + 1}</td>
              <td className="club">
                <span className="club-cell">
                  {club && <Crest club={club} size={16} />}
                  <span className="club-name">{club?.name ?? r.clubId}</span>
                </span>
              </td>
              <td>{r.played}</td>
              <td className="wdl">{r.won}</td>
              <td className="wdl">{r.drawn}</td>
              <td className="wdl">{r.lost}</td>
              <td>{gd > 0 ? `+${gd}` : gd}</td>
              <td className="pts">
                <strong>{r.points}</strong>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export function TableLegend({ tier }: { tier: Tier }) {
  const t = seasonTexts();
  return (
    <p className="table-legend">
      {tier > C.TOP_TIER && (
        <span className="up">
          <i /> {t.legend.up}
        </span>
      )}
      {tier < BOTTOM && (
        <span className="down">
          <i /> {t.legend.down}
        </span>
      )}
      <span className="me">
        <i /> {t.legend.me}
      </span>
    </p>
  );
}

/** A top list (scorers, assists, ratings): rank, crest, player and club, value. */
export function LeadersList({ items, clubs, decimals = 0, empty }: { items: LeagueLeader[]; clubs: Record<string, Club>; decimals?: number; empty?: string }) {
  if (!items.length) return <p className="muted small">{empty ?? seasonTexts().scorersEmpty}</p>;
  return (
    <ol className="leaders">
      {items.map((l, i) => (
        <li key={l.id} className={l.persona ? 'me' : ''}>
          <span className="rank">{i + 1}</span>
          {clubs[l.clubId] ? <Crest club={clubs[l.clubId]} size={16} /> : <span />}
          <span className="who">
            <span className="who-name">{l.name}</span>
            <small className="who-club">{clubs[l.clubId]?.name ?? ''}</small>
          </span>
          <b>{decimals ? l.value.toFixed(decimals) : l.value}</b>
        </li>
      ))}
    </ol>
  );
}

type LeaderKind = 'goals' | 'assists';

/** The league's top scorers or assist makers so far (the season's player lines; the kept lists once it is over). */
function leadersOf(season: Season, kind: LeaderKind, personaName: string): LeagueLeader[] {
  if (season.awards) return kind === 'goals' ? season.awards.topScorers : season.awards.topAssists;
  const other: LeaderKind = kind === 'goals' ? 'assists' : 'goals';
  return Object.entries(season.players ?? {})
    .filter(([, l]) => l[kind] > 0)
    .sort((a, b) => b[1][kind] - a[1][kind] || b[1][other] - a[1][other] || a[1].apps - b[1].apps || a[1].name.localeCompare(b[1].name))
    .slice(0, 10)
    .map(([id, l]) => ({ id, name: l.persona ? personaName : l.name, clubId: l.clubId, value: l[kind], apps: l.apps, ...(l.persona ? { persona: true } : {}) }));
}

/** Top scorers, with a switch to the assist makers. */
function LeadersBoard({ season, clubs, personaName }: { season: Season; clubs: Record<string, Club>; personaName: string }) {
  const t = seasonTexts();
  const [kind, setKind] = useState<LeaderKind>('goals');
  return (
    <div className="leaders-board">
      <div className="leaders-switch" role="tablist">
        {(['goals', 'assists'] as const).map((k) => (
          <button key={k} role="tab" aria-selected={kind === k} className={kind === k ? 'on' : ''} onClick={() => setKind(k)}>
            {k === 'goals' ? `⚽ ${t.stats.goals}` : `🅰️ ${t.stats.assists}`}
          </button>
        ))}
      </div>
      <LeadersList items={leadersOf(season, kind, personaName)} clubs={clubs} />
    </div>
  );
}

/**
 * The persona's 30 rounds: played ones with the score (from the stored
 * matches, so a winter move keeps the old club's games), the next match as a
 * big card, the later ones quietly below it.
 */
export function FixtureList({ season, clubs, clubId, matches }: { season: Season; clubs: Record<string, Club>; clubId: string; matches: Record<string, Match> }) {
  const t = seasonTexts();
  const played = season.matchIds.map((id) => matches[id]).filter((m): m is Match => !!m && !!m.personaSide);
  const upcoming = season.finished ? [] : season.fixtures.filter((f) => f.week >= season.week && (f.homeId === clubId || f.awayId === clubId)).sort((a, b) => a.week - b.week);
  const [next, ...later] = upcoming;
  const rounds = season.fixtures.length ? Math.max(...season.fixtures.map((f) => f.week)) : 30;
  const nextRef = useRef<HTMLLIElement>(null);
  // the next match comes into view inside the list (never scrolls the page)
  useEffect(() => {
    const el = nextRef.current;
    const box = el?.closest('.board-body') as HTMLElement | null;
    if (!el || !box || box.scrollHeight <= box.clientHeight) return;
    box.scrollTop += el.getBoundingClientRect().top - box.getBoundingClientRect().top - 44;
  }, []);
  const place = (id: string) => sortTable(season.table, clubs).findIndex((r) => r.clubId === id) + 1;
  const row = (week: number, homeId: string, awayId: string, mineHome: boolean, score?: [number, number]) => {
    const opp = clubs[mineHome ? awayId : homeId];
    const [a, b] = score ? (mineHome ? score : [score[1], score[0]]) : [0, 0];
    const res = score ? (a > b ? 'W' : a < b ? 'L' : 'D') : '';
    return (
      <li key={`${week}-${homeId}-${awayId}`} className={`fx-row ${res ? `res-${res}` : 'later'}`}>
        <span className="fx-round">{week}</span>
        <span className="fx-month">{t.months[roundMonth(week)].slice(0, 3)}</span>
        <span className="fx-venue" aria-hidden>
          {mineHome ? '🏠' : '✈️'}
        </span>
        {opp ? <Crest club={opp} size={14} /> : <span />}
        <span className="fx-opp">{opp?.name ?? ''}</span>
        <b className="fx-score">{score ? `${a}:${b}` : '–'}</b>
      </li>
    );
  };
  return (
    <ol className="fixtures">
      {played.map((m) => row(m.week, m.homeId, m.awayId, m.personaSide === 'home', m.score))}
      {next && (
        <li ref={nextRef} className="fx-next">
          <p className="fx-next-top">
            <b>{t.nextMatch}</b>
            <span>
              {t.round(next.week, rounds)} · {t.months[roundMonth(next.week)]}
            </span>
          </p>
          <div className="fx-next-teams">
            {[next.homeId, next.awayId].map((id) => (
              <span key={id} className={`fx-next-team ${id === clubId ? 'me' : ''}`}>
                {clubs[id] && <Crest club={clubs[id]} size={34} />}
                <b>{clubs[id]?.name ?? id}</b>
                <small>#{place(id)}</small>
              </span>
            ))}
          </div>
          <p className="fx-next-venue">{next.homeId === clubId ? `🏠 ${tx.homeLabel}` : `✈️ ${tx.awayLabel}`}</p>
        </li>
      )}
      {later.map((f) => row(f.week, f.homeId, f.awayId, f.homeId === clubId))}
    </ol>
  );
}

type Tab = 'league' | 'scorers' | 'fixtures';

/**
 * Tabs: the persona's league table, the persona's fixtures and the top
 * scorers. Only the persona's own league is shown: the others are not theirs
 * to follow.
 */
export function LeagueBoard({
  season,
  clubs,
  highlightId,
  personaName,
  matches,
}: {
  season: Season;
  clubs: Record<string, Club>;
  highlightId: string;
  personaName: string;
  matches?: Record<string, Match>;
}) {
  const t = seasonTexts();
  const u = uiTexts();
  const [tab, setTab] = useState<Tab>('league');
  const tabs: [Tab, string][] = [['league', u.nav.table], ...(matches ? [['fixtures', t.tabFixtures] as [Tab, string]] : []), ['scorers', t.tabScorers]];
  return (
    <div className="league-board">
      <div className="board-tabs seg" role="tablist" aria-label={tierName(season.tier, lang)}>
        {tabs.map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </div>
      <div className="board-body">
        {tab === 'fixtures' && matches ? (
          <FixtureList season={season} clubs={clubs} clubId={highlightId} matches={matches} />
        ) : tab === 'scorers' ? (
          <LeadersBoard season={season} clubs={clubs} personaName={personaName} />
        ) : (
          <LeagueTable rows={season.table} tier={season.tier} clubs={clubs} highlightId={highlightId} compact />
        )}
      </div>
    </div>
  );
}
