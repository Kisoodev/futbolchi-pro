import { useEffect, useState } from 'react';
import { tx } from '../i18n';
import { LangSwitch } from './LangSwitch';
import { coachTexts } from '../i18n/coach';
import { setCoachOn, useCoachState } from '../coach/coachStore';
import { IconSettings } from './icons';

/** ⚙️ in the in-game top bar: a small sheet with the language choice. */
/** `onReplayIntro` adds a button that plays the opening film again. */
export function SettingsButton({ onReplayIntro }: { onReplayIntro?: () => void } = {}) {
  const [open, setOpen] = useState(false);
  const coach = useCoachState();
  const ct = coachTexts();
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);
  return (
    <>
      <button type="button" className="settings-btn" aria-label={tx.settingsTitle} title={tx.settingsTitle} onClick={() => setOpen(true)}>
        <IconSettings />
      </button>
      {open && (
        <div className="modal settings-modal" role="dialog" aria-modal="true" aria-label={tx.settingsTitle} onClick={() => setOpen(false)}>
          <div className="modal-box settings-sheet" onClick={(e) => e.stopPropagation()}>
            <h2>⚙️ {tx.settingsTitle}</h2>
            <div className="settings-row">
              <span>{tx.settingsLanguage}</span>
              <LangSwitch />
            </div>
            <button type="button" className={coach.off ? 'big' : 'big on'} aria-pressed={!coach.off} onClick={() => setCoachOn(coach.off)}>
              {coach.off ? ct.settingsOff : ct.settingsOn}
            </button>
            {!coach.off && coach.seen.length > 0 && (
              <button
                type="button"
                className="big"
                onClick={() => {
                  setOpen(false);
                  setCoachOn(true);
                }}
              >
                {ct.replay}
              </button>
            )}
            {onReplayIntro && (
              <button
                type="button"
                className="big"
                onClick={() => {
                  setOpen(false);
                  onReplayIntro();
                }}
              >
                {tx.settingsReplayIntro}
              </button>
            )}
            <button type="button" className="big" onClick={() => setOpen(false)}>
              {tx.close}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
