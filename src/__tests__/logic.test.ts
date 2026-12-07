import { describe, expect, it } from 'vitest';
import { allKana } from '../data/kana';
import { allWords, topicSets } from '../data/vocab';
import { grammarLessons } from '../data/grammar';
import { checkReading, normalizeRomaji } from '../lib/answer';
import { buildGrammarQuestions, buildKanaQuestions, buildVocabQuestions, wordLabel } from '../lib/quiz';
import { parseRoute, routeToSearch, type Route } from '../lib/router';
import { findInSentence, fold } from '../lib/text';

describe('chấm câu trả lời gõ', () => {
  it('chấp nhận romaji và kana', () => {
    expect(checkReading('taberu', 'たべる', 'taberu')).toBe('correct');
    expect(checkReading('TABERU ', 'たべる', 'taberu')).toBe('correct');
    expect(checkReading('たべる', 'たべる', 'taberu')).toBe('correct');
    expect(checkReading('タベル', 'たべる', 'taberu')).toBe('correct');
    expect(checkReading('benkyousuru', 'べんきょうする', 'benkyou suru')).toBe('correct');
    expect(checkReading('benkyō suru', 'べんきょうする', 'benkyou suru')).toBe('correct');
  });

  it('báo "gần đúng" khi chỉ sai trường âm', () => {
    expect(checkReading('benkyo suru', 'べんきょうする', 'benkyou suru')).toBe('close');
    expect(checkReading('okii', 'おおきい', 'ookii')).toBe('close');
  });

  it('báo sai khi khác hẳn hoặc để trống', () => {
    expect(checkReading('nomu', 'たべる', 'taberu')).toBe('wrong');
    expect(checkReading('   ', 'たべる', 'taberu')).toBe('wrong');
  });

  it('chuẩn hoá romaji', () => {
    expect(normalizeRomaji("Ohayō gozaimasu")).toBe('ohayougozaimasu');
  });
});

/** Bộ sinh số ngẫu nhiên cố định để test lặp lại được. */
function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

describe('sinh câu hỏi', () => {
  const set = topicSets[0];

  it.each(['jp-vi', 'vi-jp', 'nghe'] as const)('chế độ %s: 4 đáp án khác nhau, đúng 1 đáp án', (mode) => {
    const qs = buildVocabQuestions(set.words, allWords, mode, 10, seeded(42));
    expect(qs).toHaveLength(10);
    expect(new Set(qs.map((q) => q.key)).size).toBe(10);
    for (const q of qs) {
      const w = set.words.find((x) => x.id === q.key)!;
      expect(q.options).toHaveLength(4);
      expect(new Set(q.options).size).toBe(4);
      expect(q.options[q.answer]).toBe(mode === 'vi-jp' ? wordLabel(w) : w.meaning);
    }
  });

  it('vẫn đủ đáp án nhiễu khi chỉ ôn 1 câu sai', () => {
    const [q] = buildVocabQuestions(set.words.slice(0, 1), allWords, 'jp-vi', 1, seeded(1));
    expect(new Set(q.options).size).toBe(4);
  });

  it('kana: không có hai đáp án cùng romaji (じ/ぢ, ず/づ)', () => {
    const pool = allKana('hiragana', ['dakuten']);
    for (let s = 1; s < 30; s++) {
      for (const q of buildKanaQuestions(pool, pool.length, seeded(s))) {
        expect(new Set(q.options).size).toBe(4);
        expect(q.options.filter((o) => o === q.options[q.answer])).toHaveLength(1);
      }
    }
  });

  it('ngữ pháp: giữ nguyên đáp án', () => {
    const qs = buildGrammarQuestions(grammarLessons[0]);
    expect(qs[0].options[qs[0].answer]).toBe('は');
  });
});

describe('định tuyến', () => {
  const routes: Route[] = [
    { page: 'hub', tab: 'tu-vung', script: 'hiragana' },
    { page: 'hub', tab: 'bang-chu-cai', script: 'katakana' },
    { page: 'vocab', slug: 'an-uong', mode: 'danh-sach' },
    { page: 'vocab', slug: 'n5', mode: 'flashcard' },
    { page: 'grammar', id: 3 },
  ];

  it.each(routes.map((r) => [routeToSearch(r), r] as const))('%s tạo và đọc lại khớp nhau', (search, r) => {
    expect(parseRoute(search)).toEqual(r);
  });

  it('URL lạ quay về trang Từ vựng', () => {
    expect(parseRoute('')).toEqual({ page: 'hub', tab: 'tu-vung', script: 'hiragana' });
    expect(parseRoute('?muc=abc')).toEqual({ page: 'hub', tab: 'tu-vung', script: 'hiragana' });
    expect(parseRoute('?tv=an-uong&che-do=xyz')).toEqual({ page: 'vocab', slug: 'an-uong', mode: 'danh-sach' });
  });
});

describe('xử lý văn bản', () => {
  it('tìm kiếm không dấu', () => {
    expect(fold('Bữa sáng')).toBe('bua sang');
    expect(fold('Đường')).toBe('duong');
  });

  it('tô đậm từ trong câu ví dụ, kể cả động từ đã chia', () => {
    const at = (s: string, w: string) => {
      const m = findInSentence(s, w);
      return m && s.slice(m.start, m.end);
    };
    expect(at('毎朝パンを食べます。', '食べる')).toBe('食べ');
    expect(at('図書館で勉強します。', '勉強する')).toBe('勉強');
    expect(at('お名前は何ですか。', '名前')).toBe('名前');
    expect(at('じゃあ、いただきます。', 'たべる')).toBeNull();
  });

  it('mọi câu ví dụ đều tìm thấy từ để tô đậm', () => {
    const missing = allWords.filter((w) => w.example && !findInSentence(w.example.jp, w.word)).map((w) => `${w.id} ${w.word}`);
    expect(missing).toEqual([]);
  });
});
