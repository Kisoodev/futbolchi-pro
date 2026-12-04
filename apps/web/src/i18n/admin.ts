/**
 * Texts of the admin panel's players list and its error states (uz, en, ru).
 * The older admin texts live in the main dictionaries (adminTitle …).
 */
import { lang, type Lang } from './index';

export interface AdminTexts {
  filters: { paid: string; all: string; unpaid: string };
  stats: { registered: string; paid: string; free: string; revenue: string };
  /** "✓ To'lagan · 5 000 so'm · 02.12.2026" */
  paidLine: (times: number, money: string, date: string) => string;
  free: (n: number) => string;
  unpaid: string;
  noGame: string;
  league: (tier: string, season: number, week: number) => string;
  loadFailed: string;
  retry: string;
  serverDown: string;
  showing: (shown: number, total: number) => string;
}

const uz: AdminTexts = {
  filters: { paid: "To'lov qilganlar", all: 'Hammasi', unpaid: "To'lamaganlar" },
  stats: { registered: "Ro'yxatdan o'tgan", paid: "To'lov qilgan", free: 'Bepul kirgan', revenue: 'Jami tushum' },
  paidLine: (t, m, d) => (t > 1 ? `✓ ${t} marta to'lagan · ${m} · oxirgisi ${d}` : `✓ To'lagan · ${m} · ${d}`),
  free: (n) => (n > 1 ? `Bepul kirish · ${n}` : 'Bepul kirish'),
  unpaid: "To'lamagan",
  noGame: 'Hali futbolchi yaratmagan',
  league: (t, s, w) => `${t} · ${s}-mavsum · ${w}-tur`,
  loadFailed: "Ro'yxat yuklanmadi. Internetni tekshirib, qayta urinib ko'ring.",
  retry: 'Qayta urinish',
  serverDown: "Server javob bermadi. Token to'g'ri bo'lishi mumkin — birozdan so'ng qayta urinib ko'ring.",
  showing: (s, t) => `${s} ta ko'rsatilmoqda · jami ${t}`,
};

const en: AdminTexts = {
  filters: { paid: 'Paid', all: 'All', unpaid: 'Not paid' },
  stats: { registered: 'Registered', paid: 'Paid', free: 'Free access', revenue: 'Total revenue' },
  paidLine: (t, m, d) => (t > 1 ? `✓ Paid ${t} times · ${m} · last ${d}` : `✓ Paid · ${m} · ${d}`),
  free: (n) => (n > 1 ? `Free access · ${n}` : 'Free access'),
  unpaid: 'Not paid',
  noGame: 'No player created yet',
  league: (t, s, w) => `${t} · season ${s} · round ${w}`,
  loadFailed: 'The list did not load. Check the connection and try again.',
  retry: 'Try again',
  serverDown: 'The server did not answer. The token may be right — try again in a moment.',
  showing: (s, t) => `Showing ${s} of ${t}`,
};

const ru: AdminTexts = {
  filters: { paid: 'Оплатившие', all: 'Все', unpaid: 'Не оплатившие' },
  stats: { registered: 'Зарегистрировано', paid: 'Оплатили', free: 'Бесплатный доступ', revenue: 'Всего получено' },
  paidLine: (t, m, d) => (t > 1 ? `✓ Оплатил ${t} раза · ${m} · последний ${d}` : `✓ Оплатил · ${m} · ${d}`),
  free: (n) => (n > 1 ? `Бесплатный доступ · ${n}` : 'Бесплатный доступ'),
  unpaid: 'Не оплатил',
  noGame: 'Игрока ещё не создал',
  league: (t, s, w) => `${t} · сезон ${s} · тур ${w}`,
  loadFailed: 'Список не загрузился. Проверьте связь и попробуйте снова.',
  retry: 'Повторить',
  serverDown: 'Сервер не ответил. Токен может быть верным — попробуйте чуть позже.',
  showing: (s, t) => `Показано ${s} из ${t}`,
};

const TEXTS: Record<Lang, AdminTexts> = { uz, en, ru };
export const adminTexts = (): AdminTexts => TEXTS[lang];
