import type { KanaChar } from '../data/kana';
import type { Example, GrammarPattern, GrammarSection, Kanji, Radical, VocabSet, Word } from '../data/types';
import { sample, shuffle } from './random';

export interface ChoiceQuestion {
  key: string;
  /** Nội dung câu hỏi hiển thị lớn */
  prompt: string;
  /** true nếu prompt là tiếng Nhật (dùng font tiếng Nhật, cỡ lớn) */
  promptJp?: boolean;
  /** Câu hỏi dài (câu ví dụ): hiển thị cỡ vừa */
  promptLong?: boolean;
  /** Dòng phụ dưới câu hỏi (ví dụ cách đọc) */
  hint?: string;
  /** Văn bản để phát âm (nút loa) */
  speakText?: string;
  /** Câu hỏi nghe: ẩn prompt cho tới khi trả lời */
  listening?: boolean;
  options: string[];
  optionsJp?: boolean;
  answer: number;
  /** Giải thích hiện sau khi trả lời */
  explain?: string;
}

// ─── Từ vựng ────────────────────────────────────────────────────────────────

export type VocabQuizMode = 'jp-vi' | 'vi-jp' | 'cach-doc' | 'nghe' | 'go-tu';

const vocabModeInfo: Record<VocabQuizMode, { label: string; desc: string }> = {
  'jp-vi': { label: 'Nhật → Việt', desc: 'Nhìn từ tiếng Nhật, chọn nghĩa' },
  'vi-jp': { label: 'Việt → Nhật', desc: 'Nhìn nghĩa, chọn từ tiếng Nhật' },
  'cach-doc': { label: 'Chọn cách đọc', desc: 'Nhìn chữ Hán, chọn cách đọc đúng' },
  nghe: { label: 'Nghe', desc: 'Nghe phát âm, chọn nghĩa' },
  'go-tu': { label: 'Gõ cách đọc', desc: 'Gõ romaji hoặc kana' },
};

export function vocabModeLabel(mode: VocabQuizMode): string {
  return vocabModeInfo[mode].label;
}

/** Từ có chữ Hán (cách viết khác cách đọc) */
function hasKanji(w: Word): boolean {
  return w.word !== w.kana;
}

/** Các kiểu bài hợp với một bộ từ. */
export function vocabQuizModes(set: VocabSet): { id: VocabQuizMode; label: string; desc: string }[] {
  let ids: VocabQuizMode[] = set.readingOnly ? ['go-tu', 'nghe'] : ['jp-vi', 'vi-jp', 'cach-doc', 'nghe', 'go-tu'];
  // Cần ít nhất 4 cách đọc khác nhau để có đủ đáp án nhiễu.
  if (new Set(set.words.filter(hasKanji).map((w) => w.kana)).size < 4) ids = ids.filter((m) => m !== 'cach-doc');
  return ids.map((id) => ({ id, ...vocabModeInfo[id] }));
}

export function wordLabel(w: Word): string {
  return w.word === w.kana ? w.word : `${w.word}（${w.kana}）`;
}

export function wordSummary(w: Word): string {
  return `${wordLabel(w)} · ${w.romaji} · ${w.meaning}`;
}

/**
 * Lấy tối đa 3 giá trị khác đáp án đúng, ưu tiên nguồn đứng trước.
 * skip: loại những mục cũng đúng với câu hỏi (ví dụ hai từ cùng nghĩa "Xin lỗi.").
 */
function distractors<T>(target: T, sources: T[][], value: (x: T) => string, rand: () => number, skip?: (x: T) => boolean): string[] {
  const seen = new Set([value(target)]);
  const out: string[] = [];
  for (const source of sources) {
    for (const x of shuffle(source, rand)) {
      const v = value(x);
      if (!v || seen.has(v) || skip?.(x)) continue;
      seen.add(v);
      out.push(v);
      if (out.length === 3) return out;
    }
  }
  return out;
}

function choice(correct: string, wrong: string[], rand: () => number) {
  const options = shuffle([correct, ...wrong], rand);
  return { options, answer: options.indexOf(correct) };
}

export function buildVocabQuestions(
  setWords: Word[],
  pool: Word[],
  mode: Exclude<VocabQuizMode, 'go-tu'>,
  count: number,
  rand: () => number = Math.random,
): ChoiceQuestion[] {
  const source = mode === 'cach-doc' ? setWords.filter(hasKanji) : setWords;
  return sample(source, count, rand).map((w) => {
    const hint = hasKanji(w) ? w.kana : undefined;
    const base = { key: w.id, explain: wordSummary(w), speakText: w.kana };
    if (mode === 'cach-doc') {
      const readingPool = [setWords.filter(hasKanji), pool.filter(hasKanji)];
      return { ...base, prompt: w.word, promptJp: true, optionsJp: true, ...choice(w.kana, distractors(w, readingPool, (x) => x.kana, rand), rand) };
    }
    if (mode === 'vi-jp') {
      // Cùng mã là cùng một từ: bộ từ trọng tâm ghi nghĩa và cách viết khác bộ theo bài.
      const wrong = distractors(w, [setWords, pool], wordLabel, rand, (x) => x.id === w.id || x.meaning === w.meaning);
      return { ...base, prompt: w.meaning, optionsJp: true, ...choice(wordLabel(w), wrong, rand) };
    }
    // Bỏ từ trùng cách viết (jp-vi) hoặc trùng cách đọc (nghe: 紙/髪 đều là かみ) để không có hai đáp án đúng.
    const same = mode === 'nghe' ? (x: Word) => x.id === w.id || x.kana === w.kana : (x: Word) => x.id === w.id || x.word === w.word;
    const meaning = choice(w.meaning, distractors(w, [setWords, pool], (x) => x.meaning, rand, same), rand);
    if (mode === 'jp-vi') return { ...base, prompt: w.word, promptJp: true, hint, ...meaning };
    return { ...base, prompt: w.word, promptJp: true, hint, listening: true, ...meaning };
  });
}

// ─── Chữ Hán ────────────────────────────────────────────────────────────────

export type KanjiQuizMode = 'han-viet' | 'nghia' | 'chu' | 'doc-tu' | 'nghia-tu';

export const kanjiQuizModes: { id: KanjiQuizMode; label: string; desc: string }[] = [
  { id: 'han-viet', label: 'Chữ → Hán Việt', desc: 'Nhìn chữ Hán, chọn âm Hán Việt' },
  { id: 'nghia', label: 'Chữ → Nghĩa', desc: 'Nhìn chữ Hán, chọn nghĩa của chữ' },
  { id: 'chu', label: 'Hán Việt → Chữ', desc: 'Nhìn âm Hán Việt, chọn chữ Hán' },
  { id: 'doc-tu', label: 'Đọc từ', desc: 'Nhìn từ ví dụ, chọn cách đọc' },
  { id: 'nghia-tu', label: 'Nghĩa của từ', desc: 'Nhìn từ ví dụ, chọn nghĩa' },
];

function kanjiSummary(k: Kanji): string {
  const readings = [k.on.join('、'), k.kun.join('、')].filter(Boolean).join(' · ');
  return `${k.char}${k.hanviet ? ` (${k.hanviet})` : ''}${k.meaning ? `: ${k.meaning}` : ''} · ${readings}`;
}

export function buildKanjiQuestions(
  setKanji: Kanji[],
  pool: Kanji[],
  mode: KanjiQuizMode,
  count: number,
  rand: () => number = Math.random,
): ChoiceQuestion[] {
  if (mode === 'nghia') {
    const withMeaning = setKanji.filter((k) => k.meaning);
    const poolMeaning = pool.filter((k) => k.meaning);
    return sample(withMeaning, count, rand).map((k) => ({
      key: k.id,
      prompt: k.char,
      promptJp: true,
      explain: kanjiSummary(k),
      ...choice(k.meaning!, distractors(k, [withMeaning, poolMeaning], (x) => x.meaning!, rand), rand),
    }));
  }
  if (mode === 'han-viet' || mode === 'chu') {
    // Chữ quốc tự không có âm Hán Việt.
    const withHv = setKanji.filter((k) => k.hanviet);
    const poolHv = pool.filter((k) => k.hanviet);
    return sample(withHv, count, rand).map((k) => {
      const base = { key: k.id, explain: kanjiSummary(k) };
      if (mode === 'han-viet') {
        return { ...base, prompt: k.char, promptJp: true, ...choice(k.hanviet, distractors(k, [withHv, poolHv], (x) => x.hanviet, rand), rand) };
      }
      const wrong = distractors(k, [withHv, poolHv], (x) => x.char, rand, (x) => x.hanviet === k.hanviet);
      return { ...base, prompt: k.hanviet, optionsJp: true, ...choice(k.char, wrong, rand) };
    });
  }
  // Mỗi chữ lấy ngẫu nhiên một từ ví dụ.
  type Item = { k: Kanji; word: string; kana: string; meaning: string };
  const items = (list: Kanji[]): Item[] => list.flatMap((k) => k.words.map((w) => ({ k, ...w })));
  const setItems = items(setKanji);
  const poolItems = items(pool);
  const picked = sample(
    setKanji.filter((k) => k.words.length),
    count,
    rand,
  ).map((k) => sample(setItems.filter((i) => i.k === k), 1, rand)[0]);
  return picked.map((it, i) => {
    const value = mode === 'doc-tu' ? (x: Item) => x.kana : (x: Item) => x.meaning;
    return {
      key: `${it.k.id}-${i}`,
      prompt: it.word,
      promptJp: true,
      hint: mode === 'nghia-tu' ? it.kana : undefined,
      speakText: it.kana,
      optionsJp: mode === 'doc-tu',
      explain: `${it.word}（${it.kana}）: ${it.meaning}`,
      ...choice(value(it), distractors(it, [setItems, poolItems], value, rand, (x) => x.word === it.word), rand),
    };
  });
}

/** Bộ thủ: nhìn bộ, chọn tên Hán Việt kèm ý nghĩa. */
export function buildRadicalQuestions(list: Radical[], pool: Radical[], count: number, rand: () => number = Math.random): ChoiceQuestion[] {
  const label = (r: Radical) => `${r.hanviet}: ${r.meaning}`;
  return sample(list, count, rand).map((r) => ({
    key: `bt-${r.chars}`,
    prompt: r.chars,
    promptJp: true,
    hint: r.names,
    explain: `${r.chars} · ${r.hanviet} (${r.names}): ${r.meaning}`,
    ...choice(label(r), distractors(r, [list, pool], label, rand, (x) => x.hanviet === r.hanviet), rand),
  }));
}

// ─── Ngữ pháp ───────────────────────────────────────────────────────────────

export type GrammarQuizMode = 'cach-dung' | 'mau-nghia' | 'dich-cau';

export const grammarQuizModes: { id: GrammarQuizMode; label: string; desc: string }[] = [
  { id: 'cach-dung', label: 'Câu → Mẫu ngữ pháp', desc: 'Đọc câu ví dụ, chọn mẫu/cách dùng tương ứng' },
  { id: 'dich-cau', label: 'Dịch câu', desc: 'Đọc câu ví dụ, chọn nghĩa tiếng Việt' },
  { id: 'mau-nghia', label: 'Mẫu → Nghĩa', desc: 'Nhìn mẫu ngữ pháp, chọn ý nghĩa' },
];

/** Tên một mẫu khi làm đáp án: trợ từ thì ghi kèm cách dùng (vì mẫu nào cũng là "に"). */
export function patternLabel(section: GrammarSection, p: GrammarPattern): string {
  return section.part === 'tro-tu' ? `「${p.pattern}」${p.meaning}` : p.pattern;
}

/**
 * Câu dùng để ra đề của một mẫu: câu ví dụ và câu trong bài dịch sang tiếng Nhật (N3: câu ví dụ của sách
 * không có bản dịch, còn bài dịch có sẵn cả câu tiếng Việt lẫn đáp án tiếng Nhật).
 */
export function grammarSentences(p: GrammarPattern): Example[] {
  return [...p.examples, ...(p.practice ?? [])];
}

/**
 * Các kiểu bài dùng được cho một phần: trợ từ không có "Mẫu → Nghĩa" vì mẫu trùng nhau;
 * không có câu nào kèm nghĩa tiếng Việt thì bỏ "Dịch câu"; không có câu nào (bảng ôn nhanh) thì chỉ còn "Mẫu → Nghĩa".
 */
export function grammarModesFor(section: GrammarSection) {
  const hasSentence = section.patterns.some((p) => grammarSentences(p).length > 0);
  const hasVi = section.patterns.some((p) => grammarSentences(p).some((e) => e.vi));
  return grammarQuizModes.filter((m) => {
    if (m.id === 'mau-nghia') return section.part !== 'tro-tu' && section.patterns.length > 0;
    return m.id === 'dich-cau' ? hasVi : hasSentence;
  });
}

export function buildGrammarQuestions(
  section: GrammarSection,
  partSections: GrammarSection[],
  mode: GrammarQuizMode,
  count: number,
  rand: () => number = Math.random,
): ChoiceQuestion[] {
  type Item = { s: GrammarSection; p: GrammarPattern };
  const own: Item[] = section.patterns.map((p) => ({ s: section, p }));
  const others: Item[] = partSections.filter((s) => s.id !== section.id).flatMap((s) => s.patterns.map((p) => ({ s, p })));
  const label = (x: Item) => patternLabel(x.s, x.p);

  if (mode === 'mau-nghia') {
    return sample(own, count, rand).map((x) => ({
      key: `${section.id}-${x.p.no}`,
      prompt: x.p.pattern,
      promptJp: true,
      explain: `${x.p.pattern}: ${x.p.meaning}${x.p.note ? ` (${x.p.note})` : ''}`,
      ...choice(x.p.meaning, distractors(x, [own, others], (y) => y.p.meaning, rand), rand),
    }));
  }

  const examples = own.flatMap((x) => grammarSentences(x.p).map((e, i) => ({ ...x, e, key: `${section.id}-${x.p.no}-${i}` })));
  const allExamples = [...examples, ...others.flatMap((x) => grammarSentences(x.p).map((e) => ({ ...x, e, key: '' })))];
  // "Dịch câu" chỉ hỏi những câu có nghĩa tiếng Việt.
  const asked = mode === 'dich-cau' ? examples.filter((x) => x.e.vi) : examples;
  return sample(asked, count, rand).map((x) => {
    const base = {
      key: x.key,
      prompt: x.e.jp,
      promptJp: true,
      promptLong: true,
      speakText: x.e.jp,
      explain: x.e.vi ? `${label(x)} — ${x.e.vi}` : label(x),
    };
    if (mode === 'dich-cau') {
      return { ...base, ...choice(x.e.vi, distractors(x, [examples, allExamples], (y) => y.e.vi, rand), rand) };
    }
    return { ...base, optionsJp: section.part !== 'tro-tu', ...choice(label(x), distractors(x, [own, others], label, rand), rand) };
  });
}

// ─── Bảng chữ cái ───────────────────────────────────────────────────────────

export function buildKanaQuestions(chars: KanaChar[], count: number, rand: () => number = Math.random): ChoiceQuestion[] {
  return sample(chars, count, rand).map((k, i) => {
    // ぢ/じ và づ/ず cùng romaji: loại khỏi đáp án nhiễu để không có hai đáp án đúng.
    const others = [...new Set(chars.map((c) => c.romaji).filter((r) => r !== k.romaji))];
    const options = shuffle([k.romaji, ...sample(others, 3, rand)], rand);
    return {
      key: `${k.char}-${i}`,
      prompt: k.char,
      promptJp: true,
      speakText: k.char,
      options,
      answer: options.indexOf(k.romaji),
      explain: `${k.char} đọc là "${k.romaji}"`,
    };
  });
}
