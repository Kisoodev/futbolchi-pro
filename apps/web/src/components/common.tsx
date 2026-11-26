import { personaLevel, STAT_KEYS, constants as C, type Club, type PersonaView } from '@futbolchi/engine';
import { tx } from '../i18n';
import { Avatar } from '../art/Avatar';
import { Crest } from './Crest';
import { RatingCard } from './RatingCard';

export function StatBars({ persona }: { persona: PersonaView }) {
  const w = C.POSITION_WEIGHTS[persona.position];
  return (
    <ul className="stat-bars">
      {STAT_KEYS.map((k) => (
        <li key={k} className={w[k] >= 0.15 ? 'key' : ''}>
          <span className="label">{tx.stats[k]}</span>
          <span className="bar">
            <span style={{ width: `${persona.stats[k]}%` }} />
          </span>
          <span className="val">{Math.floor(persona.stats[k])}</span>
        </li>
      ))}
    </ul>
  );
}

/** The persona at the top of the week screen: portrait in the club's colour, name, position, club, rating card. */
export function PersonaHeader({ persona, club }: { persona: PersonaView; club: Club }) {
  return (
    <div className="persona-header" style={{ ['--club' as string]: club.color }}>
      <span className="ph-portrait">
        <Avatar appearance={persona.appearance} kit={club.color} scale={1.6} crop="bust" className="mini-avatar" />
      </span>
      <div className="ph-main">
        <h2>{persona.name}</h2>
        <p className="ph-meta">
          <b>{persona.position}</b> {tx.positions[persona.position]} · {tx.age(persona.age)}
        </p>
        <p className="ph-club">
          <Crest club={club} size={14} /> {club.name}
        </p>
        <p className="ph-career">{tx.careerLine(persona.career.apps, persona.career.goals, persona.career.assists)}</p>
      </div>
      <RatingCard level={personaLevel(persona)} size="lg" />
    </div>
  );
}

export function FatigueMeter({ value }: { value: number }) {
  const level = value >= 70 ? 'high' : value >= 40 ? 'mid' : 'low';
  return (
    <div className="fatigue">
      <span>{tx.fatigue}</span>
      <span className={`meter ${level}`}>
        <span style={{ width: `${value}%` }} />
      </span>
      <span className="val">{Math.round(value)}</span>
    </div>
  );
}
