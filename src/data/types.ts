export type JlptLevel = 'N5' | 'N4';

export interface Example {
  /** Câu tiếng Nhật */
  jp: string;
  /** Nghĩa tiếng Việt */
  vi: string;
}

export interface Word {
  /** Mã duy nhất, dạng `<slug-bộ>-<số>` */
  id: string;
  /** Cách viết thông dụng (kanji hoặc kana) */
  word: string;
  /** Cách đọc bằng hiragana/katakana */
  kana: string;
  /** Phiên âm Hepburn, trường âm viết "ou", "uu"... như khi gõ bàn phím */
  romaji: string;
  /** Nghĩa tiếng Việt */
  meaning: string;
  /** Âm Hán Việt (nếu có kanji) */
  hanviet?: string;
  level: JlptLevel;
  example?: Example;
}

export interface VocabSet {
  slug: string;
  title: string;
  titleJp: string;
  description: string;
  icon: string;
  group: 'topic' | 'level';
  words: Word[];
}

export interface GrammarQuestion {
  /** Câu có chỗ trống, đánh dấu bằng ＿＿ */
  question: string;
  options: string[];
  /** Chỉ số đáp án đúng trong options */
  answer: number;
  explain: string;
}

export interface GrammarLesson {
  id: number;
  title: string;
  pattern: string;
  meaning: string;
  level: JlptLevel;
  notes: string[];
  examples: Example[];
  quiz: GrammarQuestion[];
}
