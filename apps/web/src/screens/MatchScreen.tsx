import { useCallback, useState } from 'react';
import type { GameState, PersonaChoice, PersonaOrder } from '@futbolchi/engine';
import { tx } from '../i18n';
import { PitchReplay } from '../replay/PitchReplay';
import { CoachGuide } from '../coach/CoachGuide';
import { IconArrow } from '../components/icons';

interface Props {
  state: GameState;
  matchId: string;
  onContinue: () => void;
  /** The orders given to the persona so far, and how to give new ones (the match is played again). */
  orders?: PersonaOrder[];
  onOrders?: (orders: PersonaOrder[]) => void;
  /** The player's call at a decision moment (the match is played again from it). */
  onChoice?: (choice: PersonaChoice) => void;
}

export function MatchScreen({ state, matchId, onContinue, orders, onOrders, onChoice }: Props) {
  const match = state.matches[matchId];
  const [finished, setFinished] = useState(false);
  const onFinished = useCallback(() => setFinished(true), []);
  if (!match) return null;

  return (
    <div className="screen panel match">
      <PitchReplay
        match={match}
        clubs={state.clubs}
        personaName={state.persona.name}
        personaPosition={state.persona.position}
        personaLook={state.persona.appearance}
        orders={orders}
        onOrders={onOrders}
        onChoice={onChoice}
        onFinished={onFinished}
        sideBottom={
          <div className="match-foot">
            <button type="button" className={finished ? 'go-btn' : 'ghost-btn dark'} onClick={onContinue}>
              {tx.afterMatch} <IconArrow />
            </button>
          </div>
        }
      />
      <CoachGuide lesson="match" vars={{ name: state.persona.name, g: state.persona.appearance.gender }} delay={900} />
    </div>
  );
}
