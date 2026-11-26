/**
 * Texts of the season system (docs/SEASON.md): the calendar, the league
 * tables, the season-start banner, the winter window, the season-end banners
 * and transfer offers — Uzbek, English, Russian.
 */
import type { OfferBlock, OfferLevel, SeasonGoal, SeasonOutcome, SquadRole } from '@futbolchi/engine';
import { lang, type Lang } from './index';

export interface SeasonTexts {
  months: string[];
  /** "13/30-tur" */
  round: (n: number, total: number) => string;
  /** The week header: season, round and month. */
  seasonLine: (season: number, round: number, total: number, month: string) => string;
  cols: { pos: string; club: string; p: string; w: string; d: string; l: string; gd: string; pts: string };
  colTitles: { p: string; w: string; d: string; l: string; gd: string; pts: string };
  legend: { up: string; down: string; me: string };
  tabScorers: string;
  tabFixtures: string;
  /** Short league names for tabs. */
  leagueShort: Record<1 | 2 | 3 | 4, string>;
  /** Why another league's table is locked. */
  leagueLocked: (league: string) => string;
  scorersEmpty: string;
  scorerCols: { player: string; goals: string; assists: string; apps: string };
  nextMatch: string;
  // ---- season-start banner
  startEyebrow: string;
  startTitle: (n: number) => string;
  facts: {
    clubs: (n: number) => string;
    rounds: (n: number, home: number) => string;
    points: (win: number, draw: number) => string;
    up: (spots: number, next: string) => string;
    top: string;
    down: (spots: number, lower: string) => string;
    noDown: string;
    winter: (after: number) => string;
    calendar: (from: string, to: string) => string;
  };
  predicted: (place: number) => string;
  goalLabel: string;
  goals: Record<SeasonGoal, string>;
  favourite: (club: string) => string;
  teamStrength: (ovr: string) => string;
  last: (pos: number, league: string, outcome: SeasonOutcome) => string;
  yourRole: string;
  startButton: string;
  // ---- squad roles
  roles: Record<SquadRole, string>;
  roleHints: Record<SquadRole, string>;
  // ---- winter window
  winterEyebrow: string;
  winterTitle: string;
  winterText: (round: number) => string;
  place: (place: number, clubs: number) => string;
  record: (pts: number, w: number, d: number, l: number) => string;
  goalsFor: (gf: number, ga: number) => string;
  gapUp: (pts: number) => string;
  inZone: (lead: number) => string;
  safe: (pts: number) => string;
  danger: (pts: number) => string;
  firstHalf: string;
  roleUp: (from: string, to: string) => string;
  offersTitle: string;
  noOffers: string;
  noOffersHint: string;
  accept: string;
  stay: (club: string) => string;
  blocked: Record<OfferBlock, string>;
  level: Record<OfferLevel, string>;
  strength: (ovr: string) => string;
  leagueOf: (league: string) => string;
  continueSeason: string;
  // ---- season-end banners
  steps: { team: string; you: string; league: string; transfer: string };
  next: string;
  endEyebrow: (n: number) => string;
  finished: (pos: number) => string;
  champion: (league: string) => string;
  promotedTo: (league: string) => string;
  relegatedTo: (league: string) => string;
  stayedIn: (league: string) => string;
  pointsTotal: (pts: number) => string;
  yourSeason: string;
  stats: { apps: string; starts: string; goals: string; assists: string; avg: string; great: string; saves: string; cleanSheets: string; growth: string };
  rankLine: { goals: (n: number) => string; assists: (n: number) => string; rating: (n: number) => string };
  bestGame: (opp: string, rating: string) => string;
  movedLine: (from: string, to: string) => string;
  awardsTitle: string;
  topScorers: string;
  topAssists: string;
  bestRated: string;
  otherLeagues: string;
  championOf: (league: string) => string;
  wentUp: string;
  wentDown: string;
  summerTitle: string;
  summerText: string;
  summerNone: string;
  nextSeason: string;
  stayAt: (club: string) => string;
  moveTo: (club: string) => string;
}

const MONTHS_UZ = ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun', 'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr'];
const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MONTHS_RU = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];

const ruPl = (n: number, one: string, few: string, many: string) => {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b === 1) return one;
  if (b >= 2 && b <= 4) return few;
  return many;
};
const enOrd = (n: number) => {
  const a = n % 100;
  if (a >= 11 && a <= 13) return `${n}th`;
  return `${n}${['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
};

const uz: SeasonTexts = {
  months: MONTHS_UZ,
  round: (n, t) => `${n}/${t}-tur`,
  seasonLine: (s, r, t, m) => `${s}-mavsum · ${r}/${t}-tur · ${m}`,
  cols: { pos: '#', club: 'Klub', p: "O'", w: "G'", d: 'D', l: 'M', gd: 'TF', pts: 'O' },
  colTitles: { p: "O'yinlar", w: "G'alabalar", d: 'Duranglar', l: "Mag'lubiyatlar", gd: 'To\'plar farqi', pts: 'Ochkolar' },
  legend: { up: "Ko'tarilish", down: 'Quyi liga', me: 'Sizning jamoangiz' },
  tabScorers: "To'purarlar",
  tabFixtures: 'Taqvim',
  leagueShort: { 1: 'Elit', 2: '1-liga', 3: '2-liga', 4: 'Akademiya' },
  leagueLocked: (l) => `${l}: siz bu ligada o'ynamaysiz`,
  scorersEmpty: "Hali gollar yo'q.",
  scorerCols: { player: "O'yinchi", goals: 'Gol', assists: 'Pas', apps: "O'" },
  nextMatch: "Keyingi o'yin",
  startEyebrow: 'Yangi mavsum',
  startTitle: (n) => `${n}-mavsum boshlandi!`,
  facts: {
    clubs: (n) => `${n} ta jamoa`,
    rounds: (n, h) => `${n} tur: ${h} uyda, ${h} mehmonda`,
    points: (w, d) => `G'alaba — ${w} ochko, durang — ${d}, mag'lubiyat — 0`,
    up: (s, next) => `1–${s}-o'rinlar ${next}ga ko'tariladi`,
    top: "Eng kuchli liga: maqsad — chempionlik",
    down: (s, lower) => `Oxirgi ${s} jamoa ${lower}ga tushadi`,
    noDown: "Bu ligadan quyiga tushib ketilmaydi",
    winter: (a) => `${a}-turdan keyin qishki tanaffus va transfer oynasi`,
    calendar: (f, t) => `Mavsum: ${f} — ${t}`,
  },
  predicted: (p) => `Mutaxassislar bashorati: ${p}-o'rin`,
  goalLabel: 'Klub maqsadi',
  goals: { title: "Chempionlik", promotion: "Ko'tarilish uchun kurash (1–2-o'rin)", topHalf: "Kuchli sakkizlikka kirish", survive: "Ligada qolish" },
  favourite: (c) => `Favorit: ${c}`,
  teamStrength: (o) => `Jamoa kuchi: ${o}`,
  last: (p, l, o) => `O'tgan mavsum: ${l}, ${p}-o'rin${o === 'promoted' ? " — ko'tarildi" : o === 'relegated' ? ' — tushib ketdi' : ''}`,
  yourRole: 'Tarkibdagi rolingiz',
  startButton: 'Mavsumni boshlash →',
  roles: { key: 'Asosiy futbolchi', rotation: 'Rotatsiya', backup: 'Zaxira' },
  roleHints: {
    key: "Har o'yinda asosiy tarkibda",
    rotation: "O'yinlarning taxminan uchdan ikkisida asosiy tarkibda",
    backup: "Ko'pincha zaxirada: o'rin uchun kurashasiz",
  },
  winterEyebrow: 'Qishki tanaffus',
  winterTitle: '1-davra yakunlandi',
  winterText: (r) => `${r} tur o'ynaldi. Transfer oynasi ochiq: klublar sizni kuzatmoqda.`,
  place: (p, n) => `${p}-o'rin (${n} jamoadan)`,
  record: (pts, w, d, l) => `${pts} ochko · ${w}G' ${d}D ${l}M`,
  goalsFor: (f, a) => `To'plar: ${f}:${a}`,
  gapUp: (n) => `Ko'tarilish zonasigacha ${n} ochko`,
  inZone: (n) => (n > 0 ? `Ko'tarilish zonasida, ${n} ochko ustunlik bilan` : "Ko'tarilish zonasida"),
  safe: (n) => `Tushish zonasidan ${n} ochko yuqorida`,
  danger: (n) => (n > 0 ? `Tushish zonasida: xavfsiz joygacha ${n} ochko` : 'Tushish zonasi chegarasida'),
  firstHalf: 'Sizning 1-davrangiz',
  roleUp: (f, t) => `Murabbiy sizga ko'proq ishonmoqda: ${f} → ${t}`,
  offersTitle: 'Transfer takliflari',
  noOffers: "Bu safar taklif kelmadi.",
  noOffersHint: "Yaxshi o'ynang: yuqori reyting kuchli klublarning e'tiborini tortadi.",
  accept: "Taklifni qabul qilish",
  stay: (c) => `${c}da qolish`,
  blocked: {
    promotionRace: "Klubingiz rozi emas: jamoa ko'tarilish uchun kurashmoqda, siz kerak",
    rival: "Klubingiz rozi emas: o'z raqibiga futbolchi bermaydi",
  },
  level: { up: 'Kuchliroq klub', same: 'Teng klub', down: 'Kuchsizroq klub' },
  strength: (o) => `Kuchi ${o}`,
  leagueOf: (l) => l,
  continueSeason: "Mavsumni davom ettirish →",
  steps: { team: 'Jamoa', you: 'Siz', league: 'Liga', transfer: 'Transfer' },
  next: 'Keyingisi →',
  endEyebrow: (n) => `${n}-mavsum yakunlandi`,
  finished: (p) => `Jamoangiz ${p}-o'rinni egalladi!`,
  champion: (l) => `${l} chempioni!`,
  promotedTo: (l) => `${l}ga ko'tarildi!`,
  relegatedTo: (l) => `${l}ga tushib ketdi`,
  stayedIn: (l) => `${l}da qoladi`,
  pointsTotal: (p) => `${p} ochko`,
  yourSeason: 'Sizning mavsumingiz',
  stats: { apps: "O'yinlar", starts: 'Asosiy tarkibda', goals: 'Gollar', assists: 'Golli paslar', avg: "O'rtacha reyting", great: "8.0+ o'yinlar", saves: 'Seyvlar', cleanSheets: 'Quruq o\'yinlar', growth: "Reyting o'sishi" },
  rankLine: {
    goals: (n) => (n === 1 ? "🥇 Liganing eng yaxshi to'purari!" : `Gollar bo'yicha ligada ${n}-o'rin`),
    assists: (n) => (n === 1 ? '🥇 Eng ko\'p golli pas!' : `Golli paslar bo'yicha ${n}-o'rin`),
    rating: (n) => (n === 1 ? '🥇 Liganing eng yaxshi o\'yinchisi (reyting)!' : `O'rtacha reyting bo'yicha ${n}-o'rin`),
  },
  bestGame: (o, r) => `Eng yaxshi o'yin: ${o} bilan, reyting ${r}`,
  movedLine: (f, t) => `Qishda ${f} → ${t}`,
  awardsTitle: 'Liga mukofotlari',
  topScorers: "To'purarlar",
  topAssists: 'Golli paslar',
  bestRated: 'Eng yuqori reyting',
  otherLeagues: 'Barcha ligalar',
  championOf: (l) => `${l} chempioni`,
  wentUp: "Ko'tarildi",
  wentDown: 'Tushdi',
  summerTitle: 'Yozgi transfer oynasi',
  summerText: "Mavsumdagi o'yiningizga qarab klublar taklif yubordi. Tanlov sizda.",
  summerNone: "Bu yoz taklif kelmadi. Keyingi mavsumda yanada yaxshiroq o'ynang!",
  nextSeason: 'Keyingi mavsum →',
  stayAt: (c) => `${c}da qolish →`,
  moveTo: (c) => `${c}ga o'tish`,
};

const en: SeasonTexts = {
  months: MONTHS_EN,
  round: (n, t) => `Round ${n}/${t}`,
  seasonLine: (s, r, t, m) => `Season ${s} · Round ${r}/${t} · ${m}`,
  cols: { pos: '#', club: 'Club', p: 'P', w: 'W', d: 'D', l: 'L', gd: 'GD', pts: 'Pts' },
  colTitles: { p: 'Played', w: 'Won', d: 'Drawn', l: 'Lost', gd: 'Goal difference', pts: 'Points' },
  legend: { up: 'Promotion', down: 'Relegation', me: 'Your team' },
  tabScorers: 'Top scorers',
  tabFixtures: 'Fixtures',
  leagueShort: { 1: 'Elite', 2: 'League 1', 3: 'League 2', 4: 'Academy' },
  leagueLocked: (l) => `${l}: you don't play in this league`,
  scorersEmpty: 'No goals yet.',
  scorerCols: { player: 'Player', goals: 'G', assists: 'A', apps: 'P' },
  nextMatch: 'Next match',
  startEyebrow: 'New season',
  startTitle: (n) => `Season ${n} kicks off!`,
  facts: {
    clubs: (n) => `${n} clubs`,
    rounds: (n, h) => `${n} rounds: ${h} at home, ${h} away`,
    points: (w, d) => `Win — ${w} points, draw — ${d}, loss — 0`,
    up: (s, next) => `Places 1–${s} go up to the ${next}`,
    top: 'The top league: the goal is the title',
    down: (s, lower) => `The bottom ${s} drop to the ${lower}`,
    noDown: 'Nobody goes down from this league',
    winter: (a) => `Winter break and transfer window after round ${a}`,
    calendar: (f, t) => `Season: ${f} — ${t}`,
  },
  predicted: (p) => `Experts' prediction: ${enOrd(p)}`,
  goalLabel: "Club's aim",
  goals: { title: 'Win the title', promotion: 'Fight for promotion (top 2)', topHalf: 'Finish in the top eight', survive: 'Stay in the league' },
  favourite: (c) => `Favourite: ${c}`,
  teamStrength: (o) => `Team strength: ${o}`,
  last: (p, l, o) => `Last season: ${l}, ${enOrd(p)}${o === 'promoted' ? ' — promoted' : o === 'relegated' ? ' — relegated' : ''}`,
  yourRole: 'Your role in the squad',
  startButton: 'Start the season →',
  roles: { key: 'Key player', rotation: 'Rotation', backup: 'Backup' },
  roleHints: {
    key: 'Starts every match',
    rotation: 'Starts about two matches in three',
    backup: 'Mostly on the bench: fight for your place',
  },
  winterEyebrow: 'Winter break',
  winterTitle: 'The first half is over',
  winterText: (r) => `${r} rounds played. The transfer window is open: clubs are watching you.`,
  place: (p, n) => `${enOrd(p)} of ${n}`,
  record: (pts, w, d, l) => `${pts} pts · ${w}W ${d}D ${l}L`,
  goalsFor: (f, a) => `Goals: ${f}:${a}`,
  gapUp: (n) => `${n} ${n === 1 ? 'point' : 'points'} from the promotion places`,
  inZone: (n) => (n > 0 ? `In the promotion places, ${n} ${n === 1 ? 'point' : 'points'} clear` : 'In the promotion places'),
  safe: (n) => `${n} ${n === 1 ? 'point' : 'points'} above the drop zone`,
  danger: (n) => (n > 0 ? `In the drop zone: ${n} ${n === 1 ? 'point' : 'points'} from safety` : 'On the edge of the drop zone'),
  firstHalf: 'Your first half',
  roleUp: (f, t) => `The coach trusts you more: ${f} → ${t}`,
  offersTitle: 'Transfer offers',
  noOffers: 'No offers this time.',
  noOffersHint: 'Play well: high ratings catch the eye of stronger clubs.',
  accept: 'Accept the offer',
  stay: (c) => `Stay at ${c}`,
  blocked: {
    promotionRace: "Your club says no: the team is fighting for promotion and needs you",
    rival: "Your club says no: it won't sell to a league rival",
  },
  level: { up: 'Stronger club', same: 'Similar club', down: 'Weaker club' },
  strength: (o) => `Strength ${o}`,
  leagueOf: (l) => l,
  continueSeason: 'Continue the season →',
  steps: { team: 'Team', you: 'You', league: 'League', transfer: 'Transfers' },
  next: 'Next →',
  endEyebrow: (n) => `Season ${n} is over`,
  finished: (p) => `Your team finished ${enOrd(p)}!`,
  champion: (l) => `${l} champions!`,
  promotedTo: (l) => `Promoted to the ${l}!`,
  relegatedTo: (l) => `Relegated to the ${l}`,
  stayedIn: (l) => `Staying in the ${l}`,
  pointsTotal: (p) => `${p} points`,
  yourSeason: 'Your season',
  stats: { apps: 'Matches', starts: 'Starts', goals: 'Goals', assists: 'Assists', avg: 'Avg rating', great: '8.0+ games', saves: 'Saves', cleanSheets: 'Clean sheets', growth: 'Rating growth' },
  rankLine: {
    goals: (n) => (n === 1 ? "🥇 The league's top scorer!" : `${enOrd(n)} in the league for goals`),
    assists: (n) => (n === 1 ? '🥇 Most assists in the league!' : `${enOrd(n)} for assists`),
    rating: (n) => (n === 1 ? "🥇 The league's best player (rating)!" : `${enOrd(n)} for average rating`),
  },
  bestGame: (o, r) => `Best game: against ${o}, rated ${r}`,
  movedLine: (f, t) => `Winter move: ${f} → ${t}`,
  awardsTitle: 'League awards',
  topScorers: 'Top scorers',
  topAssists: 'Assists',
  bestRated: 'Best average rating',
  otherLeagues: 'All leagues',
  championOf: (l) => `${l} champions`,
  wentUp: 'Promoted',
  wentDown: 'Relegated',
  summerTitle: 'Summer transfer window',
  summerText: 'Clubs made offers based on your season. The choice is yours.',
  summerNone: 'No offers this summer. Play even better next season!',
  nextSeason: 'Next season →',
  stayAt: (c) => `Stay at ${c} →`,
  moveTo: (c) => `Move to ${c}`,
};

const ru: SeasonTexts = {
  months: MONTHS_RU,
  round: (n, t) => `Тур ${n}/${t}`,
  seasonLine: (s, r, t, m) => `Сезон ${s} · тур ${r}/${t} · ${m}`,
  cols: { pos: '#', club: 'Клуб', p: 'И', w: 'В', d: 'Н', l: 'П', gd: 'РМ', pts: 'О' },
  colTitles: { p: 'Игры', w: 'Победы', d: 'Ничьи', l: 'Поражения', gd: 'Разница мячей', pts: 'Очки' },
  legend: { up: 'Повышение', down: 'Вылет', me: 'Ваша команда' },
  tabScorers: 'Бомбардиры',
  tabFixtures: 'Календарь',
  leagueShort: { 1: 'Элита', 2: '1-я лига', 3: '2-я лига', 4: 'Академия' },
  leagueLocked: (l) => `${l}: вы не играете в этой лиге`,
  scorersEmpty: 'Голов пока нет.',
  scorerCols: { player: 'Игрок', goals: 'Г', assists: 'П', apps: 'И' },
  nextMatch: 'Следующий матч',
  startEyebrow: 'Новый сезон',
  startTitle: (n) => `Сезон ${n} начался!`,
  facts: {
    clubs: (n) => `${n} ${ruPl(n, 'команда', 'команды', 'команд')}`,
    rounds: (n, h) => `${n} туров: ${h} дома, ${h} в гостях`,
    points: (w, d) => `Победа — ${w} очка, ничья — ${d}, поражение — 0`,
    up: (s, next) => `Места 1–${s} выходят в «${next}»`,
    top: 'Высшая лига: цель — чемпионство',
    down: (s, lower) => `${s} последние команды вылетают в «${lower}»`,
    noDown: 'Из этой лиги никто не вылетает',
    winter: (a) => `После ${a}-го тура — зимний перерыв и трансферное окно`,
    calendar: (f, t) => `Сезон: ${f.toLowerCase()} — ${t.toLowerCase()}`,
  },
  predicted: (p) => `Прогноз экспертов: ${p}-е место`,
  goalLabel: 'Цель клуба',
  goals: { title: 'Чемпионство', promotion: 'Борьба за повышение (1–2-е место)', topHalf: 'Попасть в первую восьмёрку', survive: 'Сохранить место в лиге' },
  favourite: (c) => `Фаворит: ${c}`,
  teamStrength: (o) => `Сила команды: ${o}`,
  last: (p, l, o) => `Прошлый сезон: ${l}, ${p}-е место${o === 'promoted' ? ' — повышение' : o === 'relegated' ? ' — вылет' : ''}`,
  yourRole: 'Ваша роль в составе',
  startButton: 'Начать сезон →',
  roles: { key: 'Ключевой игрок', rotation: 'Ротация', backup: 'Запасной' },
  roleHints: {
    key: 'Играет в старте каждый матч',
    rotation: 'В старте примерно в двух матчах из трёх',
    backup: 'Чаще на скамейке: боритесь за место',
  },
  winterEyebrow: 'Зимний перерыв',
  winterTitle: 'Первый круг завершён',
  winterText: (r) => `Сыграно туров: ${r}. Трансферное окно открыто: клубы следят за вами.`,
  place: (p, n) => `${p}-е место из ${n}`,
  record: (pts, w, d, l) => `${pts} ${ruPl(pts, 'очко', 'очка', 'очков')} · ${w}В ${d}Н ${l}П`,
  goalsFor: (f, a) => `Мячи: ${f}:${a}`,
  gapUp: (n) => `До зоны повышения ${n} ${ruPl(n, 'очко', 'очка', 'очков')}`,
  inZone: (n) => (n > 0 ? `В зоне повышения, отрыв ${n} ${ruPl(n, 'очко', 'очка', 'очков')}` : 'В зоне повышения'),
  safe: (n) => `На ${n} ${ruPl(n, 'очко', 'очка', 'очков')} выше зоны вылета`,
  danger: (n) => (n > 0 ? `В зоне вылета: до спасения ${n} ${ruPl(n, 'очко', 'очка', 'очков')}` : 'На границе зоны вылета'),
  firstHalf: 'Ваш первый круг',
  roleUp: (f, t) => `Тренер доверяет вам больше: ${f} → ${t}`,
  offersTitle: 'Трансферные предложения',
  noOffers: 'В этот раз предложений нет.',
  noOffersHint: 'Играйте хорошо: высокие оценки привлекают сильные клубы.',
  accept: 'Принять предложение',
  stay: (c) => `Остаться в «${c}»`,
  blocked: {
    promotionRace: 'Клуб против: команда борется за повышение, вы нужны',
    rival: 'Клуб против: игроков сопернику по лиге не продаёт',
  },
  level: { up: 'Клуб сильнее', same: 'Клуб того же уровня', down: 'Клуб слабее' },
  strength: (o) => `Сила ${o}`,
  leagueOf: (l) => l,
  continueSeason: 'Продолжить сезон →',
  steps: { team: 'Команда', you: 'Вы', league: 'Лига', transfer: 'Трансферы' },
  next: 'Дальше →',
  endEyebrow: (n) => `Сезон ${n} завершён`,
  finished: (p) => `Ваша команда заняла ${p}-е место!`,
  champion: (l) => `Чемпион: ${l}!`,
  promotedTo: (l) => `Повышение: «${l}»!`,
  relegatedTo: (l) => `Вылет: «${l}»`,
  stayedIn: (l) => `Остаётся: «${l}»`,
  pointsTotal: (p) => `${p} ${ruPl(p, 'очко', 'очка', 'очков')}`,
  yourSeason: 'Ваш сезон',
  stats: { apps: 'Матчи', starts: 'В старте', goals: 'Голы', assists: 'Передачи', avg: 'Средняя оценка', great: 'Матчи 8.0+', saves: 'Сейвы', cleanSheets: 'Сухие матчи', growth: 'Рост рейтинга' },
  rankLine: {
    goals: (n) => (n === 1 ? '🥇 Лучший бомбардир лиги!' : `${n}-е место в лиге по голам`),
    assists: (n) => (n === 1 ? '🥇 Больше всех голевых передач!' : `${n}-е место по передачам`),
    rating: (n) => (n === 1 ? '🥇 Лучший игрок лиги (по оценкам)!' : `${n}-е место по средней оценке`),
  },
  bestGame: (o, r) => `Лучший матч: против «${o}», оценка ${r}`,
  movedLine: (f, t) => `Зимой: ${f} → ${t}`,
  awardsTitle: 'Награды лиги',
  topScorers: 'Бомбардиры',
  topAssists: 'Голевые передачи',
  bestRated: 'Лучшая средняя оценка',
  otherLeagues: 'Все лиги',
  championOf: (l) => `Чемпион: ${l}`,
  wentUp: 'Повышение',
  wentDown: 'Вылет',
  summerTitle: 'Летнее трансферное окно',
  summerText: 'Клубы сделали предложения по итогам вашего сезона. Выбор за вами.',
  summerNone: 'Этим летом предложений нет. Играйте ещё лучше в следующем сезоне!',
  nextSeason: 'Следующий сезон →',
  stayAt: (c) => `Остаться в «${c}» →`,
  moveTo: (c) => `Перейти в «${c}»`,
};

const TEXTS: Record<Lang, SeasonTexts> = { uz, en, ru };
export const seasonTexts = (): SeasonTexts => TEXTS[lang];
export { TEXTS as SEASON_TEXTS };
