/**
 * Texts of the new look (December 2026 redesign): the game bar, the week
 * hub, the home page, the live match, the match result and the payment
 * steps — Uzbek, English, Russian.
 */
import { lang, type Lang } from './index';

export interface UiTexts {
  nav: { week: string; player: string; table: string; missions: string };
  navLabel: string;
  /** "4-daraja" */
  level: (n: number) => string;
  /** "11-o'rin" */
  place: (n: number) => string;
  vs: string;
  /** "Keyingi o'yin · 5-tur · Akademiya ligasi" */
  nextMatch: (round: number, league: string) => string;
  nextMatchShort: (round: number) => string;
  opponent: string;
  form: string;
  formNone: string;
  /** "1-kun · Mashg'ulot → 2-kun · O'yin" */
  days: string;
  stepTrain: string;
  stepMatch: string;
  chooseOne: string;
  fatigueShort: { down: string; low: string; mid: string; high: string };
  fatigueNow: string;
  restChips: [string, string];
  careerTitle: string;
  colsShort: { p: string; gd: string; pts: string };
  zoneUp: string;
  zoneDown: string;
  statsTitle: string;
  rivalEyebrow: (name: string, pos?: string) => string;
  rivalBehind: (name: string, gap: number) => string;
  rivalAhead: (name: string, gap: number) => string;
  rivalEven: (name: string) => string;
  captainEyebrow: (name: string) => string;
  you: string;
  missionsWeek: string;
  missionCount: (done: number, total: number) => string;
  // home page
  homeNext: (opp: string, home: boolean) => string;
  homeNoMatch: string;
  apps: (n: number) => string;
  goals: (n: number) => string;
  assists: (n: number) => string;
  dreamPath: string;
  dreamNeed: (place: number) => string;
  dreamTop: (place: number) => string;
  mission: (done: number, total: number) => string;
  about: string;
  channel: string;
  instagram: string;
  changeName: string;
  langButton: string;
  // live match
  half: (n: 1 | 2) => string;
  yourGame: string;
  benchGame: string;
  rating: string;
  shots: string;
  important: string;
  all: string;
  hidden: (n: number) => string;
  ratingLater: string;
  // match result
  outcome: { W: string; D: string; L: string };
  matchStar: string;
  matchRating: string;
  statLine: (goals: number, assists: number, chances: number) => string;
  statsGrew: string;
  ratingMove: (a: number, b: number) => string;
  tableTitle: string;
  moved: (steps: number, place: number) => string;
  stayed: (place: number) => string;
  nextWeek: string;
  newLevel: (n: number) => string;
  benchedTitle: string;
  roundOf: (n: number) => string;
  shareMatch: (name: string, home: string, a: number, b: number, away: string, rating: string | null) => string;
  almostPoint: (k: string, pct: number) => string;
  // payment
  payHeader: string;
  payOnce: string;
  payStep1: (amount: string) => string;
  payStep2: string;
  payStep3: string;
  payStep3Text: string;
  payIncludes: (amount: string) => string;
  payPerks: string[];
  payAsk: string;
  payReceiptOk: string;
}

const uz: UiTexts = {
  nav: { week: 'Hafta', player: 'Futbolchi', table: 'Jadval', missions: 'Missiyalar' },
  navLabel: "Bo'limlar",
  level: (n) => `${n}-daraja`,
  place: (n) => `${n}-o'rin`,
  vs: 'VS',
  nextMatch: (r, l) => `Keyingi o'yin · ${r}-tur · ${l}`,
  nextMatchShort: (r) => `Keyingi o'yin · ${r}-tur`,
  opponent: 'Raqib',
  form: 'Forma',
  formNone: "hali o'yin yo'q",
  days: "1-kun · Mashg'ulot → 2-kun · O'yin",
  stepTrain: "Mashg'ulot",
  stepMatch: "O'yin kuni",
  chooseOne: "Bittasini tanla — o'sha ko'rsatkichlar o'sadi.",
  fatigueShort: { down: 'Charchoq kamayadi', low: 'Charchoq: kam', mid: "Charchoq: o'rtacha", high: "Charchoq: ko'p" },
  fatigueNow: 'Hozirgi charchoq',
  restChips: ['▼ Charchoq', "O'sish yo'q"],
  careerTitle: 'Karyera',
  colsShort: { p: "O'yin", gd: '+/−', pts: 'Ochko' },
  zoneUp: "Ko'tarilish zonasi",
  zoneDown: 'Tushish zonasi',
  statsTitle: "Ko'rsatkichlar · ★ muhim",
  rivalEyebrow: (n, p) => `Raqibing · ${n}${p ? ` (${p})` : ''}`,
  rivalBehind: (n, g) => `${n}dan ${g} reyting orqadasan`,
  rivalAhead: (n, g) => `${n}dan ${g} reyting oldindasan`,
  rivalEven: (n) => `${n} bilan tengsan`,
  captainEyebrow: (n) => `Kapitan · ${n}`,
  you: 'Sen',
  missionsWeek: 'Vazifalar',
  missionCount: (d, t) => `${d}/${t}`,
  homeNext: (o, h) => (h ? `Keyingi o'yin: ${o} bilan uyda.` : `Keyingi o'yin: ${o} bilan mehmonda.`),
  homeNoMatch: 'Yangi mavsum seni kutmoqda.',
  apps: (n) => `${n} o'yin`,
  goals: (n) => `${n} gol`,
  assists: (n) => `${n} golli pas`,
  dreamPath: "Orzu yo'li",
  dreamNeed: (p) => `${p}-o'rin · ko'tarilish uchun 1–2-o'rin kerak`,
  dreamTop: (p) => `${p}-o'rin · maqsad — chempionlik`,
  mission: (d, t) => `Vazifa · ${d}/${t}`,
  about: 'Loyiha haqida',
  channel: 'Telegram kanal',
  instagram: 'Instagram',
  changeName: "Nikni o'zgartirish",
  langButton: "Tilni almashtirish",
  half: (n) => `${n}-bo'lim`,
  yourGame: "Sening o'yining",
  benchGame: 'Sen zaxiradasan',
  rating: 'Baho',
  shots: 'Zarba',
  important: 'Muhim',
  all: 'Hammasi',
  hidden: (n) => `${n} ta voqea yashirildi`,
  ratingLater: "o'yin oxirida",
  outcome: { W: "G'ALABA!", D: 'DURANG', L: "MAG'LUBIYAT" },
  matchStar: "O'yin yulduzi",
  matchRating: "o'yindagi baho",
  statLine: (g, a, c) => `${g} gol · ${a} golli pas · ${c} xavfli moment`,
  statsGrew: "Ko'rsatkichlar o'sdi",
  ratingMove: (a, b) => (a === b ? `Reyting ${b}` : `Reyting ${a} → ${b}`),
  tableTitle: 'Turnir jadvali',
  moved: (s, p) => (s > 0 ? `▲ ${s} pog'ona · ${p}-o'rin` : `▼ ${-s} pog'ona · ${p}-o'rin`),
  stayed: (p) => `${p}-o'rin`,
  nextWeek: 'Keyingi hafta',
  newLevel: (n) => `Daraja: ${n}`,
  benchedTitle: 'Zaxirada qolding',
  roundOf: (n) => `${n}-tur`,
  shareMatch: (n, h, a, b, w, r) => `${h} ${a}:${b} ${w}${r ? ` — ${n} ${r} baho oldi!` : ''} Futbolchi Pro ⚽`,
  almostPoint: (k, p) => `${k} keyingi ochkoga ${p}% yetdi.`,
  payHeader: 'Yangi karyera',
  payOnce: "bir marta",
  payStep1: (a) => `Kartaga ${a} o'tkaz`,
  payStep2: "To'lov chekini yukla",
  payStep3: 'Admin tasdiqlashini kut',
  payStep3Text: "Tasdiqlangach futbolching yaratiladi. Sahifani yopsang ham bo'ladi — qaytib kirganingda davom etadi.",
  payIncludes: (a) => `${a}ga nimalar kiradi`,
  payPerks: ['Yangi futbolchi', 'Akademiyadan 1-ligagacha', 'Hikoya va missiyalar'],
  payAsk: 'Savol bormi? Telegramda yoz',
  payReceiptOk: "Chek tanlandi — summa va karta raqami ko'rinsin",
};

const en: UiTexts = {
  nav: { week: 'Week', player: 'Player', table: 'Table', missions: 'Missions' },
  navLabel: 'Sections',
  level: (n) => `Level ${n}`,
  place: (n) => `${n}${n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'}`,
  vs: 'VS',
  nextMatch: (r, l) => `Next match · Round ${r} · ${l}`,
  nextMatchShort: (r) => `Next match · Round ${r}`,
  opponent: 'Opponent',
  form: 'Form',
  formNone: 'no games yet',
  days: 'Day 1 · Training → Day 2 · Match',
  stepTrain: 'Training',
  stepMatch: 'Match day',
  chooseOne: 'Pick one — those attributes grow.',
  fatigueShort: { down: 'Less tired', low: 'Tiring: low', mid: 'Tiring: medium', high: 'Tiring: high' },
  fatigueNow: 'Fatigue now',
  restChips: ['▼ Fatigue', 'No growth'],
  careerTitle: 'Career',
  colsShort: { p: 'P', gd: '+/−', pts: 'Pts' },
  zoneUp: 'Promotion zone',
  zoneDown: 'Relegation zone',
  statsTitle: 'Attributes · ★ key',
  rivalEyebrow: (n, p) => `Your rival · ${n}${p ? ` (${p})` : ''}`,
  rivalBehind: (n, g) => `${g} rating behind ${n}`,
  rivalAhead: (n, g) => `${g} rating ahead of ${n}`,
  rivalEven: (n) => `Level with ${n}`,
  captainEyebrow: (n) => `Captain · ${n}`,
  you: 'You',
  missionsWeek: 'Missions',
  missionCount: (d, t) => `${d}/${t}`,
  homeNext: (o, h) => (h ? `Next match: ${o} at home.` : `Next match: ${o} away.`),
  homeNoMatch: 'A new season is waiting for you.',
  apps: (n) => `${n} ${n === 1 ? 'game' : 'games'}`,
  goals: (n) => `${n} ${n === 1 ? 'goal' : 'goals'}`,
  assists: (n) => `${n} ${n === 1 ? 'assist' : 'assists'}`,
  dreamPath: 'Road to the top',
  dreamNeed: (p) => `${en.place(p)} · top 2 go up`,
  dreamTop: (p) => `${en.place(p)} · the goal is the title`,
  mission: (d, t) => `Mission · ${d}/${t}`,
  about: 'About the project',
  channel: 'Telegram channel',
  instagram: 'Instagram',
  changeName: 'Change nickname',
  langButton: 'Change language',
  half: (n) => (n === 1 ? '1st half' : '2nd half'),
  yourGame: 'Your game',
  benchGame: "You're on the bench",
  rating: 'Rating',
  shots: 'Shots',
  important: 'Key',
  all: 'All',
  hidden: (n) => `${n} ${n === 1 ? 'event' : 'events'} hidden`,
  ratingLater: 'at full time',
  outcome: { W: 'VICTORY!', D: 'DRAW', L: 'DEFEAT' },
  matchStar: 'Player of the match',
  matchRating: 'match rating',
  statLine: (g, a, c) => `${g} ${g === 1 ? 'goal' : 'goals'} · ${a} ${a === 1 ? 'assist' : 'assists'} · ${c} key ${c === 1 ? 'chance' : 'chances'}`,
  statsGrew: 'Attributes grew',
  ratingMove: (a, b) => (a === b ? `Rating ${b}` : `Rating ${a} → ${b}`),
  tableTitle: 'League table',
  moved: (s, p) => (s > 0 ? `▲ ${s} up · ${en.place(p)}` : `▼ ${-s} down · ${en.place(p)}`),
  stayed: (p) => en.place(p),
  nextWeek: 'Next week',
  newLevel: (n) => `Level ${n}`,
  benchedTitle: 'You stayed on the bench',
  roundOf: (n) => `Round ${n}`,
  shareMatch: (n, h, a, b, w, r) => `${h} ${a}:${b} ${w}${r ? ` — ${n} rated ${r}!` : ''} Futbolchi Pro ⚽`,
  almostPoint: (k, p) => `${k} is ${p}% of the way to its next point.`,
  payHeader: 'New career',
  payOnce: 'one time',
  payStep1: (a) => `Send ${a} to the card`,
  payStep2: 'Upload the receipt',
  payStep3: 'Wait for the admin',
  payStep3Text: 'Once confirmed, your player is created. You can close the page — it carries on when you come back.',
  payIncludes: (a) => `What ${a} gets you`,
  payPerks: ['A new player', 'From the academy to League 1', 'Story and missions'],
  payAsk: 'Questions? Write on Telegram',
  payReceiptOk: 'Receipt picked — the amount and card number should be visible',
};

const ru: UiTexts = {
  nav: { week: 'Неделя', player: 'Игрок', table: 'Таблица', missions: 'Миссии' },
  navLabel: 'Разделы',
  level: (n) => `Уровень ${n}`,
  place: (n) => `${n}-е место`,
  vs: 'VS',
  nextMatch: (r, l) => `Следующий матч · ${r}-й тур · ${l}`,
  nextMatchShort: (r) => `Следующий матч · ${r}-й тур`,
  opponent: 'Соперник',
  form: 'Форма',
  formNone: 'матчей ещё нет',
  days: 'День 1 · Тренировка → День 2 · Матч',
  stepTrain: 'Тренировка',
  stepMatch: 'День матча',
  chooseOne: 'Выбери одну — эти показатели вырастут.',
  fatigueShort: { down: 'Усталость спадёт', low: 'Усталость: мало', mid: 'Усталость: средне', high: 'Усталость: много' },
  fatigueNow: 'Усталость сейчас',
  restChips: ['▼ Усталость', 'Без роста'],
  careerTitle: 'Карьера',
  colsShort: { p: 'И', gd: '+/−', pts: 'О' },
  zoneUp: 'Зона повышения',
  zoneDown: 'Зона вылета',
  statsTitle: 'Показатели · ★ главные',
  rivalEyebrow: (n, p) => `Твой соперник · ${n}${p ? ` (${p})` : ''}`,
  rivalBehind: (n, g) => `Отстаёшь от ${n} на ${g} рейтинга`,
  rivalAhead: (n, g) => `Опережаешь ${n} на ${g} рейтинга`,
  rivalEven: (n) => `Наравне с ${n}`,
  captainEyebrow: (n) => `Капитан · ${n}`,
  you: 'Ты',
  missionsWeek: 'Миссии',
  missionCount: (d, t) => `${d}/${t}`,
  homeNext: (o, h) => (h ? `Следующий матч: ${o}, дома.` : `Следующий матч: ${o}, в гостях.`),
  homeNoMatch: 'Тебя ждёт новый сезон.',
  apps: (n) => `${n} ${plural(n, 'матч', 'матча', 'матчей')}`,
  goals: (n) => `${n} ${plural(n, 'гол', 'гола', 'голов')}`,
  assists: (n) => `${n} ${plural(n, 'передача', 'передачи', 'передач')}`,
  dreamPath: 'Путь к мечте',
  dreamNeed: (p) => `${p}-е место · для выхода нужно 1–2-е`,
  dreamTop: (p) => `${p}-е место · цель — чемпионство`,
  mission: (d, t) => `Миссия · ${d}/${t}`,
  about: 'О проекте',
  channel: 'Telegram-канал',
  instagram: 'Instagram',
  changeName: 'Сменить ник',
  langButton: 'Сменить язык',
  half: (n) => `${n}-й тайм`,
  yourGame: 'Твоя игра',
  benchGame: 'Ты в запасе',
  rating: 'Оценка',
  shots: 'Удары',
  important: 'Главное',
  all: 'Все',
  hidden: (n) => `Скрыто событий: ${n}`,
  ratingLater: 'после матча',
  outcome: { W: 'ПОБЕДА!', D: 'НИЧЬЯ', L: 'ПОРАЖЕНИЕ' },
  matchStar: 'Лучший игрок матча',
  matchRating: 'оценка за матч',
  statLine: (g, a, c) => `${g} ${plural(g, 'гол', 'гола', 'голов')} · ${a} ${plural(a, 'передача', 'передачи', 'передач')} · ${c} ${plural(c, 'опасный момент', 'опасных момента', 'опасных моментов')}`,
  statsGrew: 'Показатели выросли',
  ratingMove: (a, b) => (a === b ? `Рейтинг ${b}` : `Рейтинг ${a} → ${b}`),
  tableTitle: 'Турнирная таблица',
  moved: (s, p) => (s > 0 ? `▲ на ${s} · ${p}-е место` : `▼ на ${-s} · ${p}-е место`),
  stayed: (p) => `${p}-е место`,
  nextWeek: 'Следующая неделя',
  newLevel: (n) => `Уровень ${n}`,
  benchedTitle: 'Ты остался в запасе',
  roundOf: (n) => `${n}-й тур`,
  shareMatch: (n, h, a, b, w, r) => `${h} ${a}:${b} ${w}${r ? ` — ${n}: оценка ${r}!` : ''} Futbolchi Pro ⚽`,
  almostPoint: (k, p) => `${k}: до следующего очка — ${p}%.`,
  payHeader: 'Новая карьера',
  payOnce: 'один раз',
  payStep1: (a) => `Переведи ${a} на карту`,
  payStep2: 'Загрузи чек оплаты',
  payStep3: 'Жди подтверждения админа',
  payStep3Text: 'После подтверждения твой игрок будет создан. Страницу можно закрыть — продолжишь, когда вернёшься.',
  payIncludes: (a) => `Что входит в ${a}`,
  payPerks: ['Новый игрок', 'От академии до 1-й лиги', 'Сюжет и миссии'],
  payAsk: 'Есть вопрос? Напиши в Telegram',
  payReceiptOk: 'Чек выбран — сумма и номер карты должны быть видны',
};

function plural(n: number, one: string, few: string, many: string): string {
  const a = n % 10;
  const b = n % 100;
  if (a === 1 && b !== 11) return one;
  if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return few;
  return many;
}

const TEXTS: Record<Lang, UiTexts> = { uz, en, ru };
export const uiTexts = (): UiTexts => TEXTS[lang];
export { TEXTS as UI_TEXTS };
