/**
 * Phân tích một câu tiếng Nhật bằng dữ liệu có sẵn của web, không cần máy chủ: tách từ và tra nghĩa,
 * nhận diện mẫu ngữ pháp của từng cấp (quy tắc ở data/nhan-dien.txt), tìm câu giống trong bài học đã có bản dịch.
 */
import rulesText from '../data/nhan-dien.txt?raw';
import { wordKey } from '../data/parse';
import type { Example, GrammarPattern, Level, Word } from '../data/types';
import { normalizeKana } from './answer';
import { plainText } from '../components/RichText';
import type { LevelRoute } from './router';
import { fold } from './text';

export const isJapanese = (text: string) => /[ぁ-ゖァ-ヺ一-鿿]/.test(text);

// ─── Ngữ pháp ───────────────────────────────────────────────────────────────

const shorthand: Record<string, string> = {
  '<TE>': '[てで]',
  '<TA>': '[ただ]',
  '<I>': '[いきぎしじちにひびみりえけげせぜてでねべめれ見来出着寝似煮]',
  '<NAI>': 'ない|ません|なかった|なく',
  '<DA>': 'です|でした|だった|だ|でしょう|である',
};

export interface GrammarRule {
  level: string;
  /** Mã bài và số mẫu, vd. { section: 'c1-bai-1', no: '3' } */
  refs: { section: string; pattern: GrammarPattern }[];
  regex: RegExp;
}

/** Đọc quy tắc nhận diện, nối với mẫu ngữ pháp của từng cấp; mẫu không có thật thì báo lỗi. */
export function parseRules(text: string, levels: Level[]): GrammarRule[] {
  const rules: GrammarRule[] = [];
  for (const line of text.split('\n')) {
    if (!line.trim() || line.startsWith('#')) continue;
    const m = line.match(/^(\S+) (\S+) (.+)$/);
    const level = levels.find((l) => l.id === m?.[1]);
    if (!m || !level) throw new Error(`Quy tắc nhận diện sai định dạng: "${line}"`);
    const [section, nos] = m[2].includes('/') ? m[2].split('/') : [undefined, m[2]];
    const refs = nos.split(',').map((no) => {
      for (const s of level.grammarSections) {
        const pattern = section && s.id !== section ? undefined : s.patterns.find((p) => p.no === no);
        if (pattern) return { section: s.id, pattern };
      }
      throw new Error(`Quy tắc nhận diện trỏ tới mẫu không có: "${line}"`);
    });
    rules.push({ level: level.id, refs, regex: new RegExp(m[3].trim().replace(/<[A-Z]+>/g, (x) => shorthand[x] ?? x), 'gu') });
  }
  return rules;
}

export interface GrammarHit {
  start: number;
  end: number;
  text: string;
  /** Các mẫu khớp đoạn này, cấp thấp trước */
  refs: { level: string; section: string; pattern: GrammarPattern }[];
}

/** Mẫu ngữ pháp có trong câu. Đoạn nằm gọn trong một đoạn dài hơn thì bỏ: "なければなりません" không báo thêm "～ば". */
export function findGrammar(sentence: string, rules: GrammarRule[]): GrammarHit[] {
  const spans = new Map<string, GrammarHit>();
  for (const r of rules)
    for (const m of sentence.matchAll(r.regex)) {
      if (!m[0]) continue;
      const start = m.index;
      const end = start + m[0].length;
      const hit = spans.get(`${start}-${end}`) ?? { start, end, text: m[0], refs: [] };
      for (const ref of r.refs) if (!hit.refs.some((x) => x.pattern === ref.pattern)) hit.refs.push({ level: r.level, ...ref });
      spans.set(`${start}-${end}`, hit);
    }
  const hits = [...spans.values()];
  const inside = (a: GrammarHit, b: GrammarHit) => a !== b && b.start <= a.start && a.end <= b.end && b.end - b.start > a.end - a.start;
  return hits.filter((a) => !hits.some((b) => inside(a, b))).sort((a, b) => a.start - b.start || b.end - a.end);
}

// ─── Tách từ ────────────────────────────────────────────────────────────────

/** Trợ từ và từ chức năng hay gặp: không có trong bộ từ vựng hoặc dễ khớp nhầm, nên ghi nghĩa riêng. */
const functionWords: Record<string, string> = {
  は: 'trợ từ chủ đề',
  が: 'trợ từ chủ ngữ',
  を: 'trợ từ tân ngữ',
  に: 'trợ từ: thời điểm, nơi đến, đối tượng',
  で: 'trợ từ: nơi diễn ra, phương tiện',
  へ: 'trợ từ chỉ hướng',
  と: 'trợ từ: và, cùng với; trích dẫn',
  も: 'trợ từ: cũng',
  の: 'trợ từ sở hữu, nối danh từ',
  や: 'trợ từ: và (liệt kê)',
  か: 'trợ từ nghi vấn; hoặc',
  ね: 'từ cuối câu: nhỉ, nhé',
  よ: 'từ cuối câu: nhấn mạnh',
  から: 'từ; vì',
  まで: 'đến, cho đến',
  より: 'hơn (so sánh)',
  だけ: 'chỉ',
  しか: 'chỉ (đi với phủ định)',
  など: 'vân vân',
  です: 'là (lịch sự)',
  でした: 'đã là (lịch sự)',
  だ: 'là (thể thường)',
  では: 'thì, ở thì',
  には: 'ở thì, đối với thì',
  ので: 'vì, do',
  のに: 'mặc dù, vậy mà',
  けど: 'nhưng',
  でも: 'nhưng; dù là',
  って: 'rằng; nói về (văn nói)',
  という: 'gọi là, rằng',
  こと: 'việc, điều',
  ほう: 'phía, bên (so sánh, lời khuyên)',
  とき: 'khi',
};

/** Đuôi đã chia → đuôi thể từ điển. Kết quả phải có trong từ điển và đúng là động từ/tính từ mới được nhận. */
const iRow = 'いきぎしちにびみり';
const uRow = 'うくぐすつぬぶむる';
const aRow = 'わかがさたなばまら';
const eRow = 'えけげせてねべめれ';
const oRow = 'おこごそとのぼもろ';
const te: [string, string[]][] = [
  ['っ', ['う', 'つ', 'る']],
  ['ん', ['ぬ', 'ぶ', 'む']],
  ['い', ['く', 'ぐ']],
  ['し', ['す']],
];

/** Các dạng gốc có thể có của một đoạn đã chia, dạng chắc hơn đứng trước. */
export function baseForms(s: string): string[] {
  const out: string[] = [];
  const add = (x: string) => {
    if (x.length > 1 && !out.includes(x)) out.push(x);
  };
  const stemOf = (stem: string) => {
    // Gốc đứng trước ます: 飲み → 飲む, 食べ → 食べる, し → する, 来 → 来る
    if (stem === 'し') return add('する');
    if (stem === 'き') return add('くる');
    const last = stem.at(-1)!;
    const i = iRow.indexOf(last);
    if (i >= 0) add(stem.slice(0, -1) + uRow[i]);
    add(`${stem}る`);
    if (last === 'し') add(`${stem.slice(0, -1)}する`);
  };
  const negative = (stem: string) => {
    // Gốc đứng trước ない/れる/せる: 飲ま → 飲む, 食べ → 食べる, し → する, 来/こ → 来る
    if (stem === 'し' || stem === 'さ') return add('する');
    if (stem === 'こ') return add('くる');
    const last = stem.at(-1)!;
    const i = aRow.indexOf(last);
    if (i >= 0) add(stem.slice(0, -1) + uRow[i]);
    add(`${stem}る`);
    if (last === 'し' || last === 'さ') add(`${stem.slice(0, -1)}する`);
  };
  const cut = (endings: string[], fn: (stem: string) => void) => {
    for (const e of endings) if (s.length > e.length && s.endsWith(e)) fn(s.slice(0, -e.length));
  };
  cut(['ませんでした', 'ましょう', 'ました', 'ません', 'ます', 'たかった', 'たくない', 'たい', 'たく', 'ながら', 'なさい', 'そう', 'やすい', 'にくい', 'すぎる'], stemOf);
  cut(['ている', 'ています', 'ていた', 'ていました', 'ていません', 'ていない', 'てある', 'てください', 'たら', 'たり', 'ても', 'て', 'た'], teStem);
  cut(['でいる', 'でいます', 'でいた', 'でいました', 'でいません', 'でいない', 'でください', 'だら', 'だり', 'でも', 'で', 'だ'], teStem);
  cut(['られませんでした', 'られました', 'られません', 'られます', 'られない', 'られた', 'られて', 'られる'], negative);
  cut(['れました', 'れません', 'れます', 'れない', 'れた', 'れて', 'れる', 'せました', 'せます', 'せない', 'せた', 'せて', 'せる'], negative);
  cut(['させました', 'させます', 'させない', 'させた', 'させて', 'させる'], negative);
  cut(['なければ', 'なかった', 'なくて', 'ないで', 'なく', 'ない', 'ずに', 'ず'], negative);
  cut(['くなかった', 'くありません', 'かった', 'くない', 'くて', 'ければ', 'さ', 'く'], (stem) => add(`${stem}い`));
  cut(['ば'], (stem) => {
    const i = eRow.indexOf(stem.at(-1)!);
    if (i >= 0) add(stem.slice(0, -1) + uRow[i]);
  });
  // Khả năng: 読めます → 読む
  cut(['ませんでした', 'ました', 'ません', 'ます', 'ない', 'なかった', 'る', 'た', 'て'], (stem) => {
    const i = eRow.indexOf(stem.at(-1)!);
    if (i >= 0) add(stem.slice(0, -1) + uRow[i]);
  });
  cut(['う'], (stem) => {
    const i = oRow.indexOf(stem.at(-1)!);
    if (i >= 0) add(stem.slice(0, -1) + uRow[i]);
    if (stem.endsWith('よ')) negative(stem.slice(0, -1) || 'し');
  });
  return out;

  function teStem(stem: string) {
    if (stem === 'し') return add('する');
    if (stem === 'き') return add('くる');
    for (const [end, bases] of te) if (stem.endsWith(end)) for (const b of bases) add(stem.slice(0, -1) + b);
    if (/行っ$|いっ$/.test(stem)) add(`${stem.slice(0, -1)}く`);
    if (stem.endsWith('し')) add(`${stem.slice(0, -1)}する`);
    add(`${stem}る`);
  }
}

/** Mục từ điển: từ vựng, hoặc từ ví dụ của chữ Hán (không có mã, không lưu tiến độ). */
export type DictWord = Pick<Word, 'word' | 'kana' | 'meaning'> & Partial<Word>;
export type Dictionary = Map<string, DictWord[]>;

/** Từ điển tra theo chữ viết và cách đọc, từ mọi cấp; cấp thấp đứng trước. */
export function buildDictionary(levels: Level[]): Dictionary {
  const dict: Dictionary = new Map();
  const seen = new Set<string>();
  const add = (key: string, w: DictWord) => {
    if (!key || /[～〜]/.test(key)) return;
    const list = dict.get(key);
    if (list) {
      if (!list.includes(w)) list.push(w);
    } else dict.set(key, [w]);
  };
  for (const l of levels)
    for (const w of l.words) {
      if (seen.has(w.id)) continue;
      seen.add(w.id);
      for (const form of wordKey(w.word).split('/')) add(form.trim(), w);
    }
  // Cách đọc xếp sau chữ viết: かみ ra cả 紙 và 髪.
  for (const l of levels) for (const w of l.words) for (const k of wordKey(w.kana).split('/')) add(k.trim(), w);
  // Từ ví dụ của chữ Hán bù những từ cơ bản không nằm trong bộ từ nào (先生, 映画...).
  for (const l of levels) for (const k of l.kanji) for (const w of k.words) for (const form of wordKey(w.word).split('/')) if (!dict.has(form.trim())) add(form.trim(), w);
  return dict;
}

const inflects = (w: DictWord) => Boolean(w.masu) || /(^|\/)(V|Aい|Nする)/.test(w.pos ?? '') || /[うくぐすつぬぶむるい]$/.test(wordKey(w.kana).split('/')[0]);

export interface Token {
  text: string;
  /** Từ tra được; nhiều từ khi cùng cách đọc */
  words: DictWord[];
  /** Nghĩa của trợ từ, từ chức năng */
  role?: string;
  /** Dạng gốc khi trong câu là dạng đã chia */
  base?: string;
}

const MAX_WORD = 14;
const kanaOnly = /^[ぁ-ゖー]+$/;
const punctuation = /[\s、。，．,.!?！？「」『』（）()・…:：;；"“”]/;

function lookup(dict: Dictionary, s: string): { words: DictWord[]; base?: string } | undefined {
  // Đoạn kana ngắn trùng cách đọc của một từ viết chữ Hán thường là khớp nhầm: した ≠ 舌, とい ≠ 問い.
  const exact = kanaOnly.test(s) && s.length < 3 ? dict.get(s)?.filter((w) => wordKey(w.word).split('/').includes(s)) : dict.get(s);
  if (exact?.length) return { words: exact };
  for (const base of baseForms(s)) {
    const suru = base.endsWith('する') && !kanaOnly.test(base) ? dict.get(base.slice(0, -2)) : undefined;
    const words = (dict.get(base) ?? suru)?.filter((w) => suru || inflects(w));
    if (words?.length) return { words, base };
  }
  if (s.endsWith('する') && !kanaOnly.test(s)) {
    const words = dict.get(s.slice(0, -2));
    if (words) return { words };
  }
  return undefined;
}

/** Ranh giới từ do trình duyệt tính (ICU), để từ viết toàn kana không khớp vắt ngang hai từ. */
function boundaries(sentence: string): Set<number> | undefined {
  if (typeof Intl === 'undefined' || !('Segmenter' in Intl)) return undefined;
  const set = new Set<number>([sentence.length]);
  for (const s of new Intl.Segmenter('ja', { granularity: 'word' }).segment(sentence)) set.add(s.index);
  return set;
}

const known = (t: Token | undefined) => Boolean(t && (t.words.length || t.role));

/** Tách câu thành từ: ở mỗi vị trí lấy đoạn dài nhất tra được (kể cả dạng đã chia). Đoạn không tra được gộp lại với nhau. */
export function tokenize(sentence: string, dict: Dictionary): Token[] {
  const cuts = boundaries(sentence);
  const out: Token[] = [];
  let i = 0;
  while (i < sentence.length) {
    if (punctuation.test(sentence[i])) {
      out.push({ text: sentence[i++], words: [] });
      continue;
    }
    let found: Token | undefined;
    for (let len = Math.min(MAX_WORD, sentence.length - i); len >= 1 && !found; len--) {
      const s = sentence.slice(i, i + len);
      if (punctuation.test(s)) continue;
      if (functionWords[s] && (len > 1 || !cuts || cuts.has(i) || known(out.at(-1)))) {
        found = { text: s, words: [], role: functionWords[s] };
        break;
      }
      // Đoạn kết thúc bằng kana phải dừng đúng ranh giới từ: 直していただく không tách thành 直していた + だく.
      if (/[ぁ-ゖ]$/.test(s) && cuts && !cuts.has(i + len)) continue;
      if (kanaOnly.test(s) && (len < 2 || (cuts && !cuts.has(i) && !known(out.at(-1))))) continue;
      const hit = lookup(dict, s);
      if (hit) found = { text: s, words: hit.words.slice(0, 3), base: hit.base };
    }
    if (found) {
      out.push(found);
      i += found.text.length;
      continue;
    }
    const last = out.at(-1);
    if (last && !known(last) && !punctuation.test(last.text)) last.text += sentence[i];
    else out.push({ text: sentence[i], words: [] });
    i++;
  }
  return out;
}

// ─── Câu giống trong bài học ────────────────────────────────────────────────

export interface CorpusSentence {
  jp: string;
  vi: string;
  level: string;
  from: string;
  route: LevelRoute;
  grams: Set<string>;
  viWords: Set<string>;
}

const strip = (s: string) => normalizeKana(s.replace(/[\s、。，．,.!?！？「」『』（）()・…:：～〜]/g, ''));

function gramsOf(s: string): Set<string> {
  const t = strip(s);
  const out = new Set<string>();
  for (let i = 0; i + 1 < t.length; i++) out.add(t.slice(i, i + 2));
  return out;
}

const viWordsOf = (s: string) => new Set(fold(s).split(/[^a-z0-9]+/).filter(Boolean));
/** Giữ dấu khi so trùng cả câu: "mua" khác "mưa". */
const plainVi = (s: string) => s.normalize('NFC').toLowerCase().replace(/[\s.,!?…"“”]+/g, ' ').trim();

/** Mọi câu có cả tiếng Nhật và bản dịch: ví dụ của từ vựng, ngữ pháp, bài dịch, hội thoại. */
export function buildCorpus(levels: Level[]): CorpusSentence[] {
  const out: CorpusSentence[] = [];
  const seen = new Set<string>();
  const add = (e: Example | undefined, level: Level, from: string, route: LevelRoute) => {
    if (!e?.vi) return;
    const jp = plainText(e.jp);
    if (seen.has(jp)) return;
    seen.add(jp);
    out.push({ jp, vi: e.vi, level: level.id, from: `${level.label} · ${from}`, route, grams: gramsOf(jp), viWords: viWordsOf(e.vi) });
  };
  for (const l of levels) {
    for (const s of l.grammarSections)
      for (const p of s.patterns)
        for (const e of [...p.examples, ...(p.practice ?? [])]) add(e, l, `Ngữ pháp ${s.title}`, { page: 'grammar', level: l.id, id: s.id });
    for (const k of l.kaiwa ?? [])
      for (const q of k.items)
        for (const e of [q, ...q.answers]) add(e, l, `Hội thoại bài ${k.id}`, { page: 'kaiwa', level: l.id, id: k.id, mode: 'danh-sach' });
    for (const s of l.vocabSets)
      if (!s.grouped)
        for (const w of s.words)
          for (const e of [w.example, ...(w.moreExamples ?? [])]) add(e, l, s.title, { page: 'vocab', level: l.id, slug: s.slug, mode: 'danh-sach' });
  }
  return out;
}

/** Câu giống nhất trong bài học, điểm 0–1 (1 là trùng cả câu). Nhận cả câu tiếng Nhật lẫn tiếng Việt. */
export function similarSentences(query: string, corpus: CorpusSentence[], limit = 5): { sentence: CorpusSentence; score: number; exact: boolean }[] {
  const jp = isJapanese(query);
  const q = jp ? gramsOf(query) : viWordsOf(query);
  if (q.size < 2) return [];
  const same = (s: CorpusSentence) => (jp ? strip(s.jp) === strip(query) : plainVi(s.vi) === plainVi(query));
  return corpus
    .map((sentence) => {
      const s = jp ? sentence.grams : sentence.viWords;
      let common = 0;
      for (const g of q) if (s.has(g)) common++;
      return { sentence, score: (2 * common) / (q.size + s.size), exact: false };
    })
    .filter((x) => x.score >= 0.34)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => ({ ...x, exact: x.score > 0.99 && same(x.sentence) }));
}

export function loadRules(levels: Level[]): GrammarRule[] {
  return parseRules(rulesText, levels);
}
