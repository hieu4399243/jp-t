import { describe, expect, it } from 'vitest';
import { allKana, kanaTables, toKatakana } from '../data/kana';
import { findSet, levelTabs } from '../data/level';
import { levels, roadmap } from '../data/levels';
import { UNKNOWN_SLUG } from '../lib/router';
import { coBan } from '../data/co-ban';
import { hanvietOf, n5 } from '../data/n5';

const kanaOnly = /^[ぁ-ゖァ-ヺー～]+(\/[ぁ-ゖァ-ヺー～]+)*$/;
const hiraganaReading = /^[ぁ-ゖ・]+$/;
const katakanaReading = /^[ァ-ヺー]+$/;

describe('cấp độ', () => {
  it('lộ trình đủ N5 → N1, mọi cấp đã có đều nằm trên lộ trình', () => {
    expect(roadmap.map((s) => s.label)).toEqual(['Cơ bản', 'N5', 'N4', 'N3', 'N2', 'N1']);
    for (const l of levels) expect(roadmap.find((s) => s.id === l.id)?.level).toBe(l);
  });

  it('mã từ, mã chữ Hán có tiền tố cấp độ và không trùng giữa các cấp', () => {
    const ids = levels.flatMap((l) => [...l.words, ...l.kanji].map((x) => x.id));
    expect(new Set(ids).size).toBe(ids.length);
    for (const l of levels) for (const x of [...l.words, ...l.kanji]) expect(x.id.startsWith(`${l.id}:`), x.id).toBe(true);
  });
});

describe.each(levels.map((l) => [l.label, l] as const))('%s', (_label, level) => {
  const { vocabSets, words: allWords, kanji: kanjiList, kanjiSets, radicals, grammarParts, grammarSections, analyses } = level;

  it('có ít nhất một mục học', () => {
    expect(levelTabs(level).length).toBeGreaterThan(0);
  });

  it('slug bộ từ không trùng', () => {
    const slugs = vocabSets.map((s) => s.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    // Slug của trang "Từ chưa thuộc" được giữ riêng.
    expect(slugs).not.toContain(UNKNOWN_SLUG);
  });

  it.each(allWords.map((w) => [`${w.id} ${w.word}`, w] as const))('%s có đủ trường hợp lệ', (_id, w) => {
    expect(w.word.trim()).not.toBe('');
    expect(w.meaning.trim()).not.toBe('');
    expect(w.kana).toMatch(kanaOnly);
    // Romaji sinh tự động: không được sót kana chưa chuyển.
    expect(w.romaji).toMatch(/^[a-z' ~/]+$/);
    if (w.example) {
      expect(w.example.jp).toBeTruthy();
      expect(w.example.vi).toBeTruthy();
    }
  });

  it('mỗi bộ có ít nhất 4 nghĩa khác nhau để làm trắc nghiệm', () => {
    for (const s of vocabSets) expect(new Set(s.words.map((w) => w.meaning)).size, s.slug).toBeGreaterThanOrEqual(4);
  });

  it('chữ Hán: số thứ tự không trùng, tăng dần, mỗi chữ là một ký tự', () => {
    const nos = kanjiList.map((k) => k.no);
    expect(nos).toEqual([...nos].sort((a, b) => a - b));
    expect(new Set(nos).size).toBe(nos.length);
    for (const k of kanjiList) expect([...k.char], k.id).toHaveLength(1);
  });

  it.each(kanjiList.map((k) => [`${k.id} ${k.char}`, k] as const))('%s: âm đọc và từ ví dụ hợp lệ', (_id, k) => {
    for (const r of k.on) expect(r).toMatch(katakanaReading);
    for (const r of k.kun) expect(r).toMatch(hiraganaReading);
    expect(k.on.length + k.kun.length).toBeGreaterThan(0);
    expect(k.words.length).toBeGreaterThan(0);
    for (const w of k.words) expect(w.kana).toMatch(kanaOnly);
  });

  it('các bộ chữ Hán phủ đủ mọi chữ, mỗi chữ một lần', () => {
    const ids = kanjiSets.flatMap((s) => s.kanji.map((k) => k.id));
    expect(ids).toEqual(kanjiList.map((k) => k.id));
    for (const s of kanjiSets) expect(s.kanji.length).toBeGreaterThanOrEqual(10);
  });

  it('bộ thủ đủ trường, không trùng', () => {
    for (const r of radicals) {
      expect(r.hanviet, r.chars).not.toBe('');
      expect(r.meaning, r.chars).not.toBe('');
    }
    expect(new Set(radicals.map((r) => r.chars)).size).toBe(radicals.length);
  });

  it('ngữ pháp: mã bài không trùng và thuộc một phần hợp lệ', () => {
    const ids = grammarSections.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    const parts = grammarParts.map((p) => p.id);
    for (const s of grammarSections) expect(parts).toContain(s.part);
  });

  it.each(grammarSections.map((s) => [s.id, s] as const))('ngữ pháp %s: bảng và mẫu câu hợp lệ', (_id, s) => {
    for (const t of s.tables) {
      expect(t.rows.length, t.title).toBeGreaterThan(1);
      for (const row of t.rows) expect(row, t.title).toHaveLength(t.rows[0].length);
    }
    const nos = s.patterns.map((p) => p.no);
    expect(new Set(nos).size).toBe(nos.length);
    for (const p of s.patterns) {
      expect(p.examples.length, p.no).toBeGreaterThan(0);
      for (const e of p.examples) {
        expect(e.jp).toMatch(/[ぁ-ゖァ-ヺ一-鿿]/);
        expect(e.vi, e.jp).not.toBe('');
      }
    }
  });

  it.each(analyses.map((a) => [a.id, a] as const))('phân tích %s: đủ hai cột và nội dung', (_id, a) => {
    expect(a.columns[0].title).not.toBe('');
    expect(a.columns[1].title).not.toBe('');
    expect(a.rows.length).toBeGreaterThan(0);
    for (const row of a.rows) {
      const blocks = [...(row.shared ?? []), ...row.left, ...row.right];
      expect(blocks.length).toBeGreaterThan(0);
      for (const b of blocks) expect(b.text).not.toBe('');
    }
  });

  it('số bài phân tích liên tục từ 1', () => {
    expect(analyses.map((a) => a.no)).toEqual(analyses.map((_, i) => i + 1));
  });
});

describe('N5 theo sách', () => {
  const set = (slug: string) => findSet(n5, slug)!;

  it('Kiến thức cơ bản là chặng riêng, N5 còn bốn mục như trong sách', () => {
    expect(levelTabs(coBan)).toEqual(['co-ban']);
    expect(findSet(coBan, 'chao-hoi')!.words).toHaveLength(24);
    expect(findSet(coBan, 'chao-hoi')!.words[0].id).toBe('co-ban:chao-hoi-01');
    expect(levelTabs(n5)).toEqual(['chu-han', 'tu-vung', 'ngu-phap', 'phan-tich']);
    expect(findSet(n5, 'chao-hoi')).toBeUndefined();
    for (const part of ['chu-de', 'tu-loai', 'so-dem', 'thoi-gian'] as const) {
      expect(
        n5.vocabSets.some((s) => s.part === part),
        part,
      ).toBe(true);
    }
  });

  it('động từ có thể ます, từ katakana có từ gốc', () => {
    for (const slug of ['dong-tu-1', 'dong-tu-2', 'dong-tu-3']) {
      for (const w of set(slug).words) expect(w.masu, w.word).toMatch(/ます$/);
    }
    const kata = set('katakana').words;
    expect(kata.filter((w) => w.origin).length).toBeGreaterThan(kata.length * 0.9);
  });

  it('bảng số đếm chỉ luyện cách đọc, bảng thứ trong tuần luyện cả nghĩa', () => {
    expect(set('do-vat').readingOnly).toBe(true);
    expect(set('thu').readingOnly).toBeUndefined();
    expect(set('do-vat').words[0].meaning).toBe('Mấy cái?');
    expect(set('thon-dai').words.find((w) => w.word === '3本')).toMatchObject({
      id: 'n5:thon-dai-04',
      kana: 'さんぼん',
      meaning: '3 cái (vật thon dài)',
    });
  });

  it('âm Hán Việt ghép từ danh sách chữ Hán', () => {
    expect(hanvietOf('学生')).toBe('Học Sinh');
    expect(hanvietOf('食べる')).toBe('Thực');
    expect(hanvietOf('すし')).toBeUndefined();
    expect(n5.words.find((w) => w.word === '学生')?.hanviet).toBe('Học Sinh');
  });

  it('bộ thủ có đánh dấu bộ thường gặp, chữ Hán chia bộ 20 chữ', () => {
    expect(n5.radicals.length).toBeGreaterThanOrEqual(180);
    expect(n5.radicals.filter((r) => r.common).length).toBeGreaterThan(30);
    expect(n5.kanji[0].id).toBe('n5:kj-001');
    expect(n5.kanjiSets[0].slug).toBe('001-020');
  });
});

describe('bảng chữ cái', () => {
  it('đủ số chữ', () => {
    expect(allKana('hiragana', ['basic'])).toHaveLength(46);
    expect(allKana('hiragana', ['dakuten'])).toHaveLength(25);
    expect(allKana('hiragana', ['youon'])).toHaveLength(33);
    expect(allKana('katakana')).toHaveLength(104);
  });

  it('chuyển hiragana sang katakana', () => {
    expect(toKatakana('あいうえお')).toBe('アイウエオ');
    expect(toKatakana('きゃ・ん')).toBe('キャ・ン');
    expect(kanaTables('katakana')[0].rows[0][0]).toEqual({ char: 'ア', romaji: 'a' });
  });

  it('romaji không bị thiếu', () => {
    for (const k of allKana('hiragana')) expect(k.romaji).toMatch(/^[a-z]+$/);
  });
});
