import type { KanaChar } from '../data/kana';
import type { GrammarLesson, Word } from '../data/types';
import { sample, shuffle } from './random';

export interface ChoiceQuestion {
  key: string;
  /** Nội dung câu hỏi hiển thị lớn */
  prompt: string;
  /** true nếu prompt là tiếng Nhật (dùng font tiếng Nhật, cỡ lớn) */
  promptJp?: boolean;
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

export type VocabQuizMode = 'jp-vi' | 'vi-jp' | 'nghe';

export const vocabQuizModes: { id: VocabQuizMode | 'go-tu'; label: string; desc: string }[] = [
  { id: 'jp-vi', label: 'Nhật → Việt', desc: 'Nhìn từ tiếng Nhật, chọn nghĩa' },
  { id: 'vi-jp', label: 'Việt → Nhật', desc: 'Nhìn nghĩa, chọn từ tiếng Nhật' },
  { id: 'nghe', label: 'Nghe', desc: 'Nghe phát âm, chọn nghĩa' },
  { id: 'go-tu', label: 'Gõ cách đọc', desc: 'Gõ romaji hoặc kana' },
];

export function wordLabel(w: Word): string {
  return w.word === w.kana ? w.word : `${w.word}（${w.kana}）`;
}

export function wordSummary(w: Word): string {
  return `${wordLabel(w)} · ${w.romaji} · ${w.meaning}`;
}

function distractors(target: Word, setWords: Word[], pool: Word[], value: (w: Word) => string, rand: () => number): string[] {
  const seen = new Set([value(target)]);
  const out: string[] = [];
  for (const source of [shuffle(setWords, rand), shuffle(pool, rand)]) {
    for (const w of source) {
      const v = value(w);
      if (seen.has(v)) continue;
      seen.add(v);
      out.push(v);
      if (out.length === 3) return out;
    }
  }
  return out;
}

export function buildVocabQuestions(
  setWords: Word[],
  pool: Word[],
  mode: VocabQuizMode,
  count: number,
  rand: () => number = Math.random,
): ChoiceQuestion[] {
  return sample(setWords, count, rand).map((w) => {
    const value = mode === 'vi-jp' ? wordLabel : (x: Word) => x.meaning;
    const options = shuffle([value(w), ...distractors(w, setWords, pool, value, rand)], rand);
    const answer = options.indexOf(value(w));
    const base = { key: w.id, options, answer, explain: wordSummary(w), speakText: w.kana };
    if (mode === 'jp-vi') {
      return { ...base, prompt: w.word, promptJp: true, hint: w.word === w.kana ? undefined : w.kana };
    }
    if (mode === 'vi-jp') {
      return { ...base, prompt: w.meaning, optionsJp: true };
    }
    return { ...base, prompt: w.word, promptJp: true, hint: w.word === w.kana ? undefined : w.kana, listening: true };
  });
}

export function buildGrammarQuestions(lesson: GrammarLesson): ChoiceQuestion[] {
  return lesson.quiz.map((q, i) => ({
    key: `np${lesson.id}-${i}`,
    prompt: q.question,
    promptJp: true,
    options: q.options,
    optionsJp: true,
    answer: q.answer,
    explain: q.explain,
  }));
}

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
