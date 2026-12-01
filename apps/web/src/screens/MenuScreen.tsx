import { useEffect, useState } from 'react';
import {
  constants as C,
  currentSeason,
  missionProgress,
  normalizeAccount,
  personaLevel,
  personaView,
  roundMonth,
  seasonWeeks,
  sortTable,
  tierName,
  type GameState,
  type Tier,
} from '@futbolchi/engine';
import { formatMoney, lang, tx } from '../i18n';
import { api } from '../state/api';
import { PixelArt } from '../art/PixelArt';
import { BALL } from '../art/sprites';
import { Avatar } from '../art/Avatar';
import { Crest } from '../components/Crest';
import { RatingCard } from '../components/RatingCard';
import { shortClubName } from '../components/names';
import { seasonTexts } from '../i18n/season';
import { progressTexts } from '../i18n/progress';
import { uiTexts } from '../i18n/ui';
import { IconInstagram, IconPlay, IconStar, IconTelegram, LINKS } from '../components/icons';

interface Props {
  name: string;
  game: GameState | null;
  onNewCareer: () => void;
  onLoadGame: () => void;
  onInfo: () => void;
  onChangeName: () => void;
}

const TAGLINE_MS = 4500;

/** A short line about chasing the dream; a new one every few seconds. */
function Tagline() {
  const [i, setI] = useState(() => Math.floor(Math.random() * tx.menuTaglines.length));
  useEffect(() => {
    const id = setInterval(() => setI((n) => n + 1), TAGLINE_MS);
    return () => clearInterval(id);
  }, []);
  const lines = tx.menuTaglines;
  return (
    <p className="tagline rotating">
      <span key={i}>{lines[i % lines.length]}</span>
    </p>
  );
}

/** The player, their club and the road Akademiya → 2-liga → 1-liga. */
function CareerCard({ game }: { game: GameState }) {
  const u = uiTexts();
  const season = currentSeason(game);
  const persona = personaView(game.persona);
  const club = game.clubs[persona.clubId];
  const rows = sortTable(season.table, game.clubs);
  const place = rows.findIndex((r) => r.clubId === club?.id) + 1;
  const road = [...C.TIERS].reverse() as Tier[];
  const stage = road.indexOf(season.tier);
  const share = Math.min(1, Math.max(0.06, (season.week - 1) / seasonWeeks(season)));
  return (
    <section className="c-card home-card">
      <span className="pc-figure">
        <Avatar appearance={persona.appearance} kit={club?.color ?? '#6cabdd'} scale={1.5} className="pc-avatar" />
      </span>
      <div className="hc-main">
        <div className="hc-head">
          <div>
            <h2 className="pc-name">{persona.name}</h2>
            <p className="pc-meta">
              {tx.positions[persona.position]} · {tx.age(persona.age)}
            </p>
          </div>
          <RatingCard level={personaLevel(persona)} size="md" />
        </div>
        {club && (
          <p className="pc-club">
            <Crest club={club} size={18} /> {club.name}
          </p>
        )}
        <p className="hc-chips">
          <span className="chip blue">{u.apps(persona.career.apps)}</span>
          <span className="chip good">{u.goals(persona.career.goals)}</span>
          <span className="chip blue">{u.assists(persona.career.assists)}</span>
        </p>
        <div className="dream">
          <p className="eyebrow-s">{u.dreamPath}</p>
          <ol>
            {road.map((x, i) => (
              <li key={x} className={i < stage ? 'done' : i === stage ? 'now' : ''}>
                <span className="bar">
                  <i style={{ width: `${i < stage ? 100 : i === stage ? share * 100 : 0}%` }} />
                </span>
                <small>{seasonTexts().leagueShort[x]}</small>
              </li>
            ))}
          </ol>
          {place > 0 && <p className="dream-line">{season.tier === C.TOP_TIER ? u.dreamTop(place) : u.dreamNeed(place)}</p>}
        </div>
      </div>
    </section>
  );
}

/** Main menu. With a career: the player's home page; without one: start a career. */
export function MenuScreen({ name, game, onNewCareer, onLoadGame, onInfo, onChangeName }: Props) {
  const [price, setPrice] = useState<number | null>(null);
  const [confirming, setConfirming] = useState(false);
  const u = uiTexts();
  const st = seasonTexts();
  const pt = progressTexts();

  useEffect(() => {
    api.config().then((c) => setPrice(c.product.amountMinor)).catch(() => undefined);
  }, []);

  const season = game ? currentSeason(game) : null;
  const club = game ? game.clubs[game.persona.clubId] : null;
  const fx =
    game && season && club && game.phase !== 'seasonSummary'
      ? season.fixtures.find((f) => f.week === season.week && (f.homeId === club.id || f.awayId === club.id))
      : undefined;
  const rows = season && game ? sortTable(season.table, game.clubs) : [];
  const placeOf = (id: string) => rows.findIndex((r) => r.clubId === id) + 1;
  const atHome = !!fx && fx.homeId === club?.id;
  const opp = fx && game ? game.clubs[atHome ? fx.awayId : fx.homeId] : null;
  const saveLabel =
    game && season
      ? game.phase === 'seasonSummary'
        ? tx.menuLoadGameSummary(game.persona.name, season.index)
        : st.seasonLine(season.index, season.week, seasonWeeks(season), st.months[roundMonth(season.week)])
      : tx.menuNoSave;
  const acc = game ? normalizeAccount(game.account) : null;
  const mission = acc?.missions.map((m) => missionProgress(acc, m)).find((p) => !p.done);

  const socials = (
    <div className="home-socials">
      <a className="soc" href={LINKS.telegram} target="_blank" rel="noopener noreferrer">
        <IconTelegram /> {u.channel}
      </a>
      <a className="soc" href={LINKS.instagram} target="_blank" rel="noopener noreferrer">
        <IconInstagram /> {u.instagram}
      </a>
    </div>
  );

  if (confirming && game) {
    return (
      <div className="screen home">
        <div className="c-card home-confirm" role="alertdialog" aria-labelledby="replace-title">
          <h2 id="replace-title" className="px-title">
            {tx.menuReplaceTitle}
          </h2>
          <p>{tx.menuReplaceText(game.persona.name)}</p>
          <button type="button" className="go-btn" onClick={onNewCareer}>
            {tx.menuReplaceYes}
          </button>
          <button type="button" className="ghost-btn" onClick={() => setConfirming(false)}>
            {tx.menuReplaceNo}
          </button>
        </div>
      </div>
    );
  }

  if (!game) {
    return (
      <div className="screen home fresh">
        <section className="home-hero">
          <PixelArt sprite={BALL} scale={5} className="ball-logo" />
          <h1 className="px-title">{tx.menuHello(name)}</h1>
          <Tagline />
        </section>
        <nav className="home-actions" aria-label={tx.navMenu}>
          <button type="button" className="go-btn home-go" onClick={onNewCareer}>
            <span>
              <IconPlay /> {tx.menuNewCareer}
            </span>
            {price !== null && <small>{tx.menuPrice(formatMoney(price))}</small>}
          </button>
          <button type="button" className="ghost-btn" onClick={onInfo}>
            {u.about}
          </button>
          {socials}
          <button type="button" className="link change-name" onClick={onChangeName}>
            {u.changeName}
          </button>
        </nav>
      </div>
    );
  }

  return (
    <div className="screen home">
      <section className="home-hero">
        <h1 className="px-title">{tx.menuHello(name)}</h1>
        <p>{opp ? u.homeNext(opp.name, atHome) : u.homeNoMatch}</p>
      </section>
      <div className="home-col">
        <CareerCard game={game} />
      </div>
      <nav className="home-col home-actions" aria-label={tx.navMenu}>
        {fx && season && (
          <section className="c-card home-next">
            <div className="hn-top">
              <span className="eyebrow-s">{u.nextMatchShort(season.week)}</span>
              <span className="chip blue">{atHome ? tx.homeLabel : tx.awayLabel}</span>
            </div>
            <div className="hn-teams">
              {[fx.homeId, fx.awayId].map((id, i) => (
                <span key={id} className={`hn-team ${i ? 'away' : 'home'}`}>
                  <Crest club={game.clubs[id]} size={32} />
                  <span>
                    <b>{shortClubName(game.clubs[id].name)}</b>
                    <small>{u.place(placeOf(id))}</small>
                  </span>
                </span>
              ))}
              <span className="hn-vs" aria-hidden>
                {u.vs}
              </span>
            </div>
          </section>
        )}
        <button type="button" className="go-btn home-go" onClick={onLoadGame}>
          <span>
            <IconPlay /> {tx.menuContinue}
          </span>
          <small>{saveLabel}</small>
        </button>
        {mission && acc && (
          <button type="button" className="c-card home-mission" onClick={onLoadGame}>
            <span className="hm-icon">
              <IconStar size={22} />
            </span>
            <span className="hm-main">
              <span className="eyebrow-s">{u.mission(mission.value, mission.def.target)}</span>
              <b>{pt.missionNames[mission.def.kind](mission.def.target)}</b>
            </span>
            <span className="chip purple">+{mission.def.xp} XP</span>
          </button>
        )}
        <div className="home-pair">
          <button type="button" className="ghost-btn" onClick={() => setConfirming(true)}>
            <span>{u.payHeader}</span>
            {price !== null && <small>{formatMoney(price)}</small>}
          </button>
          <button type="button" className="ghost-btn" onClick={onInfo}>
            {u.about}
          </button>
        </div>
        {socials}
        <button type="button" className="link change-name" onClick={onChangeName}>
          {u.changeName}
        </button>
      </nav>
    </div>
  );
}
