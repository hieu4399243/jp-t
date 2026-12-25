import { describe, expect, it } from 'vitest';
import { allKana, kanaTables, toKatakana } from '../data/kana';
import { findKaiwa, findKanjiSet, findSection, findSet, kanjiSetOf, levelTabs, ownSets, setOfWord } from '../data/level';
import { kanjiMeanings } from '../data/kanji-meanings';
import { partsOf, strokeCount } from '../lib/strokes';
import { levels, roadmap } from '../data/levels';
import { UNKNOWN_SLUG } from '../lib/router';
import { coBan } from '../data/co-ban';
import { n2 } from '../data/n2';
import { n3 } from '../data/n3';
import { hanvietOf as hanvietN4, n4 } from '../data/n4';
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
    for (const ex of [...(w.example ? [w.example] : []), ...(w.moreExamples ?? [])]) {
      expect(ex.jp).toBeTruthy();
      expect(ex.vi).toBeTruthy();
    }
    if (w.moreExamples) expect(w.example).toBeDefined();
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
    // Bộ chia theo số (N5) có 20 chữ; bộ theo bài (N4) có 7–14 chữ.
    for (const s of kanjiSets) expect(s.kanji.length, s.slug).toBeGreaterThanOrEqual(5);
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
      // Mẫu chỉ là bảng chia (ví dụ cách nối với 〜んです) thì không cần câu ví dụ.
      expect(p.examples.length + (p.tables?.length ?? 0), p.no).toBeGreaterThan(0);
      for (const e of p.examples) {
        expect(e.jp).toMatch(/[ぁ-ゖァ-ヺ一-鿿]/);
        // Sách N3 chỉ in câu ví dụ tiếng Nhật; khi đó mẫu phải có bài dịch (câu có cả hai thứ tiếng) để làm trắc nghiệm.
        if (!p.practice) expect(e.vi, e.jp).not.toBe('');
      }
      for (const e of p.practice ?? []) {
        expect(e.jp, `${p.no} ${e.vi}`).toMatch(/[ぁ-ゖァ-ヺ一-鿿]/);
        expect(e.vi, `${p.no} ${e.jp}`).not.toBe('');
      }
      for (const f of p.forms ?? []) expect(f, p.no).toMatch(/[ぁ-ゖァ-ヺ一-鿿]/);
      for (const t of [...(p.tables ?? []), ...(p.endTables ?? [])]) {
        expect(t.rows.length, `${p.no} ${t.title}`).toBeGreaterThan(1);
        for (const row of t.rows) expect(row, `${p.no} ${t.title}`).toHaveLength(t.rows[0].length);
      }
      for (const pt of p.points ?? []) {
        expect(pt.text || pt.examples.length, p.no).toBeTruthy();
        for (const e of pt.examples) expect(e.jp, p.no).toMatch(/[ぁ-ゖァ-ヺ一-鿿]/);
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

  it('Kiến thức cơ bản là chặng riêng, N5 còn bốn mục như trong sách, thêm hội thoại', () => {
    expect(levelTabs(coBan)).toEqual(['co-ban']);
    expect(findSet(coBan, 'chao-hoi')!.words).toHaveLength(24);
    expect(findSet(coBan, 'chao-hoi')!.words[0].id).toBe('co-ban:chao-hoi-01');
    expect(levelTabs(n5)).toEqual(['chu-han', 'tu-vung', 'ngu-phap', 'hoi-thoai', 'phan-tich']);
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

  it('bộ thủ có đánh dấu bộ thường gặp, chữ Hán chia nhóm 10 chữ', () => {
    expect(n5.radicals.length).toBeGreaterThanOrEqual(180);
    expect(n5.radicals.filter((r) => r.common).length).toBeGreaterThan(30);
    expect(n5.kanji[0].id).toBe('n5:kj-001');
    expect(n5.kanjiSets[0].slug).toBe('001-010');
    // Chia theo số thứ tự trong sách; sách thiếu vài số nên có nhóm ít hơn 10 chữ.
    expect(n5.kanjiSets.slice(0, -1).every((s) => s.kanji.length >= 8 && s.kanji.length <= 10)).toBe(true);
    expect(n5.kanjiSets.flatMap((s) => s.kanji)).toEqual(n5.kanji);
    // Đường dẫn cũ (bộ 20 chữ) mở nhóm chứa chữ đầu của bộ cũ.
    expect(findKanjiSet(n5, '001-020')?.slug).toBe('001-010');
    expect(findKanjiSet(n5, '021-040')?.slug).toBe('021-030');
    expect(findKanjiSet(n5, '999-999')).toBeUndefined();
    expect(kanjiSetOf(n5, 'n5:kj-015')?.slug).toBe('011-020');
  });
});

describe('N4 theo tài liệu', () => {
  it('bốn mục: chữ Hán, từ vựng theo bài 15–33, ngữ pháp 137 mẫu, hội thoại', () => {
    expect(levelTabs(n4)).toEqual(['chu-han', 'tu-vung', 'ngu-phap', 'hoi-thoai']);
    const lessons = Array.from({ length: 19 }, (_, i) => `bai-${i + 15}`);
    expect(ownSets(n4).map((s) => s.slug)).toEqual(lessons);
    expect(n4.kanjiSets.map((s) => s.slug)).toEqual(lessons);
    for (const s of ownSets(n4)) expect(s.part).toBe('bai-hoc');
    expect(n4.words).toEqual(ownSets(n4).flatMap((s) => s.words));
    expect(n4.words).toHaveLength(847);
    expect(n4.kanji).toHaveLength(202);
    const nos = n4.grammarSections.flatMap((s) => s.patterns.map((p) => p.no));
    expect(nos).toEqual(Array.from({ length: 137 }, (_, i) => String(i + 1).padStart(3, '0')));
  });

  it('loại từ theo ký hiệu của sách, âm Hán Việt dùng cả chữ Hán N5', () => {
    const known = /^(N|V I|V II|V III|Aい|Aな|Adv|Exp)(\/(N|V I|V II|V III|Aい|Aな|Adv|Exp))*$/;
    for (const w of n4.words) if (w.pos) expect(w.pos, w.word).toMatch(known);
    expect(n4.words.filter((w) => w.pos).length).toBeGreaterThan(n4.words.length * 0.95);
    // 動 là chữ N4, 物 là chữ N5; 協 không có trong danh sách nên 協力 không tính được.
    expect(hanvietN4('動物')).toBe('Động Vật');
    expect(hanvietN4('（～を）中止（する）')).toBe('Trung Chỉ');
    expect(hanvietN4('協力')).toBeUndefined();
  });

  it('từ theo bài còn được gom theo chủ đề và theo loại từ: mỗi từ nằm đúng một nhóm mỗi cách gom', () => {
    const ids = n4.words.map((w) => w.id).sort();
    for (const part of ['chu-de', 'tu-loai'] as const) {
      const groups = n4.vocabSets.filter((s) => s.part === part);
      for (const g of groups) {
        expect(g.grouped, g.slug).toBe(true);
        expect(g.words.length, g.slug).toBeGreaterThan(0);
      }
      expect(groups.flatMap((g) => g.words.map((w) => w.id)).sort(), part).toEqual(ids);
    }
    expect(n4.vocabSets.filter((s) => s.part === 'chu-de')).toHaveLength(21);
    expect(n4.vocabSets.filter((s) => s.part === 'tu-loai').map((s) => [s.slug, s.words.length])).toEqual([
      ['danh-tu', 408],
      ['dong-tu-1', 141],
      ['dong-tu-2', 64],
      ['dong-tu-3', 87],
      ['tinh-tu-i', 40],
      ['tinh-tu-na', 23],
      ['pho-tu', 43],
      ['cum-tu', 41],
    ]);
    // Bộ gom dùng lại chính từ của bài: tiến độ tính chung; tra từ vẫn trả về bộ theo bài.
    const topic = (slug: string) => findSet(n4, slug)!.words.map((w) => w.word);
    expect(topic('an-uong')).toContain('（お）刺身');
    expect(topic('quan-ao')).toContain('（～を）取る');
    expect(topic('hoc-tap')).toContain('100点を取る');
    expect(setOfWord(n4, findSet(n4, 'kinh-ngu')!.words[0].id)?.part).toBe('bai-hoc');
  });

  it('chữ Hán theo bài có âm Hán Việt và từ ví dụ', () => {
    expect(n4.kanji[0]).toMatchObject({ id: 'n4:kj-001', char: '力', hanviet: 'LỰC', on: ['リョク', 'リキ'], kun: ['ちから'] });
    expect(n4.kanjiSets[0].kanji.map((k) => k.char).join('')).toBe('力動働知短医皿血');
    for (const k of n4.kanji) expect(k.hanviet, k.char).toMatch(/^[A-ZÀ-ỸĐ ]+$/);
  });
});

describe('N3 theo giáo trình Gungun Joutatsu', () => {
  // 9 chương, chương 1–8 có 3 bài, chương 9 có 2 bài.
  const lessons = Array.from({ length: 9 }, (_, i) => i + 1).flatMap((c) =>
    Array.from({ length: c < 9 ? 3 : 2 }, (_, j) => `c${c}-bai-${j + 1}`),
  );

  const lessonSets = n3.vocabSets.filter((s) => s.part === 'bai-hoc');

  it('bốn mục, mỗi bài một bộ từ, một bộ chữ Hán, một bài ngữ pháp', () => {
    expect(levelTabs(n3)).toEqual(['chu-han', 'tu-vung', 'ngu-phap', 'doc-hieu']);
    expect(lessonSets.map((s) => s.slug)).toEqual(lessons);
    expect(n3.kanjiSets.map((s) => s.slug)).toEqual(lessons);
    expect(n3.grammarSections.map((s) => s.id)).toEqual(lessons);
    expect(lessonSets.map((s) => s.words.length)).toEqual([
      87, 75, 84, 78, 73, 76, 74, 77, 73, 73, 68, 71, 73, 76, 79, 83, 71, 80, 79, 77, 87, 88, 82, 87, 79, 73,
    ]);
    expect(lessonSets.flatMap((s) => s.words)).toHaveLength(2023);
    expect(n3.kanjiSets.map((s) => s.kanji.length)).toEqual([
      12, 13, 12, 13, 14, 13, 14, 13, 14, 14, 14, 14, 13, 13, 14, 14, 14, 14, 12, 13, 12, 12, 12, 12, 11, 11,
    ]);
    expect(n3.kanji).toHaveLength(337);
    expect(n3.kanji.at(-1)!.id).toBe('n3:kj-337');
    expect(n3.grammarSections.map((s) => s.patterns.length)).toEqual([
      7, 6, 7, 7, 7, 6, 6, 6, 6, 5, 5, 6, 5, 5, 6, 6, 6, 6, 6, 6, 6, 6, 6, 7, 6, 6,
    ]);
    expect(n3.grammarParts.map((p) => p.id)).toEqual(['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9']);
    for (const p of n3.grammarParts) expect(n3.grammarSections.some((s) => s.part === p.id), p.id).toBe(true);
  });

  it('từ vựng: loại từ theo sách, âm Hán Việt ghi trong sách, nhiều câu ví dụ', () => {
    const code = '(N|V|Aい|Aな|Nする|PT|LT|Tiền tố|Hậu tố|Định ngữ)';
    const known = new RegExp(`^${code}(/${code})*$`);
    for (const w of n3.words) expect(w.pos, w.word).toMatch(known);
    const word = (w: string) => n3.words.find((x) => x.word === w)!;
    expect(word('次回')).toMatchObject({ kana: 'じかい', hanviet: 'Thứ Hồi', pos: 'N' });
    expect(word('最後').moreExamples).toHaveLength(2);
    expect([word('開く').example, ...word('開く').moreExamples!].map((e) => e!.jp)).toEqual([
      '自動ドアが開く。',
      '店は朝9時に開く。',
      'チューリップの花が開く。',
      'カーテンを開く。',
      'ネットでオンラインショップを開く。',
    ]);
    // Từ chỉ có kana: sách không ghi âm Hán Việt.
    expect(word('ぎりぎり').hanviet).toBeUndefined();
    // Chương 2–9: từ có hai cách đọc, từ bị ngắt dòng trong sách, âm Hán Việt in nhầm đã sửa.
    expect(word('描く')).toMatchObject({ kana: 'かく/えがく', hanviet: 'Miêu', pos: 'V' });
    expect(word('コミュニケーション')).toMatchObject({ kana: 'コミュニケーション', pos: 'N' });
    expect(word('失礼')).toMatchObject({ hanviet: 'Thất Lễ', pos: 'N/Nする/Aな' });
    expect(word('再～')).toMatchObject({ kana: 'さい～', hanviet: 'Tái', pos: 'Tiền tố' });
    expect(word('入門').moreExamples).toHaveLength(1);
  });

  it('chữ Hán có câu chuyện gợi nhớ và âm đọc như sách', () => {
    expect(n3.kanji[0]).toMatchObject({ id: 'n3:kj-001', char: '回', hanviet: 'HỒI', on: ['カイ', 'エ'], kun: ['まわ・る', 'まわ・す'] });
    expect(n3.kanji[0].story).toContain('**XOAY 回**');
    for (const k of n3.kanji) {
      // 舌 trong sách không có câu chuyện; 込 là chữ Nhật tự tạo, không có âm Hán Việt.
      if (k.char !== '舌') expect(k.story, k.char).toMatch(/\S/);
      if (k.char !== '込') expect(k.hanviet, k.char).toMatch(/^[A-ZÀ-ỸĐ]+( [A-ZÀ-ỸĐ]+)*(, [A-ZÀ-ỸĐ]+)*$/);
    }
    const kj = (c: string) => n3.kanji.find((k) => k.char === c)!;
    expect(kj('伝').hanviet).toBe('TRUYỀN, TRUYỆN');
    expect(kj('吸').on).toEqual(['キュウ']);
    expect(kj('由').story).toContain('**LÝ DO 由**');
    expect(kj('刊').words[0]).toEqual({ word: '週刊誌', kana: 'しゅうかんし', meaning: 'tạp chí tuần, tạp chí xuất bản hàng tuần' });
    const ware = n3.kanji.find((k) => k.char === '割')!.words[0];
    expect(ware).toEqual({ word: '（が）割れる', kana: 'われる', meaning: 'vỡ, bể, nứt ra, chia tách' });
  });

  it('ngữ pháp: mỗi mẫu có công thức, giải thích trước ví dụ và bài dịch kèm đáp án', () => {
    for (const s of n3.grammarSections) {
      for (const p of s.patterns) {
        expect((p.forms?.length ?? 0) + (p.tables?.length ?? 0), `${s.id} ${p.pattern}`).toBeGreaterThan(0);
        expect(p.pointsFirst, `${s.id} ${p.pattern}`).toBe(true);
        expect(p.examples.length, `${s.id} ${p.pattern}`).toBeGreaterThan(0);
        // Chỉ mẫu ～向き (7·3) sách không có bài dịch.
        if (p.pattern !== '～向き') expect(p.practice?.length, `${s.id} ${p.pattern}`).toBeGreaterThan(0);
        // Bản chép từ PDF không còn sót chữ đánh số của sách hay dấu ruby lẫn vào câu.
        for (const e of [...p.examples, ...(p.practice ?? [])]) expect(e.jp, `${s.id} ${p.pattern}`).not.toMatch(/[⓵-⓾❶-❿]/);
      }
    }
    const section = (id: string) => n3.grammarSections.find((s) => s.id === id)!;
    // Mẫu có hai cách dùng ❶ ❷: tiêu đề cách dùng là ý in đậm, ví dụ và bài dịch đánh số liên tiếp.
    const toshite = section('c2-bai-2').patterns[6];
    expect(toshite).toMatchObject({ pattern: '～として', meaning: 'Với tư cách, vai trò/ Như là...' });
    expect(toshite.forms).toEqual(['N₁ ＋ **として**', 'N₁ ＋ **としての** ＋ N₂']);
    expect(toshite.practice!.map((q) => q.label)).toEqual(['①', '②', '③', '④', '⑤', '⑥']);
    // Bảng so sánh "Học mỗi ngày cùng Mori" ở cuối mẫu.
    expect(section('c9-bai-2').patterns[2].endTables![0].rows[0]).toEqual(['「～てから」', '「～以来」']);
    // Lỗi in của sách đã sửa.
    expect(section('c2-bai-3').patterns[5].practice![1].jp).toBe('遅れてはいけないので、早めに家を出ます。');
    const tokoro = n3.grammarSections[0].patterns[5];
    expect(tokoro.pattern).toBe('～ところだ');
    expect(tokoro.practice).toHaveLength(6);
    // Đáp án bài 2 trong sách bị đổi chỗ giữa mẫu ❷ và ❸: đã ghép lại theo nội dung.
    const tte2 = n3.grammarSections[1].patterns[1];
    expect(tte2.practice![0]).toMatchObject({ label: '①', jp: 'あの二人は付き合ってるって。' });
  });
});

describe('N3: từ trọng tâm và bảng ôn 110 ngữ pháp', () => {
  const keySets = n3.vocabSets.filter((s) => s.part === 'trong-tam');
  const known = [...n3.vocabSets.filter((s) => s.part === 'bai-hoc').flatMap((s) => s.words), ...n4.words, ...n5.words];

  it('đủ số từ của tài liệu; mỗi bộ không có mã trùng', () => {
    expect(keySets.map((s) => [s.slug, s.words.length])).toEqual([
      ['tt-dong-tu-1', 63],
      ['tt-dong-tu-2', 64],
      ['tt-dong-tu-3', 62],
      ['tt-dong-tu-4', 58],
      ['tt-dong-tu-5', 52],
      ['tt-danh-tu-1', 64],
      ['tt-danh-tu-2', 64],
      ['tt-danh-tu-3', 64],
      ['tt-danh-tu-4', 64],
      ['tt-danh-tu-5', 41],
      ['tt-tinh-tu-i', 25],
      ['tt-tinh-tu-na', 50],
      ['tt-pho-tu-1', 32],
      ['tt-pho-tu-2', 61],
      ['tt-katakana-1', 40],
      ['tt-katakana-2', 39],
    ]);
    for (const s of keySets) expect(new Set(s.words.map((w) => w.id)).size, s.slug).toBe(s.words.length);
  });

  it('từ đã có dùng chung mã và câu ví dụ; từ mới nằm trong n3.words đúng một lần', () => {
    const byId = new Map(known.map((w) => [w.id, w]));
    for (const s of keySets) {
      const extra = new Set(s.extra!.map((w) => w.id));
      for (const w of s.words) {
        if (extra.has(w.id)) expect(byId.has(w.id), w.word).toBe(false);
        else expect(w.example, w.word).toEqual(byId.get(w.id)!.example);
      }
    }
    expect(n3.words).toEqual(ownSets(n3).flatMap((s) => s.words));
    expect(new Set(n3.words.map((w) => w.id)).size).toBe(n3.words.length);
    const find = (slug: string, word: string) => findSet(n3, slug)!.words.find((w) => w.word === word)!;
    expect(find('tt-danh-tu-2', '原因').id).toBe(known.find((w) => w.word === '原因')!.id);
    expect(find('tt-dong-tu-1', '折れる').meaning).toBe('bị gãy');
    const speed = find('tt-katakana-1', 'スピード');
    expect(speed).toMatchObject({ origin: 'speed', pos: 'N', romaji: 'supiido' });
    expect(setOfWord(n3, speed.id)?.slug).toBe('tt-katakana-1');
  });

  it('bảng ôn: 110 mẫu liên tiếp trong 10 bài, tách khỏi 157 mẫu của sách', () => {
    const { sections } = n3.grammarReview!;
    expect(sections).toHaveLength(10);
    expect(sections.flatMap((s) => s.patterns.map((p) => p.no))).toEqual(Array.from({ length: 110 }, (_, i) => String(i + 1)));
    for (const s of sections) {
      expect(findSection(n3, s.id)).toBe(s);
      expect(n3.grammarSections).not.toContain(s);
    }
  });
});

describe('N2 theo giáo trình Gungun Joutatsu', () => {
  // 9 chương, chương 1–7 có 3 bài, chương 8–9 có 2 bài.
  const lessons = Array.from({ length: 9 }, (_, i) => i + 1).flatMap((c) =>
    Array.from({ length: c < 8 ? 3 : 2 }, (_, j) => `c${c}-bai-${j + 1}`),
  );

  it('bốn mục, mỗi bài một bộ từ, một bộ chữ Hán, một bài ngữ pháp', () => {
    expect(levelTabs(n2)).toEqual(['chu-han', 'tu-vung', 'ngu-phap', 'doc-hieu']);
    expect(ownSets(n2).map((s) => s.slug)).toEqual(lessons);
    expect(n2.kanjiSets.map((s) => s.slug)).toEqual(lessons);
    expect(n2.grammarSections.map((s) => s.id)).toEqual(lessons);
    expect(ownSets(n2).map((s) => s.words.length)).toEqual([
      89, 85, 84, 83, 79, 82, 82, 81, 83, 71, 73, 78, 78, 74, 75, 62, 80, 79, 72, 75, 81, 73, 77, 70, 77,
    ]);
    expect(n2.words).toHaveLength(1943);
    expect(n2.kanjiSets.map((s) => s.kanji.length)).toEqual([
      20, 18, 19, 20, 20, 19, 18, 20, 21, 20, 18, 21, 20, 19, 18, 19, 21, 19, 20, 21, 19, 20, 21, 21, 21,
    ]);
    expect(n2.kanji).toHaveLength(493);
    expect(n2.kanji.at(-1)!.id).toBe('n2:kj-493');
    expect(n2.grammarSections.map((s) => s.patterns.length)).toEqual([
      4, 6, 6, 6, 6, 5, 6, 6, 6, 5, 6, 5, 6, 6, 6, 7, 6, 4, 6, 6, 6, 5, 5, 6, 6,
    ]);
    expect(n2.grammarParts.map((p) => p.id)).toEqual(['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9']);
    for (const p of n2.grammarParts) expect(n2.grammarSections.some((s) => s.part === p.id), p.id).toBe(true);
  });

  it('từ vựng: loại từ theo sách, âm Hán Việt, từ có hai cách đọc', () => {
    const code = '(N|V|Aい|Aな|Nする|PT|Tiền tố|Hậu tố|Đơn vị đo)';
    const known = new RegExp(`^${code}(/${code})*$`);
    for (const w of n2.words) expect(w.pos, w.word).toMatch(known);
    const word = (w: string) => n2.words.find((x) => x.word === w)!;
    expect(word('お札')).toMatchObject({ kana: 'おさつ/おふだ', hanviet: 'Trát', pos: 'N' });
    expect(word('退屈')).toMatchObject({ kana: 'たいくつ', hanviet: 'Thoái Khuất', pos: 'N/Aな/Nする' });
    expect(word('上回る')).toMatchObject({ kana: 'うわまわる', pos: 'V' });
    // Ghi chú bị ngắt sang dòng câu ví dụ trong sách đã ghép lại.
    expect(word('快速').note).toContain('快速電車');
    expect(word('快速').moreExamples).toBeUndefined();
    expect(word('～丼').moreExamples!.length).toBeGreaterThan(1);
  });

  it('chữ Hán: âm đọc như sách, nghĩa JP-T soạn', () => {
    expect(n2.kanji[0]).toMatchObject({ id: 'n2:kj-001', char: '井', hanviet: 'TỈNH', on: ['ショウ', 'セイ'], kun: ['い'], meaning: 'giếng' });
    for (const k of n2.kanji) expect(k.hanviet, k.char).toMatch(/^[A-ZÀ-ỸĐ]+( [A-ZÀ-ỸĐ]+)*(, [A-ZÀ-ỸĐ]+)*$/);
    const kj = (c: string) => n2.kanji.find((k) => k.char === c)!;
    expect(kj('司').hanviet).toBe('TƯ, TI');
    // Cùng một chữ có hai cách đọc: chỉ ghi chữ một lần.
    expect(kj('抱').words[0]).toEqual({ word: '抱く', kana: 'だく/いだく', meaning: 'ôm, ôm ấp' });
  });

  it('ngữ pháp: mỗi mẫu có công thức, nghĩa, giải thích trước ví dụ và bài dịch kèm đáp án', () => {
    for (const s of n2.grammarSections) {
      for (const p of s.patterns) {
        expect(p.meaning, `${s.id} ${p.pattern}`).toMatch(/\S/);
        expect((p.forms?.length ?? 0) + (p.tables?.length ?? 0), `${s.id} ${p.pattern}`).toBeGreaterThan(0);
        expect(p.pointsFirst, `${s.id} ${p.pattern}`).toBe(true);
        expect(p.examples.length, `${s.id} ${p.pattern}`).toBeGreaterThan(0);
        expect(p.practice?.length, `${s.id} ${p.pattern}`).toBeGreaterThan(0);
        for (const e of [...p.examples, ...(p.practice ?? [])]) expect(e.jp, `${s.id} ${p.pattern}`).not.toMatch(/[⓵-⓾❶-❿]/);
        for (const q of p.practice ?? []) expect(q.vi, `${s.id} ${p.pattern}`).toMatch(/\S/);
      }
    }
    expect(n2.grammarSections.flatMap((s) => s.patterns)).toHaveLength(142);
    const first = n2.grammarSections[0].patterns[0];
    expect(first).toMatchObject({ pattern: '～に応じて', meaning: 'Tùy theo…/ Tương ứng với…' });
    expect(first.forms).toEqual(['N1 + に応じて', 'N1 + に応じた + N2']);
    // Sách chỉ ghi tiêu đề hai cách dùng: nghĩa ghép từ hai tiêu đề.
    const karashite = n2.grammarSections.find((s) => s.id === 'c9-bai-2')!.patterns.find((p) => p.pattern === '～からして')!;
    expect(karashite.meaning).toBe('Ngay cả/ ngay từ... / Xét từ góc độ.../ xét về mặt...');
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

describe('nghĩa và nét chữ Hán', () => {
  it.each([
    ['N5', n5],
    ['N4', n4],
    ['N3', n3],
    ['N2', n2],
  ] as const)('mọi chữ Hán %s đều có nghĩa', (_label, level) => {
    expect(level.kanji.filter((k) => !k.meaning).map((k) => k.char)).toEqual([]);
    for (const k of level.kanji) expect(k.meaning).toBe(k.meaning?.trim());
  });

  it('N3: nghĩa lấy từ câu chuyện không chỉ là âm Hán Việt', () => {
    const fromStory = n3.kanji.filter((k) => !kanjiMeanings.has(k.char));
    expect(fromStory.length).toBeGreaterThan(100);
    for (const k of fromStory) expect(k.meaning!.toLowerCase()).not.toBe(k.hanviet.toLowerCase());
  });

  it('mọi chữ Hán đều có dữ liệu nét KanjiVG', () => {
    for (const level of [n5, n4, n3, n2]) {
      expect(level.kanji.filter((k) => strokeCount(k.char) === undefined).map((k) => k.char)).toEqual([]);
    }
    expect(strokeCount('一')).toBe(1);
    expect(strokeCount('休')).toBe(6);
    expect(partsOf('休').map((p) => p.e)).toEqual(['亻', '木']);
  });
});


describe('đọc hiểu N3, N2', () => {
  // Số bài luyện của từng chương, theo tài liệu đọc hiểu đi kèm sách.
  const practices = { n3: [4, 2, 3, 3, 4, 5, 5, 3, 5], n2: [2, 1, 3, 4, 7, 4, 2, 7, 7] };
  const ruby = /\{[^{}|]+\|[^{}|]+\}/g;

  /** Đánh dấu hợp lệ: furigana đủ hai nửa, không còn ngoặc hay dấu | lẻ, ** và __ đi theo cặp. */
  function expectMarkup(text: string, where: string) {
    expect(text.replace(ruby, ''), where).not.toMatch(/[{}|]/);
    expect(text.split('**').length % 2, where).toBe(1);
    expect(text.split('__').length % 2, where).toBe(1);
  }

  it.each([
    ['n3', n3],
    ['n2', n2],
  ] as const)('%s: 9 chương, mỗi bài có câu hỏi chấm được hoặc gợi ý đáp án', (id, level) => {
    const chapters = level.reading!;
    expect(chapters.map((c) => c.id)).toEqual(['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9']);
    expect(chapters.map((c) => c.practices.length)).toEqual(practices[id]);
    const ids = chapters.flatMap((c) => c.practices.map((p) => p.id));
    expect(new Set(ids).size).toBe(ids.length);
    for (const c of chapters) {
      expect(c.subtitle, c.id).toMatch(/\S/);
      expect(c.theory.length, c.id).toBeGreaterThan(0);
      for (const b of c.theory) for (const t of [b.text, ...(b.rows?.flat() ?? [])]) expectMarkup(t, c.id);
      for (const p of c.practices) {
        expect(p.body.length + p.questions.length, p.id).toBeGreaterThan(0);
        expect(p.questions.length + p.guide.length, p.id).toBeGreaterThan(0);
        for (const l of p.body) expectMarkup(l.text, p.id);
        for (const g of p.guide) expectMarkup(g, p.id);
        expectMarkup(p.instruction, p.id);
        for (const q of p.questions) {
          expect(q.options.length, `${p.id} ${q.label}`).toBeGreaterThanOrEqual(2);
          expect(q.answer, `${p.id} ${q.label}`).toBeGreaterThanOrEqual(0);
          expect(q.answer, `${p.id} ${q.label}`).toBeLessThan(q.options.length);
          expect(q.explain, `${p.id} ${q.label}`).toMatch(/\S/);
          for (const t of [q.text, q.explain, ...q.options]) expectMarkup(t, `${p.id} ${q.label}`);
        }
      }
    }
  });

  it('N3: chương 1 có cấu trúc đề N3, câu hỏi giữ nguyên furigana', () => {
    const [c1] = n3.reading!;
    expect(c1.theory[0]).toEqual({ kind: 'heading', text: 'Cấu trúc đề đọc hiểu JLPT N3' });
    expect(c1.practices[3].questions.map((q) => [q.options.length, q.answer])).toEqual([
      [3, 0],
      [3, 0],
    ]);
    const q = n3.reading!.find((c) => c.id === 'c5')!.practices[2].questions[0];
    expect(q.text).toBe('{三寒四温|さんかんしおん}の時期は、どんなことをしなければならないか。');
    expect(n3.reading!.flatMap((c) => c.practices).flatMap((p) => p.questions)).toHaveLength(46);
    expect(n2.reading!.flatMap((c) => c.practices).flatMap((p) => p.questions)).toHaveLength(36);
  });
});

describe('từ N3, N2 gom theo chủ đề và loại từ', () => {
  it.each([n3, n2])('$label: mỗi từ nằm đúng một nhóm mỗi cách gom, dùng chung từ với bài', (level) => {
    const lessonWords = level.vocabSets.filter((s) => s.part === 'bai-hoc').flatMap((s) => s.words);
    const ids = lessonWords.map((w) => w.id).sort();
    for (const [part, count] of [
      ['chu-de', 27],
      ['tu-loai', 8],
    ] as const) {
      const groups = level.vocabSets.filter((s) => s.part === part);
      expect(groups).toHaveLength(count);
      for (const g of groups) expect(g.grouped, g.slug).toBe(true);
      expect(groups.flatMap((g) => g.words.map((w) => w.id)).sort(), part).toEqual(ids);
      expect(setOfWord(level, groups[0].words[0].id)?.part).toBe('bai-hoc');
    }
    const topic = (slug: string) => findSet(level, slug)!.words.map((w) => w.word);
    expect(topic('suc-khoe')).toContain('診察');
    expect(topic('mua-sam')).toContain('通帳');
  });
});

describe('hội thoại N5, N4', () => {
  const lessons = n4.kaiwa!;
  const ruby = /\{([^{}|]+)\|([^{}|]+)\}/g;

  /** Furigana đủ hai nửa, cách đọc chỉ có kana, không còn ngoặc hay dấu | lẻ. */
  function expectRuby(text: string, where: string) {
    expect(text.replace(ruby, ''), where).not.toMatch(/[{}|]/);
    for (const [, , kana] of text.matchAll(ruby)) expect(kana, where).toMatch(/^[ぁ-ゖァ-ヺー]+$/);
  }

  it('N5: bài 1–25 của Minna, bài 20 có phần 2 (20.2), bài 25 thiếu trang cuối', () => {
    const list = n5.kaiwa!;
    const upTo20 = Array.from({ length: 20 }, (_, i) => String(i + 1));
    expect(list.map((l) => l.id)).toEqual([...upTo20, '20.2', '21', '22', '23', '24', '25']);
    expect(list.map((l) => l.items.length)).toEqual([
      20, 20, 20, 20, 20, 21, 20, 20, 20, 20, 21, 20, 20, 20, 20, 20, 20, 20, 20, 15, 15, 20, 22, 24, 20, 22,
    ]);
    expect(findKaiwa(n5, '25')!.notes).toHaveLength(1);
  });

  it('N4: bài 26–50 của Minna (tài liệu không có bài 32, bài 36 có phần luyện thêm 36.2)', () => {
    const ids = ['26', '27', '28', '29', '30', '31', '33', '34', '35', '36', '36.2', ...Array.from({ length: 14 }, (_, i) => String(i + 37))];
    expect(lessons.map((l) => l.id)).toEqual(ids);
    expect(lessons.map((l) => l.items.length)).toEqual([15, 15, 15, 15, 15, 15, 15, 15, 22, 18, 15, 20, 25, 18, 22, 18, 19, 20, 20, 20, 20, 20, 15, 20, 15]);
    expect(lessons.flatMap((l) => l.items)).toHaveLength(447);
    expect(findKaiwa(n4, '33')?.notes).toEqual(['Tài liệu không có bài 32.']);
    expect(findKaiwa(n4, '32')).toBeUndefined();
  });

  it('điểm ngữ pháp có nghĩa; câu nào cũng có tiếng Nhật, bản dịch và ít nhất một câu trả lời mẫu; chữ Hán đều có furigana', () => {
    for (const l of [...n5.kaiwa!, ...lessons]) {
      expect(l.title, l.id).toMatch(/\S/);
      expect(l.grammar.length, l.id).toBeGreaterThan(0);
      for (const g of l.grammar) {
        expect(g.meaning, `bài ${l.id} ${g.pattern}`).toMatch(/[a-zà-ỹ]/i);
        for (const t of [g.pattern, g.meaning]) {
          expectRuby(t, `bài ${l.id} ${g.pattern}`);
          expect(t.replace(ruby, ''), `bài ${l.id} ${g.pattern}`).not.toMatch(/[一-鿿々]/);
        }
      }
      for (const n of l.notes) expectRuby(n, l.id);
      l.items.forEach((item, i) => {
        const where = `bài ${l.id} câu ${i + 1}`;
        expect(item.answers.length, where).toBeGreaterThan(0);
        for (const n of item.notes) expectRuby(n, where);
        for (const line of [item, ...item.answers]) {
          expect(line.jp, where).toMatch(/[ぁ-ゖァ-ヺ]/);
          expect(line.vi, where).toMatch(/[a-zà-ỹ]/i);
          expect(line.vi, where).not.toMatch(/[{}|]/);
          expectRuby(line.jp, where);
          // Chữ Hán nào cũng nằm trong furigana, để bật/tắt furigana không làm mất cách đọc.
          expect(line.jp.replace(ruby, ''), where).not.toMatch(/[一-鿿々]/);
          if (line !== item && 'note' in line && line.note) expectRuby(line.note, where);
        }
      });
    }
  });

  it('bài nghe, video của giáo trình: N5 mỗi bài một video, N4 mỗi bài ba file nghe (bài 32 nằm ở bài 33)', () => {
    const media = [...n5.kaiwa!, ...lessons].flatMap((l) => l.media);
    expect(media).toHaveLength(25 + 25 + 87 + 100 + 25 + 75 + 69);
    expect(new Set(media.map((m) => m.drive)).size).toBe(media.length);
    // Mỗi bài: một video, giáo trình chính rồi tới sách luyện nghe (N4 chỉ có đến bài 42).
    for (const l of [...n5.kaiwa!, ...lessons]) {
      const main = l.media.filter((m) => !m.group).map((m) => m.label);
      if (l.id.includes('.')) expect(l.media, l.id).toEqual([]);
      else if (Number(l.id) <= 25) expect(main.slice(0, 4), l.id).toEqual([`Video 会話 bài ${l.id}`, 'Từ vựng', '会話 (hội thoại)', '問題 1']);
      else expect(main.slice(0, 4), l.id).toEqual([`Video 会話 bài ${l.id}`, '会話 (hội thoại)', '問題 1', '問題 2'].map((x) => (l.id === '33' ? expect.any(String) : x)));
      if (!l.id.includes('.')) expect(l.media.some((m) => m.group), l.id).toBe(Number(l.id) <= 42);
    }
  });

  it('luyện nghe của JP-T: đủ bài 26–50, bài 32 nằm ở trang bài 33, chữ Hán nào cũng có furigana', () => {
    const all = lessons.flatMap((l) => l.listening ?? []);
    expect(all.map((l) => Number(l.id))).toEqual(Array.from({ length: 25 }, (_, i) => 26 + i));
    expect(findKaiwa(n4, '33')!.listening!.map((l) => l.id)).toEqual(['32', '33']);
    for (const l of all) {
      expect([l.words.length, l.sentences.length, l.dialog.length, l.options.length], l.id).toEqual([8, 5, 4, 3]);
      for (const { jp } of [...l.words, ...l.sentences, ...l.dialog, l.question, ...l.options]) {
        expect(jp.replace(/\{[^{}|]+\|[^{}|]+\}/g, ''), `${l.id}: ${jp}`).not.toMatch(/[一-鿿々{}]/);
        for (const m of jp.matchAll(/\{([^{}|]+)\|([^{}|]+)\}/g)) {
          expect(m[1], jp).toMatch(/^[一-鿿々]+$/);
          expect(m[2], jp).toMatch(/^[ぁ-ゖー]+$/);
        }
      }
    }
  });

  it('ghi chú sau câu trả lời gắn vào câu trả lời đó', () => {
    const q = findKaiwa(n4, '49')!.items.find((i) => i.jp.startsWith('{昨日|きのう}'))!;
    expect(q.answers[0].note).toMatch(/出ました/);
    const salt = findKaiwa(n4, '47')!.items.find((i) => i.jp.startsWith('{変|へん}な{味|あじ}'))!;
    expect(salt.notes[0]).toMatch(/^Tình huống/);
    expect(salt.answers[0].note).toBeUndefined();
  });
});
