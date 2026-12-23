/** Hội thoại: mã tiến độ của từng câu, so câu người học tự gõ với câu trả lời mẫu. */
import { toKatakana } from '../data/kana';
import type { Example } from '../data/types';

/** Mã lưu "đã nhớ" của một câu hội thoại: `n4:ht-26-3` (câu thứ 3 bài 26). Thêm câu vào cuối bài để mã không lệch. */
export function kaiwaId(level: string, lesson: string, index: number): string {
  return `${level}:ht-${lesson}-${index + 1}`;
}

/** Một mảnh của câu mẫu: một chữ, hoặc một cụm chữ Hán có furigana. */
export interface AnswerSegment {
  text: string;
  reading?: string;
  /** true: câu người học gõ có mảnh này; false: thiếu; null: dấu câu, không tính */
  hit: boolean | null;
}

export interface AnswerMatch {
  segments: AnswerSegment[];
  /** Phần trăm câu mẫu (tính theo số âm) có trong câu người học gõ */
  score: number;
}

const punct = /[\s、。，．,.!?！？「」『』（）()・~～〜…:：;；"“”'’\-—/]/gu;

/** Chuẩn hoá để so: chữ toàn góc/nửa góc như nhau, hiragana = katakana, bỏ dấu câu và dấu cách. */
function norm(text: string): string[] {
  return [...toKatakana(text.normalize('NFKC')).replace(punct, '')];
}

function startsWith(chars: string[], at: number, part: string[]): boolean {
  return part.length > 0 && part.every((c, k) => chars[at + k] === c);
}

/**
 * So câu người học gõ với một câu mẫu (có furigana {漢字|かな}): tìm cách khớp nhiều âm nhất theo đúng thứ tự,
 * cụm chữ Hán thì gõ chữ Hán hay gõ cách đọc đều được. Không chấm đúng sai: câu mẫu chỉ là một cách trả lời.
 */
export function matchAnswer(typed: string, sample: string): AnswerMatch {
  const segments: AnswerSegment[] = [];
  for (const m of sample.matchAll(/\{([^{}|]+)\|([^{}|]+)\}|[\s\S]/gu)) {
    if (m[1]) segments.push({ text: m[1], reading: m[2], hit: false });
    else segments.push({ text: m[0], hit: norm(m[0]).length === 0 ? null : false });
  }
  const alts = segments.map((s) => (s.hit === null ? [] : [norm(s.text), ...(s.reading ? [norm(s.reading)] : [])]));
  const weight = segments.map((s) => (s.hit === null ? 0 : norm(s.reading ?? s.text).length));
  const u = norm(typed);
  const n = u.length;
  const m = segments.length;
  // best[i][j]: số âm khớp nhiều nhất giữa u[i..] và segments[j..]
  const best = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      let v = Math.max(i < n ? best[i + 1][j] : 0, best[i][j + 1]);
      for (const a of alts[j]) if (startsWith(u, i, a)) v = Math.max(v, weight[j] + best[i + a.length][j + 1]);
      best[i][j] = v;
    }
  }
  // Lần lại đường đi để đánh dấu mảnh đã khớp.
  let i = 0;
  let j = 0;
  while (j < m) {
    const a = alts[j].find((x) => startsWith(u, i, x) && best[i][j] === weight[j] + best[i + x.length][j + 1]);
    if (a && weight[j] > 0) {
      segments[j].hit = true;
      i += a.length;
      j++;
    } else if (best[i][j] === best[i][j + 1]) j++;
    else i++;
  }
  const total = weight.reduce((s, w) => s + w, 0);
  return { segments, score: total ? Math.round((best[0][0] / total) * 100) : 0 };
}

/** So với từng câu trả lời mẫu, lấy câu giống nhất. */
export function bestMatch(typed: string, answers: Example[]): { answer: Example; match: AnswerMatch } {
  return answers.map((answer) => ({ answer, match: matchAnswer(typed, answer.jp) })).reduce((a, b) => (b.match.score > a.match.score ? b : a));
}
