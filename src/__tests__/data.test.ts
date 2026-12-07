import { describe, expect, it } from 'vitest';
import { grammarLessons } from '../data/grammar';
import { allKana, kanaTables, toKatakana } from '../data/kana';
import { allWords, levelSets, topicSets } from '../data/vocab';

const kanaOnly = /^[ぁ-ゖァ-ーー]+$/;

describe('từ vựng', () => {
  it('mã từ không trùng', () => {
    const ids = allWords.map((w) => w.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('slug bộ từ không trùng', () => {
    const slugs = [...topicSets, ...levelSets].map((s) => s.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it.each(allWords.map((w) => [w.id, w] as const))('%s có đủ trường hợp lệ', (_id, w) => {
    expect(w.word.trim()).not.toBe('');
    expect(w.meaning.trim()).not.toBe('');
    expect(w.kana).toMatch(kanaOnly);
    expect(w.romaji).toMatch(/^[a-z]+( [a-z]+)*$/);
    expect(w.example?.jp).toBeTruthy();
    expect(w.example?.vi).toBeTruthy();
  });

  it('mỗi bộ chủ đề có ít nhất 4 nghĩa khác nhau để làm trắc nghiệm', () => {
    for (const s of topicSets) expect(new Set(s.words.map((w) => w.meaning)).size).toBeGreaterThanOrEqual(4);
  });

  it('bộ theo cấp độ gom đủ mọi từ', () => {
    expect(levelSets.reduce((n, s) => n + s.words.length, 0)).toBe(allWords.length);
  });
});

describe('ngữ pháp', () => {
  it('số bài liên tục từ 1', () => {
    expect(grammarLessons.map((l) => l.id)).toEqual(grammarLessons.map((_, i) => i + 1));
  });

  it.each(grammarLessons.map((l) => [l.id, l] as const))('bài %s: câu hỏi hợp lệ', (_id, l) => {
    expect(l.examples.length).toBeGreaterThan(0);
    for (const q of l.quiz) {
      expect(q.question).toContain('＿＿');
      expect(q.answer).toBeGreaterThanOrEqual(0);
      expect(q.answer).toBeLessThan(q.options.length);
      expect(new Set(q.options).size).toBe(q.options.length);
    }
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
