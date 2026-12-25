import { useSyncExternalStore } from 'react';
import { ownSets } from '../data/level';
import type { Analysis, GrammarSection, Kanji, Level, Word } from '../data/types';
import { scoreKey, type Progress } from './progress';
import { buildGrammarQuestions, buildKanjiQuestions, buildVocabQuestions, grammarSentences, type ChoiceQuestion } from './quiz';
import { sample, shuffle } from './random';

/**
 * Lộ trình học: chia toàn bộ nội dung một cấp (từ vựng, chữ Hán, ngữ pháp, bài phân tích) ra số ngày người học chọn.
 * Cứ 7 ngày có một ngày ôn, ngày cuối là ngày tổng ôn.
 * Chỉ lưu số ngày, ngày bắt đầu, các ngày đã xong và điểm bài kiểm tra đầu ngày; nội dung từng ngày tính lại từ dữ liệu của cấp.
 * Học lần lượt: ngày sau chỉ mở khi các ngày trước đã xong; vào ngày mới thì làm bài kiểm tra ôn ngày hôm trước.
 * Chọn lại số ngày thì lập lộ trình mới; lộ trình đang học được cất lại nguyên tiến độ (mỗi số ngày một lộ trình),
 * chọn lại đúng số ngày đó là học tiếp chỗ cũ.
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
  // Chỉ bộ gốc: bộ gom lại theo loại từ, chủ đề (N4, N3, N2) chứa lại từ của các bài.
  const sets = ownSets(level);
  const themes = (['bai-hoc', 'chu-de', 'so-dem', 'thoi-gian'] as const).flatMap((part) =>
    sets.filter((s) => s.part === part).flatMap((s) => s.words),
  );
  const byType = sets.filter((s) => s.part === 'tu-loai').map((s) => s.words);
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

/** Một lần lập lộ trình: số ngày, lịch và tiến độ. `createdAt` là mã của lần lập đó. */
export interface PlanRun {
  days: number;
  /** Ngày bắt đầu, YYYY-MM-DD */
  start: string;
  createdAt: number;
  /** Lần sửa gần nhất (dời lịch, đánh dấu ngày): khi gộp hai máy, bản sửa sau thắng phần ngày bắt đầu. */
  updatedAt: number;
  /** Các ngày đã đánh dấu hoàn thành, tăng dần */
  done: number[];
  /** Ngày → điểm cao nhất (%) của bài kiểm tra đầu ngày (ôn ngày hôm trước). Có điểm là đã làm. */
  tests: Record<number, number>;
}

/** Lộ trình đang học của một cấp, kèm các lộ trình đã lập trước đó. */
export interface Plan extends PlanRun {
  level: string;
  /** Lúc chọn lộ trình này để học (lập mới hoặc chuyển lại): khi gộp hai máy, bản chọn sau thắng. */
  activeAt: number;
  /** Lộ trình khác đã lập, giữ nguyên tiến độ để chuyển lại học tiếp; mỗi số ngày một lộ trình, sửa gần nhất đứng trước. */
  saved: PlanRun[];
}

export type Plans = Record<string, Plan>;

const STORAGE_KEY = 'jpt-plan-v1';
const empty: Plans = {};

function normalizeRun(raw: unknown): PlanRun | undefined {
  const p = raw as Partial<PlanRun> | null;
  if (!p || typeof p !== 'object' || typeof p.days !== 'number' || typeof p.start !== 'string' || !ISO.test(p.start)) return undefined;
  const days = clampDays(p.days);
  const done = Array.isArray(p.done) ? p.done.filter((d): d is number => Number.isInteger(d) && d >= 1 && d <= days) : [];
  const createdAt = typeof p.createdAt === 'number' ? p.createdAt : 0;
  const tests: Record<number, number> = {};
  if (p.tests && typeof p.tests === 'object' && !Array.isArray(p.tests)) {
    for (const [k, v] of Object.entries(p.tests)) {
      const d = Number(k);
      if (Number.isInteger(d) && d >= 2 && d <= days && typeof v === 'number' && v >= 0 && v <= 100) tests[d] = Math.round(v);
    }
  }
  return {
    days,
    start: p.start,
    createdAt,
    updatedAt: typeof p.updatedAt === 'number' ? p.updatedAt : createdAt,
    done: [...new Set(done)].sort((a, b) => a - b),
    tests,
  };
}

/** Chỉ phần lộ trình (bỏ cấp, danh sách đã lưu). */
function runOf(p: PlanRun): PlanRun {
  return { days: p.days, start: p.start, createdAt: p.createdAt, updatedAt: p.updatedAt, done: p.done, tests: p.tests };
}

/**
 * Ghép lộ trình đang học với các lộ trình đã lưu: mỗi số ngày giữ một lộ trình (trùng số ngày với lộ trình đang học thì bỏ,
 * trùng nhau thì giữ bản sửa sau), sửa gần nhất đứng trước.
 */
function makePlan(level: string, active: PlanRun, others: PlanRun[], activeAt: number): Plan {
  const byDays = new Map<number, PlanRun>();
  for (const r of others) {
    if (r.createdAt === active.createdAt || r.days === active.days) continue;
    const s = byDays.get(r.days);
    if (!s || r.updatedAt > s.updatedAt) byDays.set(r.days, r);
  }
  const saved = [...byDays.values()].map(runOf).sort((a, b) => b.updatedAt - a.updatedAt || b.createdAt - a.createdAt);
  return { level, ...runOf(active), activeAt, saved };
}

/** Cùng một lần lập trên hai máy: gộp các ngày đã xong và điểm bài kiểm tra (lấy cao nhất), lịch lấy theo bản sửa sau (dời lịch). */
function mergeRun(a: PlanRun, b: PlanRun): PlanRun {
  const newer = b.updatedAt > a.updatedAt ? b : a;
  const tests = { ...a.tests };
  for (const [d, v] of Object.entries(b.tests)) tests[Number(d)] = Math.max(tests[Number(d)] ?? -1, v);
  return { ...runOf(newer), done: [...new Set([...a.done, ...b.done])].sort((x, y) => x - y), tests };
}

/**
 * Gộp lộ trình một cấp từ hai máy: lộ trình được chọn học sau cùng là lộ trình đang học (bằng nhau thì lộ trình lập sau),
 * mọi lộ trình còn lại được giữ trong danh sách đã lưu; cùng một lần lập thì gộp tiến độ.
 */
export function mergePlan(a: Plan, b: Plan): Plan {
  const runs = new Map<number, PlanRun>();
  for (const r of [a, ...a.saved, b, ...b.saved]) {
    const x = runs.get(r.createdAt);
    runs.set(r.createdAt, x ? mergeRun(x, r) : runOf(r));
  }
  const winner = b.activeAt > a.activeAt || (b.activeAt === a.activeAt && b.createdAt > a.createdAt) ? b : a;
  return makePlan(a.level, runs.get(winner.createdAt)!, [...runs.values()], Math.max(a.activeAt, b.activeAt));
}

/** Kiểm tra dữ liệu lộ trình (từ máy hoặc từ tài khoản), bỏ mục hỏng. Dữ liệu cũ chưa có danh sách đã lưu vẫn đọc được. */
export function normalizePlans(data: unknown): Plans {
  const out: Plans = {};
  if (!data || typeof data !== 'object' || Array.isArray(data)) return out;
  for (const [id, raw] of Object.entries(data as Record<string, unknown>)) {
    const active = normalizeRun(raw);
    if (!active) continue;
    const p = raw as Partial<Plan>;
    const saved = Array.isArray(p.saved) ? p.saved.map(normalizeRun).filter((r): r is PlanRun => !!r) : [];
    out[id] = makePlan(id, active, saved, typeof p.activeAt === 'number' ? p.activeAt : active.createdAt);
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

/**
 * Lập lộ trình mới và học theo nó. Lộ trình đang học được cất vào danh sách đã lưu, giữ nguyên tiến độ.
 * Đã có lộ trình cùng số ngày thì lộ trình đó bị thay (làm lại từ đầu); muốn học tiếp thì dùng `switchPlan`.
 */
export function createPlan(level: string, days: number, start = todayISO()) {
  const cur = state[level];
  const runs = cur ? [runOf(cur), ...cur.saved] : [];
  // createdAt là mã lộ trình: không trùng với lộ trình đã có của cấp.
  const now = Math.max(Date.now(), ...runs.map((r) => r.createdAt + 1));
  const fresh: PlanRun = { days: clampDays(days), start: ISO.test(start) ? start : todayISO(), createdAt: now, updatedAt: now, done: [], tests: {} };
  commit({
    ...state,
    [level]: makePlan(
      level,
      fresh,
      runs.filter((r) => r.days !== fresh.days),
      now,
    ),
  });
}

/** Chuyển sang học tiếp một lộ trình đã lưu (mã là `createdAt`); lộ trình đang học được cất lại. */
export function switchPlan(level: string, createdAt: number) {
  const cur = state[level];
  const run = cur?.saved.find((r) => r.createdAt === createdAt);
  if (!cur || !run) return;
  commit({ ...state, [level]: makePlan(level, run, [runOf(cur), ...cur.saved], Date.now()) });
}

/** Xoá một lộ trình đã lưu. */
export function removeSavedPlan(level: string, createdAt: number) {
  const cur = state[level];
  if (cur) commit({ ...state, [level]: { ...cur, saved: cur.saved.filter((r) => r.createdAt !== createdAt) } });
}

/** Xoá lộ trình đang học; còn lộ trình đã lưu thì lộ trình sửa gần nhất thành lộ trình đang học. */
export function deletePlan(level: string) {
  const { [level]: cur, ...rest } = state;
  const [next, ...others] = cur?.saved ?? [];
  commit(next ? { ...rest, [level]: makePlan(level, next, others, Date.now()) } : rest);
}

function update(level: string, change: (p: Plan) => Partial<Plan>) {
  const p = state[level];
  if (p) commit({ ...state, [level]: { ...p, ...change(p), updatedAt: Date.now() } });
}

export function setDayDone(level: string, day: number, done: boolean) {
  update(level, (p) => ({ done: done ? [...new Set([...p.done, day])].sort((a, b) => a - b) : p.done.filter((d) => d !== day) }));
}

/** Lưu điểm bài kiểm tra đầu ngày `day`, giữ điểm cao nhất. */
export function recordDayTest(level: string, day: number, percent: number) {
  const pct = Math.round(Math.min(100, Math.max(0, percent)));
  update(level, (p) => ({ tests: { ...p.tests, [day]: Math.max(p.tests[day] ?? -1, pct) } }));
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

/** Ngày đã mở: đã xong, hoặc không đứng sau ngày đang học (ngày đầu tiên chưa xong). */
export function dayUnlocked(plan: Plan, day: number): boolean {
  return plan.done.includes(day) || day <= (nextDay(plan) ?? plan.days);
}

// ─── Bài kiểm tra đầu ngày: ôn lại ngày hôm trước ──────────────────────────

const TEST_SIZE = 20;
const TEST_KANJI = 5;
const TEST_GRAMMAR = 4;

/** Ngày hôm trước có gì để hỏi không. */
function testable(prev: DayPlan): boolean {
  return prev.words.length > 0 || prev.kanji.length > 0 || prev.grammar.some((s) => s.patterns.length > 0);
}

/** Vào ngày `day` có phải làm bài kiểm tra ôn ngày hôm trước không: chưa làm, ngày chưa xong, không phải ngày 1. */
export function needsEntryTest(plan: Plan, days: DayPlan[], day: number): boolean {
  const prev = days[day - 2];
  return day > 1 && !!prev && !plan.done.includes(day) && plan.tests[day] === undefined && testable(prev);
}

export interface EntryTest {
  questions: ChoiceQuestion[];
  /** Khoá câu hỏi → id từ hoặc chữ Hán, để đánh dấu chưa thuộc khi trả lời sai. */
  marks: Record<string, string>;
}

/**
 * Đề ôn ngày hôm trước, khoảng 20 câu: tối đa 5 câu chữ Hán, 4 câu ngữ pháp, còn lại là từ vựng
 * (nửa Nhật → Việt, nửa Việt → Nhật). Ngày hôm trước là ngày ôn thì lấy ngẫu nhiên trong cả tuần.
 */
export function buildEntryTest(level: Level, prev: DayPlan, rand: () => number = Math.random): EntryTest {
  const marks: Record<string, string> = {};
  const tag = (prefix: string, qs: ChoiceQuestion[], id?: (q: ChoiceQuestion) => string) =>
    qs.map((q) => {
      const key = `${prefix}:${q.key}`;
      if (id) marks[key] = id(q);
      return { ...q, key };
    });

  const grammarQs = sample(
    prev.grammar
      .filter((s) => s.patterns.length > 0)
      .flatMap((s) =>
        buildGrammarQuestions(
          s,
          level.grammarSections.filter((x) => x.part === s.part),
          'cach-dung',
          2,
          rand,
        ),
      ),
    TEST_GRAMMAR,
    rand,
  );

  let kanjiQs = buildKanjiQuestions(prev.kanji, level.kanji, 'han-viet', TEST_KANJI, rand);
  const kanjiId = new Map(kanjiQs.map((q) => [q.key, q.key]));
  if (kanjiQs.length === 0) {
    kanjiQs = buildKanjiQuestions(prev.kanji, level.kanji, 'nghia-tu', TEST_KANJI, rand);
    // Kiểu "nghĩa của từ" có khoá dạng "<id chữ>-<số>".
    kanjiQs.forEach((q) => kanjiId.set(q.key, q.key.replace(/-\d+$/, '')));
  }

  const words = sample(prev.words, Math.max(TEST_SIZE - kanjiQs.length - grammarQs.length, TEST_SIZE / 2), rand);
  const half = Math.ceil(words.length / 2);
  const pool = [...prev.words, ...level.words];
  const wordQs = shuffle(
    [
      ...buildVocabQuestions(words.slice(0, half), pool, 'jp-vi', half, rand),
      ...buildVocabQuestions(words.slice(half), pool, 'vi-jp', words.length - half, rand),
    ],
    rand,
  );

  return { questions: [...tag('w', wordQs, (q) => q.key), ...tag('k', kanjiQs, (q) => kanjiId.get(q.key) ?? q.key), ...tag('g', grammarQs)], marks };
}

// ─── Điều kiện hoàn thành một ngày ─────────────────────────────────────────

export interface DayChecklist {
  /** Số từ, chữ Hán chưa học qua (chưa đánh dấu Đã thuộc hay Chưa thuộc) */
  wordsLeft: number;
  kanjiLeft: number;
  /** Bài ngữ pháp có trắc nghiệm của ngày và đã làm chưa */
  grammar: { section: GrammarSection; done: boolean }[];
  /** Đủ điều kiện bấm hoàn thành */
  ready: boolean;
}

/**
 * Một ngày tính là học xong khi mọi từ và chữ Hán đã được học qua, tức là người học đã tự đánh giá
 * (Đã thuộc hoặc Chưa thuộc; mục chưa thuộc sẽ vào ngày ôn), và mọi bài ngữ pháp có trắc nghiệm đã làm ít nhất một lần.
 */
export function dayChecklist(level: string, words: Word[], kanji: Kanji[], grammar: GrammarSection[], progress: Progress): DayChecklist {
  const unmarked = (id: string) => !progress.known[id] && !progress.unknown[id];
  const wordsLeft = words.filter((w) => unmarked(w.id)).length;
  const kanjiLeft = kanji.filter((k) => unmarked(k.id)).length;
  const quizzes = grammar
    .filter((s) => s.patterns.some((p) => grammarSentences(p).length > 0))
    .map((section) => ({ section, done: progress.best[scoreKey(level, 'np', section.id)] !== undefined }));
  return { wordsLeft, kanjiLeft, grammar: quizzes, ready: wordsLeft === 0 && kanjiLeft === 0 && quizzes.every((g) => g.done) };
}
