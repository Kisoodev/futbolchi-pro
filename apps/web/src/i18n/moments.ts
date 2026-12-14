/**
 * Decision moments in the live match: the question, the choices and what
 * came of them (uz, en, ru).
 */
import type { DuelPick, MomentResult, ShotAim } from '@futbolchi/engine';
import { lang, type Lang } from './index';

export interface MomentTexts {
  duelTitle: string;
  duelText: (defender: string) => string;
  duel: Record<DuelPick, { label: string; hint: string }>;
  shotTitle: string;
  shotText: (keeper: string) => string;
  aim: Record<ShotAim, string>;
  /** Success chance in words. */
  risk: { safe: string; mid: string; risky: string };
  stats: { dribble: string; passing: string; shooting: string };
  /** The feed line of a moment. */
  result: (name: string, pick: DuelPick | ShotAim | undefined, result: MomentResult | undefined) => string;
  icon: string;
  /** The big word over the scene once it has played. */
  caption: Record<'beat' | 'lost' | 'fouled' | 'passed' | 'cut' | 'goal' | 'saved' | 'wide' | 'blocked', string>;
}

const uz: MomentTexts = {
  caption: { beat: "ALDAB O'TDING!", passed: 'ANIQ PAS!', goal: 'GOL!', fouled: 'FOL!', lost: "TO'PNI BOY BERDING", cut: "PAS TO'SILDI", saved: 'QAYTARDI!', wide: 'YONGA KETDI', blocked: "TO'SIB QOLISHDI" },
  duelTitle: 'Nima qilasan?',
  duelText: (d) => `To'p senda. Oldingda — ${d}`,
  duel: {
    dribble: { label: "Aldab o'tish", hint: 'Dribling' },
    pass: { label: 'Sherikka pas', hint: 'Oldinga' },
    back: { label: 'Orqaga pas', hint: 'Himoyachilarga' },
  },
  shotTitle: 'Qayerga tepasan?',
  shotText: (k) => `Burchakka tepish qiyinroq, lekin darvozabon adashsa — gol! Darvozada: ${k}`,
  aim: { left: 'Chapga', centre: "O'rtaga", right: "O'ngga" },
  risk: { safe: 'Xavfsiz', mid: "O'rtacha", risky: 'Xavfli' },
  stats: { dribble: 'Dribling', passing: 'Pas', shooting: 'Zarba' },
  result: (n, p, r) => {
    if (r === 'beat') return `${n} himoyachini aldab o'tdi!`;
    if (r === 'fouled') return `${n}ni qoida buzib to'xtatishdi`;
    if (r === 'lost') return `${n} to'pni boy berdi`;
    if (r === 'passed') return p === 'back' ? `${n} orqaga xavfsiz pas berdi` : `${n} sherigiga aniq pas berdi`;
    if (r === 'cut') return `${n}ning pasini to'sib qolishdi`;
    if (r === 'blocked') return `${n}ning zarbasini to'sib qolishdi`;
    if (r === 'wide') return `${n} darvozadan yonga tepdi`;
    return `${n}ning qarori`;
  },
  icon: '🎯',
};

const en: MomentTexts = {
  caption: { beat: 'SKINNED HIM!', passed: 'GREAT PASS!', goal: 'GOAL!', fouled: 'FOUL!', lost: 'BALL LOST', cut: 'PASS CUT OUT', saved: 'SAVED!', wide: 'WIDE', blocked: 'BLOCKED' },
  duelTitle: 'What will you do?',
  duelText: (d) => `The ball is yours. In front of you: ${d}`,
  duel: {
    dribble: { label: 'Take him on', hint: 'Dribble' },
    pass: { label: 'Pass forward', hint: 'To a teammate' },
    back: { label: 'Play it back', hint: 'To the defence' },
  },
  shotTitle: 'Where do you shoot?',
  shotText: (k) => `A corner is harder to hit, but if the keeper goes the wrong way — goal! In goal: ${k}`,
  aim: { left: 'Left', centre: 'Middle', right: 'Right' },
  risk: { safe: 'Safe', mid: 'Even', risky: 'Risky' },
  stats: { dribble: 'Dribbling', passing: 'Passing', shooting: 'Shooting' },
  result: (n, p, r) => {
    if (r === 'beat') return `${n} beats the defender!`;
    if (r === 'fouled') return `${n} is fouled`;
    if (r === 'lost') return `${n} loses the ball`;
    if (r === 'passed') return p === 'back' ? `${n} plays it safely back` : `${n} finds a teammate`;
    if (r === 'cut') return `${n}'s pass is cut out`;
    if (r === 'blocked') return `${n}'s shot is blocked`;
    if (r === 'wide') return `${n} shoots wide`;
    return `${n}'s call`;
  },
  icon: '🎯',
};

const ru: MomentTexts = {
  caption: { beat: 'ОБЫГРАЛ!', passed: 'ТОЧНЫЙ ПАС!', goal: 'ГОЛ!', fouled: 'ФОЛ!', lost: 'ПОТЕРЯ МЯЧА', cut: 'ПАС ПЕРЕХВАЧЕН', saved: 'ВРАТАРЬ ОТБИЛ!', wide: 'МИМО', blocked: 'ЗАБЛОКИРОВАН' },
  duelTitle: 'Что будешь делать?',
  duelText: (d) => `Мяч у тебя. Перед тобой — ${d}`,
  duel: {
    dribble: { label: 'Обыграть', hint: 'Дриблинг' },
    pass: { label: 'Пас партнёру', hint: 'Вперёд' },
    back: { label: 'Пас назад', hint: 'Защитникам' },
  },
  shotTitle: 'Куда бьёшь?',
  shotText: (k) => `В угол попасть сложнее, но если вратарь ошибётся — гол! В воротах: ${k}`,
  aim: { left: 'Влево', centre: 'По центру', right: 'Вправо' },
  risk: { safe: 'Надёжно', mid: 'Средне', risky: 'Рискованно' },
  stats: { dribble: 'Дриблинг', passing: 'Пас', shooting: 'Удар' },
  result: (n, p, r) => {
    if (r === 'beat') return `${n} обыгрывает защитника!`;
    if (r === 'fouled') return `${n} фолят`;
    if (r === 'lost') return `${n} теряет мяч`;
    if (r === 'passed') return p === 'back' ? `${n} надёжно отдаёт назад` : `${n} находит партнёра`;
    if (r === 'cut') return `Пас ${n} перехвачен`;
    if (r === 'blocked') return `Удар ${n} заблокирован`;
    if (r === 'wide') return `${n} бьёт мимо`;
    return `Решение: ${n}`;
  },
  icon: '🎯',
};

const TEXTS: Record<Lang, MomentTexts> = { uz, en, ru };
export const momentTexts = (): MomentTexts => TEXTS[lang];
