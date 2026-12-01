/**
 * Line icons of the new look (stroke = currentColor), so buttons and tabs
 * do not depend on emoji fonts.
 */
type P = { size?: number; className?: string };

const svg = (size: number, className: string | undefined, children: JSX.Element | JSX.Element[], fill = 'none') => (
  <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {children}
  </svg>
);

export const IconSettings = ({ size = 20, className }: P) =>
  svg(size, className, [
    <path key="a" d="M4 6h10M18 6h2M4 12h3M11 12h9M4 18h12" />,
    <circle key="b" cx="16" cy="6" r="2" />,
    <circle key="c" cx="9" cy="12" r="2" />,
    <circle key="d" cx="18" cy="18" r="2" />,
  ]);

export const IconPlayer = ({ size = 22, className }: P) =>
  svg(size, className, [<circle key="a" cx="12" cy="8" r="4" />, <path key="b" d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />]);

export const IconWeek = ({ size = 22, className }: P) =>
  svg(size, className, [<rect key="a" x="3.5" y="5" width="17" height="15" rx="3" />, <path key="b" d="M3.5 10h17M8 3v4M16 3v4" />]);

export const IconTrophy = ({ size = 22, className }: P) =>
  svg(size, className, [<path key="a" d="M7 4h10v5a5 5 0 0 1-10 0z" />, <path key="b" d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3M12 14v4M8 21h8" />]);

export const IconArrow = ({ size = 18, className }: P) => svg(size, className, <path d="M5 12h13M13 6l6 6-6 6" />);
export const IconBack = ({ size = 20, className }: P) => svg(size, className, <path d="M19 12H6M11 6l-6 6 6 6" />);
export const IconCheck = ({ size = 14, className }: P) => svg(size, className, <path d="M5 12.5l4.5 4.5L19 7" />);
export const IconShare = ({ size = 18, className }: P) => svg(size, className, <path d="M12 15V3M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />);
export const IconCopy = ({ size = 15, className }: P) =>
  svg(size, className, [<rect key="a" x="8" y="8" width="12" height="12" rx="2.5" />, <path key="b" d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />]);
export const IconTelegram = ({ size = 18, className }: P) =>
  svg(size, className, [<path key="a" d="M21.5 3.5L2.5 11l7 2.5 2.5 7 3.5-5 5 3.5z" />, <path key="b" d="M9.5 13.5l6-5" />]);
export const IconInstagram = ({ size = 18, className }: P) =>
  svg(size, className, [<rect key="a" x="3" y="3" width="18" height="18" rx="5" />, <circle key="b" cx="12" cy="12" r="4" />]);

export const IconPlay = ({ size = 16, className }: P) => (
  <svg className={className} width={size} height={size} viewBox="0 0 16 18" aria-hidden>
    <path d="M2 1.5L14.5 9L2 16.5Z" fill="currentColor" />
  </svg>
);
export const IconPause = ({ size = 14, className }: P) => (
  <svg className={className} width={size} height={size} viewBox="0 0 14 14" aria-hidden>
    <rect x="2" y="1" width="3.5" height="12" rx="1" fill="currentColor" />
    <rect x="8.5" y="1" width="3.5" height="12" rx="1" fill="currentColor" />
  </svg>
);
export const IconSkip = ({ size = 16, className }: P) => (
  <svg className={className} width={size} height={(size * 14) / 16} viewBox="0 0 16 14" aria-hidden>
    <path d="M1 1l6 6-6 6zM8 1l6 6-6 6z" fill="currentColor" />
  </svg>
);
export const IconStar = ({ size = 18, className }: P) => (
  <svg className={className} width={size} height={size} viewBox="0 0 24 24" aria-hidden>
    <path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5L2.5 9.3l6.6-.8z" fill="#ffcf33" stroke="#b07d00" strokeWidth="1.2" strokeLinejoin="round" />
  </svg>
);

/** Social links shown on the home page. */
export const LINKS = {
  telegram: 'https://t.me/futprouzb',
  instagram: 'https://instagram.com/futpro.uz',
};
