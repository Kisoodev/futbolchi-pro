import { LANG_LABELS, LANGS, setLang, tx, useLang } from '../i18n';
import { uiTexts } from '../i18n/ui';

/**
 * UZ / EN / RU switch. Switching is instant. `compact`: one button that shows
 * the current language and moves to the next one (home page top bar).
 */
export function LangSwitch({ floating = false, compact = false }: { floating?: boolean; compact?: boolean }) {
  const current = useLang();
  if (compact) {
    const next = LANGS[(LANGS.indexOf(current) + 1) % LANGS.length];
    return (
      <button
        type="button"
        className="lang-cycle"
        lang={current}
        title={`${uiTexts().langButton}: ${LANG_LABELS[next].name}`}
        aria-label={`${uiTexts().langButton} (${LANG_LABELS[current].name} → ${LANG_LABELS[next].name})`}
        onClick={() => setLang(next)}
      >
        {LANG_LABELS[current].short}
      </button>
    );
  }
  return (
    <div className={`lang-switch ${floating ? 'floating' : ''}`} role="group" aria-label={tx.langLabel}>
      {LANGS.map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          className={l === current ? 'on' : ''}
          aria-pressed={l === current}
          title={LANG_LABELS[l].name}
          onClick={() => setLang(l)}
        >
          {LANG_LABELS[l].short}
        </button>
      ))}
    </div>
  );
}
