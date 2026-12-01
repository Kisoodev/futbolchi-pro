/**
 * The in-game top bar. PC: brand, the sections (Hafta, Futbolchi, Jadval,
 * Missiyalar), the season line, the account level and settings. Phone: the
 * player's face, name and rating, the season line, level and settings (the
 * sections are in the bottom bar there).
 */
import { useState, type ReactNode } from 'react';
import { currentSeason, personaLevel, personaView, roundMonth, seasonWeeks, type GameState } from '@futbolchi/engine';
import { tx } from '../i18n';
import { seasonTexts } from '../i18n/season';
import { uiTexts } from '../i18n/ui';
import { Avatar } from '../art/Avatar';
import { PixelArt } from '../art/PixelArt';
import { BALL } from '../art/sprites';
import { AccountBadge, MissionsSheet } from './AccountBadge';

export type HubView = 'week' | 'me' | 'table';

interface Props {
  game: GameState;
  /** The week hub's section (none on the season summary). */
  view?: HubView;
  onView?: (v: HubView) => void;
  onHome: () => void;
  settings: ReactNode;
}

export function GameBar({ game, view, onView, onHome, settings }: Props) {
  const u = uiTexts();
  const st = seasonTexts();
  const [missions, setMissions] = useState(false);
  const season = currentSeason(game);
  const persona = personaView(game.persona);
  const club = game.clubs[persona.clubId];
  const week = Math.min(season.week, seasonWeeks(season));
  const line = st.seasonLine(season.index, week, seasonWeeks(season), st.months[roundMonth(week)]);
  const sections: { id: HubView | 'missions'; label: string }[] = [
    { id: 'week', label: u.nav.week },
    { id: 'me', label: u.nav.player },
    { id: 'table', label: u.nav.table },
    { id: 'missions', label: u.nav.missions },
  ];
  return (
    <header className="gbar">
      <div className="gbar-in">
        <button type="button" className="gbar-brand" onClick={onHome} aria-label={tx.appName}>
          <PixelArt sprite={BALL} scale={2} /> <span>{tx.appName}</span>
        </button>
        <button type="button" className="gbar-me" onClick={onHome} aria-label={tx.appName}>
          <span className="gbar-face">
            <Avatar appearance={persona.appearance} kit={club?.color ?? '#6cabdd'} scale={1} crop="bust" />
          </span>
          <span className="gbar-who">
            <b>
              {persona.name} · {personaLevel(persona)}
            </b>
            <small>{line.split(' · ').slice(0, 2).join(' · ')}</small>
          </span>
        </button>
        {view && onView && (
          <nav className="gbar-nav" aria-label={u.navLabel}>
            {sections.map((s) => (
              <button
                key={s.id}
                type="button"
                className={view === s.id ? 'on' : ''}
                aria-current={view === s.id ? 'page' : undefined}
                onClick={() => (s.id === 'missions' ? setMissions(true) : onView(s.id))}
              >
                {s.label}
              </button>
            ))}
          </nav>
        )}
        <div className="gbar-right">
          <span className="gbar-line">{line}</span>
          <AccountBadge account={game.account} />
          {settings}
        </div>
      </div>
      {missions && <MissionsSheet account={game.account} onClose={() => setMissions(false)} />}
    </header>
  );
}
