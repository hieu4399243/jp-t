import { useSyncExternalStore } from 'react';
import type { Analysis, GrammarSection, Kanji, Level, Word } from '../data/types';

/**
 * Lộ trình học: chia toàn bộ nội dung một cấp (từ vựng, chữ Hán, ngữ pháp, bài phân tích) ra số ngày người học chọn.
 * Cứ 7 ngày có một ngày ôn, ngày cuối là ngày tổng ôn.
 * Chỉ lưu số ngày, ngày bắt đầu và các ngày đã xong; nội dung từng ngày tính lại từ dữ liệu của cấp.
 */

export const PLAN_MIN_DAYS = 7;
export const PLAN_MAX_DAYS = 180;
const REVIEW_EVERY = 7;

export type DayKind = 'study' | 'review' | 'final';

export interface DayPlan {
  day: number;
  kind: DayKind;
  /** Ngày học: nội dung mới. Ngày ôn: toàn bộ nội dung của các ngày được ôn. */
  words: Word[];
  kanji: Kanji[];
  grammar: GrammarSection[];
  analyses: Analysis[];
  /** Ngày ôn: các ngày học được ôn lại. */
  covers: number[];
  /** Thời gian học ước tính, phút */
  minutes: number;
}

export const planPresets: { days: number; label: string; recommended?: boolean }[] = [
  { days: 14, label: 'Cấp tốc' },
  { days: 30, label: 'Tăng tốc' },
  { days: 60, label: 'Vừa sức', recommended: true },
  { days: 90, label: 'Thong thả' },
];

/**
 * Thứ tự học hợp với người mới hơn thứ tự trong sách (sách xếp động từ trước, trợ từ sau):
 * câu danh từ và trợ từ cơ bản trước, rồi thể ます, thể て... Bài phân tích xếp theo ngữ pháp nó cần.
 * Mục không có trong danh sách giữ thứ tự sách, xếp sau cùng.
 */
export const curated: Record<string, { grammar: string[]; analyses: string[] }> = {
  n5: {
    grammar: [
      'danh-tu',
      'tro-tu-wa',
      'tro-tu-no',
      'tro-tu-mo',
      'tinh-tu',
      'tro-tu-ga',
      'nhom-dong-tu',
      'the-masu',
      'tro-tu-wo',
      'tro-tu-ni',
      'tro-tu-e',
      'tro-tu-de',
      'tro-tu-to',
      'tro-tu-kara',
      'tro-tu-made',
      'the-te',
      'the-nai',
      'the-tu-dien',
      'the-ta',
      'ngu-phap-khac',
      'the-y-chi',
      'the-kha-nang',
      'the-dieu-kien',
    ],
    analyses: [
      'phan-biet-wa-ga',
      'phan-biet-ni-e',
      'phan-biet-to-ni',
      'phan-biet-de-kara-tsukuru',
      'phan-biet-dake-shika',
      'phan-biet-tokui-jouzu',
      'phan-biet-te-tekara',
      'phan-biet-ageru-kureru',
      'phan-biet-tara-atode',
      'phan-biet-kha-nang',
    ],
  },
};

function ordered<T extends { id: string }>(items: T[], order: string[] | undefined): T[] {
  if (!order) return items;
  const rank = (x: T) => {
    const i = order.indexOf(x.id);
    return i < 0 ? order.length : i;
  };
  return [...items].sort((a, b) => rank(a) - rank(b));
}

/** Cấp có từ vựng, chữ Hán, ngữ pháp để lập lộ trình (chặng Cơ bản thì không). */
export function planAvailable(level: Level): boolean {
  return level.grammarSections.length > 0 || level.kanji.length > 0;
}

export function clampDays(days: number): number {
  if (!Number.isFinite(days)) return 30;
  return Math.min(PLAN_MAX_DAYS, Math.max(PLAN_MIN_DAYS, Math.round(days)));
}

/** Ngày ôn: mỗi ngày thứ 7 và ngày cuối. */
export function isReviewDay(day: number, days: number): boolean {
  return day === days || day % REVIEW_EVERY === 0;
}

/** Chia `items` thành `slots` phần liên tiếp, lệch nhau nhiều nhất một phần tử, giữ thứ tự. */
export function spread<T>(items: T[], slots: number): T[][] {
  return Array.from({ length: slots }, (_, i) => items.slice(Math.floor((i * items.length) / slots), Math.floor(((i + 1) * items.length) / slots)));
}

/**
 * Từ vựng chia thành các dòng chạy song song: mỗi bộ từ loại (danh từ, động từ nhóm 1...) là một dòng,
 * các bộ theo bài, theo chủ đề, số đếm, thời gian nối thành một dòng (để từ cùng bài, cùng chủ đề học cùng ngày).
 * Ngày nào cũng lấy một phần của mọi dòng, nên ngày nào cũng có danh từ, động từ, tính từ.
 */
function wordStreams(level: Level): Word[][] {
  const themes = (['bai-hoc', 'chu-de', 'so-dem', 'thoi-gian'] as const).flatMap((part) =>
    level.vocabSets.filter((s) => s.part === part).flatMap((s) => s.words),
  );
  const byType = level.vocabSets.filter((s) => s.part === 'tu-loai').map((s) => s.words);
  return [themes, ...byType].filter((s) => s.length > 0);
}

/** Phút ước tính: từ mới ~0,8 phút (đọc, flashcard, trắc nghiệm), chữ Hán ~2,5 phút, bài ngữ pháp 10 phút + 3 phút mỗi mẫu. */
function studyMinutes(d: Pick<DayPlan, 'words' | 'kanji' | 'grammar' | 'analyses'>): number {
  const m = d.words.length * 0.8 + d.kanji.length * 2.5 + d.grammar.reduce((n, s) => n + 10 + 3 * s.patterns.length, 0) + d.analyses.length * 10;
  return roundMinutes(m);
}

function roundMinutes(m: number): number {
  return Math.max(10, Math.round(m / 5) * 5);
}

export function buildPlan(level: Level, days: number): DayPlan[] {
  const total = clampDays(days);
  const studyDays: number[] = [];
  for (let d = 1; d <= total; d++) if (!isReviewDay(d, total)) studyDays.push(d);
  const n = studyDays.length;
  const order = curated[level.id];

  const words = wordStreams(level).map((s) => spread(s, n));
  const kanji = spread(
    [...level.kanji].sort((a, b) => a.no - b.no),
    n,
  );
  // Ngữ pháp xong trước vài ngày, để cuối lộ trình còn chỗ cho bài phân tích (cần biết ngữ pháp trước).
  const grammar = spread(ordered(level.grammarSections, order?.grammar), Math.max(1, Math.ceil(n * 0.9)));
  const analysisFrom = Math.floor(n * 0.35);
  const analyses = spread(ordered(level.analyses, order?.analyses), n - analysisFrom);

  const plan: DayPlan[] = [];
  let week: number[] = [];
  let i = 0;
  for (let day = 1; day <= total; day++) {
    if (!isReviewDay(day, total)) {
      const d: DayPlan = {
        day,
        kind: 'study',
        words: words.flatMap((s) => s[i]),
        kanji: kanji[i],
        grammar: grammar[i] ?? [],
        analyses: i >= analysisFrom ? analyses[i - analysisFrom] : [],
        covers: [],
        minutes: 0,
      };
      d.minutes = studyMinutes(d);
      plan.push(d);
      week.push(day);
      i++;
      continue;
    }
    const kind: DayKind = day === total ? 'final' : 'review';
    const covers = kind === 'final' ? studyDays : week;
    const covered = plan.filter((p) => covers.includes(p.day));
    const avg = covered.reduce((s, p) => s + p.minutes, 0) / Math.max(1, covered.length);
    plan.push({
      day,
      kind,
      words: covered.flatMap((p) => p.words),
      kanji: covered.flatMap((p) => p.kanji),
      grammar: covered.flatMap((p) => p.grammar),
      analyses: covered.flatMap((p) => p.analyses),
      covers,
      minutes: roundMinutes(avg * 0.7),
    });
    week = [];
  }
  return plan;
}

export interface PlanSummary {
  days: number;
  studyDays: number;
  reviewDays: number;
  /** Trung bình mỗi ngày học */
  words: number;
  kanji: number;
  /** Số bài ngữ pháp và phân tích cả lộ trình */
  lessons: number;
  minutes: number;
}

export function summarize(plan: DayPlan[]): PlanSummary {
  const study = plan.filter((d) => d.kind === 'study');
  const n = Math.max(1, study.length);
  const sum = (f: (d: DayPlan) => number) => study.reduce((s, d) => s + f(d), 0);
  return {
    days: plan.length,
    studyDays: study.length,
    reviewDays: plan.length - study.length,
    words: Math.round(sum((d) => d.words.length) / n),
    kanji: Math.round(sum((d) => d.kanji.length) / n),
    lessons: sum((d) => d.grammar.length + d.analyses.length),
    minutes: roundMinutes(sum((d) => d.minutes) / n),
  };
}

export interface Intensity {
  label: string;
  tone: 'ok' | 'warn' | 'bad';
  advice: string;
}

/** Lời khuyên theo thời gian học mỗi ngày (số phút đã hiện bên cạnh, nên lời khuyên không nhắc lại). */
export function intensityOf(minutes: number): Intensity {
  if (minutes > 120)
    return {
      label: 'Rất nặng',
      tone: 'bad',
      advice: 'Chỉ hợp khi bạn đã học qua và cần ôn gấp trước kỳ thi. Người mới bắt đầu nên chọn nhiều ngày hơn.',
    };
  if (minutes > 75) return { label: 'Khá nặng', tone: 'warn', advice: 'Nên chia hai buổi: sáng học từ mới, tối làm trắc nghiệm và ôn chữ Hán.' };
  if (minutes > 35) return { label: 'Vừa sức', tone: 'ok', advice: 'Hợp với người vừa đi học hoặc đi làm, học đều mỗi ngày là kịp.' };
  return { label: 'Nhẹ nhàng', tone: 'ok', advice: 'Dễ duy trì lâu dài. Hôm nào rảnh có thể học gộp hai ngày.' };
}

/** Các mục của một ngày, ví dụ ["45 từ", "7 chữ Hán", "Trợ từ は"]. */
export function dayItems(d: DayPlan): string[] {
  if (d.kind !== 'study') return [d.kind === 'final' ? 'Tổng ôn' : `Ôn ${rangeLabel(d.covers)}`];
  return [
    d.words.length > 0 ? `${d.words.length} từ` : '',
    d.kanji.length > 0 ? `${d.kanji.length} chữ Hán` : '',
    ...d.grammar.map((g) => g.title),
    ...d.analyses.map(() => 'Phân tích'),
  ].filter(Boolean);
}

/** "ngày 1–6" */
export function rangeLabel(days: number[]): string {
  if (days.length === 0) return '';
  if (days.length === 1) return `ngày ${days[0]}`;
  return `ngày ${days[0]}–${days[days.length - 1]}`;
}

// ─── Ngày tháng (theo giờ máy, dạng YYYY-MM-DD) ─────────────────────────────

const ISO = /^\d{4}-\d{2}-\d{2}$/;

export function todayISO(now = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

function utc(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

export function addDays(iso: string, n: number): string {
  return new Date(utc(iso) + n * 86_400_000).toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((utc(to) - utc(from)) / 86_400_000);
}

const weekdays = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

/** "T5, 14/12" */
export function formatDate(iso: string, withWeekday = true): string {
  const date = new Date(utc(iso));
  const dm = `${String(date.getUTCDate()).padStart(2, '0')}/${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
  return withWeekday ? `${weekdays[date.getUTCDay()]}, ${dm}` : dm;
}

// ─── Lộ trình đã lập (lưu trên máy, đồng bộ theo tài khoản) ────────────────

export interface Plan {
  level: string;
  days: number;
  /** Ngày bắt đầu, YYYY-MM-DD */
  start: string;
  createdAt: number;
  /** Lần sửa gần nhất (dời lịch, đánh dấu ngày): khi gộp hai máy, bản sửa sau thắng phần ngày bắt đầu. */
  updatedAt: number;
  /** Các ngày đã đánh dấu hoàn thành, tăng dần */
  done: number[];
}

export type Plans = Record<string, Plan>;

const STORAGE_KEY = 'jpt-plan-v1';
const empty: Plans = {};

/** Kiểm tra dữ liệu lộ trình (từ máy hoặc từ tài khoản), bỏ mục hỏng. */
export function normalizePlans(data: unknown): Plans {
  const out: Plans = {};
  if (!data || typeof data !== 'object' || Array.isArray(data)) return out;
  for (const [id, raw] of Object.entries(data as Record<string, unknown>)) {
    const p = raw as Partial<Plan> | null;
    if (!p || typeof p.days !== 'number' || typeof p.start !== 'string' || !ISO.test(p.start)) continue;
    const days = clampDays(p.days);
    const done = Array.isArray(p.done) ? p.done.filter((d): d is number => Number.isInteger(d) && d >= 1 && d <= days) : [];
    const createdAt = typeof p.createdAt === 'number' ? p.createdAt : 0;
    out[id] = {
      level: id,
      days,
      start: p.start,
      createdAt,
      updatedAt: typeof p.updatedAt === 'number' ? p.updatedAt : createdAt,
      done: [...new Set(done)].sort((a, b) => a - b),
    };
  }
  return out;
}

function load(): Plans {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? normalizePlans(JSON.parse(raw)) : empty;
  } catch {
    return empty;
  }
}

let state: Plans = typeof localStorage === 'undefined' ? empty : load();
const listeners = new Set<() => void>();

function commit(next: Plans) {
  state = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Bộ nhớ đầy hoặc chế độ riêng tư: vẫn giữ trong phiên hiện tại.
  }
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      state = load();
      cb();
    }
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener('storage', onStorage);
  };
}

export function usePlan(level: string): Plan | undefined {
  return useSyncExternalStore(subscribe, () => state[level]);
}

export function getPlans(): Plans {
  return state;
}

/** Thay toàn bộ (dữ liệu tải từ tài khoản, hoặc xoá khi đăng xuất). */
export function replacePlans(next: Plans) {
  commit(next);
}

/** Báo mỗi khi lộ trình đổi trong tab này. */
export function onPlansChange(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function createPlan(level: string, days: number, start = todayISO()) {
  const now = Date.now();
  commit({
    ...state,
    [level]: { level, days: clampDays(days), start: ISO.test(start) ? start : todayISO(), createdAt: now, updatedAt: now, done: [] },
  });
}

export function deletePlan(level: string) {
  const { [level]: _removed, ...rest } = state;
  commit(rest);
}

function update(level: string, change: (p: Plan) => Partial<Plan>) {
  const p = state[level];
  if (p) commit({ ...state, [level]: { ...p, ...change(p), updatedAt: Date.now() } });
}

export function setDayDone(level: string, day: number, done: boolean) {
  update(level, (p) => ({ done: done ? [...new Set([...p.done, day])].sort((a, b) => a - b) : p.done.filter((d) => d !== day) }));
}

/** Dời lịch để `day` rơi vào hôm nay (khi học chậm hơn lịch). */
export function reschedule(level: string, day: number, today = todayISO()) {
  update(level, () => ({ start: addDays(today, 1 - day) }));
}

/** Ngày thứ mấy của lộ trình theo lịch: < 1 là chưa tới ngày bắt đầu, > days là đã quá hạn. */
export function calendarDay(plan: Plan, today = todayISO()): number {
  return daysBetween(plan.start, today) + 1;
}

/** Ngày đầu tiên chưa xong; undefined khi đã xong hết. */
export function nextDay(plan: Plan): number | undefined {
  for (let d = 1; d <= plan.days; d++) if (!plan.done.includes(d)) return d;
  return undefined;
}

export function dateOf(plan: Plan, day: number): string {
  return addDays(plan.start, day - 1);
}
