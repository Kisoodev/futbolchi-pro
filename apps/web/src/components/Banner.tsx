/**
 * A full-screen banner sheet for the big moments of a season (start, winter
 * break). The head carries the title on a coloured band, the body scrolls on
 * its own if a window is short, the footer button always stays in view.
 */
import type { ReactNode } from 'react';

export type BannerTone = 'sky' | 'winter' | 'gold' | 'green' | 'red';

interface Props {
  tone: BannerTone;
  eyebrow: string;
  title: string;
  /** Under the title (club, league…). */
  sub?: ReactNode;
  /** A big emblem at the head's side (crest, trophy). */
  emblem?: ReactNode;
  children: ReactNode;
  footer: ReactNode;
  label: string;
}

export function Banner({ tone, eyebrow, title, sub, emblem, children, footer, label }: Props) {
  return (
    <div className="modal banner-modal" role="dialog" aria-modal="true" aria-label={label}>
      <div className={`banner-box tone-${tone}`}>
        <header className="banner-head">
          <div className="banner-titles">
            <p className="banner-eyebrow">{eyebrow}</p>
            <h1>{title}</h1>
            {sub && <div className="banner-sub">{sub}</div>}
          </div>
          {emblem && <div className="banner-emblem">{emblem}</div>}
        </header>
        <div className="banner-body">{children}</div>
        <footer className="banner-foot">{footer}</footer>
      </div>
    </div>
  );
}

/** One fact line with an icon. */
export function Fact({ icon, children, tone }: { icon: string; children: ReactNode; tone?: 'up' | 'down' }) {
  return (
    <li className={`fact ${tone ?? ''}`}>
      <span className="fact-icon" aria-hidden>
        {icon}
      </span>
      <span>{children}</span>
    </li>
  );
}
