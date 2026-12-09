import { describe, expect, it } from 'vitest';
import { plainText } from '../components/RichText';
import { allKana } from '../data/kana';
import { defaultTab, findSet as findSetIn, levelTabs, makeKanjiSets, sectionsOf as sectionsIn } from '../data/level';
import { coBan } from '../data/co-ban';
import { n5 } from '../data/n5';
import { parseAnalysis, parseCounters, parseGrammar, parseKanji, parseVocab } from '../data/parse';
import type { Level } from '../data/types';
import { checkMeaning, checkReading, normalizeRomaji } from '../lib/answer';
import {
  buildGrammarQuestions,
  buildKanaQuestions,
  buildKanjiQuestions,
  buildRadicalQuestions,
  buildVocabQuestions,
  grammarModesFor,
  kanjiQuizModes,
  patternLabel,
  vocabQuizModes,
  wordLabel,
  type ChoiceQuestion,
} from '../lib/quiz';
import { toRomaji } from '../lib/romaji';
import { movedId } from '../lib/migrate';
import type { NoteEntry } from '../lib/notebook';
import { migrateMoved, migrateV1, normalizeProgress } from '../lib/progress';
import { parseRoute, routeToSearch, type Route } from '../lib/router';
import { speechText } from '../lib/speech';
import { mergeNotes, mergeProgress } from '../lib/sync';
import { buildIndex, suggest } from '../lib/suggest';
import { levels } from '../data/levels';
import { findInSentence, fold } from '../lib/text';

const { vocabSets, words: allWords, kanji: kanjiList, kanjiSets, radicals, grammarSections } = n5;
const findSet = (slug: string) => findSetIn(n5, slug);
const sectionsOf = (part: Parameters<typeof sectionsIn>[1]) => sectionsIn(n5, part);

/** Bộ sinh số ngẫu nhiên cố định để test lặp lại được. */
function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

/** Câu hỏi trắc nghiệm hợp lệ: 4 đáp án khác nhau và chỉ số đáp án nằm trong phạm vi. */
function expectValid(q: ChoiceQuestion) {
  expect(q.options, q.prompt).toHaveLength(4);
  expect(new Set(q.options).size, q.prompt).toBe(4);
  expect(q.answer).toBeGreaterThanOrEqual(0);
  expect(q.answer).toBeLessThan(4);
}

describe('romaji', () => {
  it.each([
    ['せんせい', 'sensei'],
    ['べんきょうする', 'benkyousuru'],
    ['ちょっと', 'chotto'],
    ['まっちゃ', 'matcha'],
    ['きんえん', "kin'en"],
    ['ほんや', "hon'ya"],
    ['コーヒー', 'koohii'],
    ['パーティー', 'paatii'],
    ['ファックス', 'fakkusu'],
    ['こんにちは', 'konnichiwa'],
    ['なん/なに', 'nan / nani'],
    ['この～', 'kono~'],
  ])('%s → %s', (kana, romaji) => {
    expect(toRomaji(kana)).toBe(romaji);
  });
});

describe('chấm câu trả lời gõ', () => {
  it('chấp nhận romaji và kana', () => {
    expect(checkReading('taberu', 'たべる', 'taberu')).toBe('correct');
    expect(checkReading('TABERU ', 'たべる', 'taberu')).toBe('correct');
    expect(checkReading('たべる', 'たべる', 'taberu')).toBe('correct');
    expect(checkReading('タベル', 'たべる', 'taberu')).toBe('correct');
    expect(checkReading('benkyou suru', 'べんきょうする', 'benkyousuru')).toBe('correct');
    expect(checkReading('benkyō suru', 'べんきょうする', 'benkyousuru')).toBe('correct');
  });

  it('từ nhiều cách đọc: gõ cách nào cũng đúng', () => {
    expect(checkReading('nani', 'なん/なに', 'nan / nani')).toBe('correct');
    expect(checkReading('なん', 'なん/なに', 'nan / nani')).toBe('correct');
    expect(checkReading('kono', 'この～', 'kono~')).toBe('correct');
  });

  it('báo "gần đúng" khi chỉ sai trường âm', () => {
    expect(checkReading('benkyo suru', 'べんきょうする', 'benkyousuru')).toBe('close');
    expect(checkReading('okii', 'おおきい', 'ookii')).toBe('close');
  });

  it('báo sai khi khác hẳn hoặc để trống', () => {
    expect(checkReading('nomu', 'たべる', 'taberu')).toBe('wrong');
    expect(checkReading('   ', 'たべる', 'taberu')).toBe('wrong');
  });

  it('chuẩn hoá romaji', () => {
    expect(normalizeRomaji('Ohayō gozaimasu')).toBe('ohayougozaimasu');
  });

  it('mọi từ đều tự chấm đúng chính cách đọc của mình', () => {
    for (const w of allWords) expect(checkReading(w.romaji.split(' / ')[0], w.kana, w.romaji), w.id).toBe('correct');
  });
});

describe('trắc nghiệm từ vựng', () => {
  it('chọn kiểu bài theo bộ', () => {
    expect(vocabQuizModes(findSet('do-vat')!).map((m) => m.id)).toEqual(['go-tu', 'nghe']);
    expect(vocabQuizModes(findSet('danh-tu')!).map((m) => m.id)).toContain('cach-doc');
    // Bộ toàn kana không có bài chọn cách đọc chữ Hán.
    expect(vocabQuizModes(findSet('katakana')!).map((m) => m.id)).not.toContain('cach-doc');
  });

  const choiceSets = [...coBan.vocabSets, ...vocabSets].filter((s) => !s.readingOnly);
  it.each(choiceSets.map((s) => [s.slug, s] as const))('%s: mọi kiểu bài có 4 đáp án và chỉ một đáp án đúng', (_slug, set) => {
    for (const { id: mode } of vocabQuizModes(set)) {
      if (mode === 'go-tu') continue;
      const qs = buildVocabQuestions(set.words, allWords, mode, set.words.length, seeded(7));
      for (const q of qs) {
        expectValid(q);
        const w = set.words.find((x) => x.id === q.key)!;
        const expected = mode === 'vi-jp' ? wordLabel(w) : mode === 'cach-doc' ? w.kana : w.meaning;
        expect(q.options[q.answer]).toBe(expected);
        // Không có đáp án nhiễu nào cũng đúng.
        if (mode === 'vi-jp') {
          const same = allWords.filter((x) => x.meaning === w.meaning && x.id !== w.id).map(wordLabel);
          expect(q.options.filter((o, i) => i !== q.answer && same.includes(o))).toEqual([]);
        }
      }
    }
  });

  it('vẫn đủ đáp án nhiễu khi chỉ ôn 1 câu sai', () => {
    const set = findSet('mau-sac')!;
    const [q] = buildVocabQuestions(set.words.slice(0, 1), allWords, 'jp-vi', 1, seeded(1));
    expectValid(q);
  });
});

describe('trắc nghiệm chữ Hán, bộ thủ, ngữ pháp, kana', () => {
  it.each(kanjiSets.map((s) => [s.slug, s] as const))('chữ Hán %s', (_slug, set) => {
    for (const { id: mode } of kanjiQuizModes) {
      const qs = buildKanjiQuestions(set.kanji, kanjiList, mode, set.kanji.length, seeded(3));
      expect(qs.length).toBeGreaterThan(0);
      for (const q of qs) expectValid(q);
    }
    const hv = buildKanjiQuestions(set.kanji, kanjiList, 'han-viet', 5, seeded(9));
    for (const q of hv) expect(q.options[q.answer]).toBe(kanjiList.find((k) => k.char === q.prompt)!.hanviet);
  });

  it('bộ thủ', () => {
    const qs = buildRadicalQuestions(radicals, radicals, radicals.length, seeded(5));
    expect(qs).toHaveLength(radicals.length);
    for (const q of qs) {
      expectValid(q);
      const r = radicals.find((x) => x.chars === q.prompt)!;
      expect(q.options[q.answer]).toBe(`${r.hanviet}: ${r.meaning}`);
    }
  });

  it.each(grammarSections.filter((s) => s.patterns.length).map((s) => [s.id, s] as const))('ngữ pháp %s', (_id, s) => {
    for (const { id: mode } of grammarModesFor(s)) {
      const qs = buildGrammarQuestions(s, sectionsOf(s.part), mode, 100, seeded(11));
      expect(qs.length).toBeGreaterThan(0);
      for (const q of qs) {
        expectValid(q);
        if (mode === 'cach-dung') {
          const p = s.patterns.find((x) => x.examples.some((e) => e.jp === q.prompt))!;
          expect(q.options[q.answer]).toBe(patternLabel(s, p));
        }
      }
    }
  });

  it('trợ từ: không có bài "Mẫu → Nghĩa" vì mẫu nào cũng giống nhau', () => {
    const ni = grammarSections.find((s) => s.id === 'tro-tu-ni')!;
    expect(grammarModesFor(ni).map((m) => m.id)).not.toContain('mau-nghia');
  });

  it('kana: không có hai đáp án cùng romaji (じ/ぢ, ず/づ)', () => {
    const pool = allKana('hiragana', ['dakuten']);
    for (let s = 1; s < 30; s++) {
      for (const q of buildKanaQuestions(pool, pool.length, seeded(s))) {
        expectValid(q);
        expect(q.options.filter((o) => o === q.options[q.answer])).toHaveLength(1);
      }
    }
  });
});

describe('đọc dữ liệu', () => {
  it('từ vựng: ba kiểu dòng', () => {
    const [words, kata, verbs] = parseVocab(
      [
        '## a|A|あ|x|chu-de|word',
        '先生|せんせい|giáo viên|ghi chú|先生です。|Là giáo viên.',
        '## b|B|ビ|x|tu-loai|katakana',
        'パン||bánh mì||pão',
        '## c|C|シ|x|tu-loai|verb',
        '読む|よむ|読みます|đọc|',
      ].join('\n'),
    );
    expect(words.words[0]).toMatchObject({ id: 'a-01', kana: 'せんせい', romaji: 'sensei', note: 'ghi chú', example: { jp: '先生です。' } });
    expect(kata.words[0]).toMatchObject({ kana: 'パン', origin: 'pão' });
    expect(verbs.words[0]).toMatchObject({ masu: '読みます', meaning: 'đọc' });
  });

  it('số đếm: nhãn "?" thành câu hỏi', () => {
    const [t] = parseCounters('## x|Đếm người (人)||so-dem|{n} người\n?|何人|なんにん\n2|2人|ふたり');
    expect(t.words.map((w) => w.meaning)).toEqual(['Mấy người?', '2 người']);
    expect(t.readingOnly).toBe(true);
  });

  it('ngữ pháp: bảng, mẫu, ví dụ có nhãn', () => {
    const [s] = parseGrammar(
      [
        '=== a | Thể て | Vて | dong-tu',
        '> giới thiệu',
        'T Cách chia',
        '| Nhóm | Ví dụ',
        '| 1 | 読んで',
        'P 12 | Vています | đang V | ghi chú',
        'E[①] 読んでいます。| Đang đọc.',
      ].join('\n'),
    );
    expect(s.intro).toEqual(['giới thiệu']);
    expect(s.tables[0].rows).toEqual([
      ['Nhóm', 'Ví dụ'],
      ['1', '読んで'],
    ]);
    expect(s.patterns[0]).toMatchObject({ no: '12', note: 'ghi chú', examples: [{ jp: '読んでいます。', vi: 'Đang đọc.', label: '①' }] });
  });

  it('phân tích: hàng chung và hai cột', () => {
    const [a] = parseAnalysis(
      ['=== x | Phân biệt A và B', 'H A | a || B | b', 'S Giống nhau.', 'SE ・ | Aです。|| ・ | Bです。', 'ROW', 'L trái', 'RE × | Bだ。| |'].join(
        '\n',
      ),
    );
    expect(a.columns).toEqual([
      { title: 'A', subtitle: 'a' },
      { title: 'B', subtitle: 'b' },
    ]);
    expect(a.rows[0].shared?.[0].text).toBe('Giống nhau.');
    expect(a.rows[0].right[0]).toMatchObject({ mark: '・', text: 'Bです。' });
    expect(a.rows[1].right[0]).toMatchObject({ kind: 'example', mark: '×', text: 'Bだ。' });
  });

  it('báo lỗi khi sai định dạng', () => {
    expect(() => parseVocab('thiếu tiêu đề|x|y')).toThrow(/sai định dạng/);
    expect(() => parseGrammar('=== a | b | c | dong-tu\nE câu | nghĩa')).toThrow(/sai định dạng/);
  });
});

describe('định tuyến', () => {
  const routes: Route[] = [
    { page: 'home' },
    { page: 'notebook' },
    { page: 'notebook', level: 'n5' },
    { page: 'hub', level: 'n5', tab: 'tu-vung', script: 'hiragana' },
    { page: 'hub', level: 'co-ban', tab: 'co-ban', script: 'katakana' },
    { page: 'hub', level: 'n4', tab: 'phan-tich', script: 'hiragana' },
    { page: 'vocab', level: 'n5', slug: 'danh-tu', mode: 'danh-sach' },
    { page: 'vocab', level: 'co-ban', slug: 'chao-hoi', mode: 'flashcard' },
    { page: 'vocab', level: 'n5', slug: 'chua-thuoc', mode: 'trac-nghiem' },
    { page: 'kanji', level: 'n5', slug: '001-020', mode: 'trac-nghiem' },
    { page: 'radicals', level: 'n5', filter: 'thuong-gap' },
    { page: 'grammar', level: 'n5', id: 'the-te' },
    { page: 'analysis', level: 'n5', id: 'phan-biet-wa-ga' },
  ];

  it.each(routes.map((r) => [routeToSearch(r) || '(trang chủ)', r] as const))('%s tạo và đọc lại khớp nhau', (_search, r) => {
    expect(parseRoute(routeToSearch(r))).toEqual(r);
  });

  it('không có tham số là trang chủ, chỉ có cấp độ thì mở mục Từ vựng', () => {
    expect(parseRoute('')).toEqual({ page: 'home' });
    expect(parseRoute('?cap=')).toEqual({ page: 'home' });
    expect(parseRoute('?abc=1')).toEqual({ page: 'home' });
    expect(parseRoute('?cap=N5')).toEqual({ page: 'hub', level: 'n5', tab: 'tu-vung', script: 'hiragana' });
    expect(parseRoute('?cap=n5&muc=abc')).toEqual({ page: 'hub', level: 'n5', tab: 'tu-vung', script: 'hiragana' });
    expect(routeToSearch({ page: 'vocab', level: 'n5', slug: 'danh-tu', mode: 'flashcard' })).toBe('?cap=n5&tv=danh-tu&che-do=flashcard');
  });

  it('URL cũ (chưa có cấp độ) mở vào N5', () => {
    expect(parseRoute('?muc=abc')).toEqual({ page: 'hub', level: 'n5', tab: 'tu-vung', script: 'hiragana' });
    expect(parseRoute('?muc=bang-chu-cai&bang=katakana')).toEqual({ page: 'hub', level: 'co-ban', tab: 'co-ban', script: 'katakana' });
    // Kiến thức cơ bản đã tách khỏi N5.
    expect(parseRoute('?cap=n5&muc=co-ban')).toEqual({ page: 'hub', level: 'co-ban', tab: 'co-ban', script: 'hiragana' });
    expect(parseRoute('?cap=n5&tv=chao-hoi')).toEqual({ page: 'vocab', level: 'co-ban', slug: 'chao-hoi', mode: 'danh-sach' });
    expect(parseRoute('?so-tay')).toEqual({ page: 'notebook' });
    expect(parseRoute('?tv=danh-tu&che-do=xyz')).toEqual({ page: 'vocab', level: 'n5', slug: 'danh-tu', mode: 'danh-sach' });
    expect(parseRoute('?np=the-te')).toEqual({ page: 'grammar', level: 'n5', id: 'the-te' });
    expect(parseRoute('?bt=')).toEqual({ page: 'radicals', level: 'n5', filter: 'tat-ca' });
  });
});

describe('cấp độ', () => {
  const empty: Level = { ...n5, id: 'x', vocabSets: [], words: [], radicals: [], kanji: [], kanjiSets: [], grammarSections: [], analyses: [] };

  it('chỉ hiện mục có nội dung; mở đầu bằng Từ vựng nếu có', () => {
    expect(defaultTab(n5)).toBe('tu-vung');
    const grammarOnly: Level = { ...empty, grammarSections: n5.grammarSections };
    expect(levelTabs(grammarOnly)).toEqual(['ngu-phap']);
    expect(defaultTab(grammarOnly)).toBe('ngu-phap');
    // Chỉ có bộ chào hỏi (thuộc Kiến thức cơ bản) thì chưa có mục Từ vựng.
    expect(levelTabs({ ...empty, vocabSets: [findSetIn(coBan, 'chao-hoi')!] })).toEqual(['co-ban']);
  });

  it('chia bộ chữ Hán, bộ cuối gom phần lẻ', () => {
    const list = parseKanji(Array.from({ length: 45 }, (_, i) => `${String(i + 1).padStart(3, '0')}|字|TỰ|ジ||字;じ;chữ`).join('\n'), {
      level: 'n4',
    });
    expect(list[0].id).toBe('n4:kj-001');
    expect(makeKanjiSets(list).map((s) => [s.slug, s.kanji.length])).toEqual([
      ['001-020', 20],
      ['021-045', 25],
    ]);
    expect(makeKanjiSets([])).toEqual([]);
  });

  it('tiến độ cũ (v1) chuyển sang mã có tiền tố n5, trừ điểm bảng chữ cái', () => {
    const migrated = migrateV1({
      known: { 'danh-tu-01': true, 'kj-001': true },
      best: { 'tv:chao-hoi': 90, 'np:the-te': 70, 'kana:hiragana': 100 },
    });
    expect(migrated).toEqual({
      known: { 'n5:danh-tu-01': true, 'n5:kj-001': true },
      unknown: {},
      best: { 'n5:tv:chao-hoi': 90, 'n5:np:the-te': 70, 'kana:hiragana': 100 },
    });
    // Mã mới khớp với dữ liệu: từ đầu tiên của bộ danh từ.
    expect(findSet('danh-tu')!.words[0].id).toBe('n5:danh-tu-01');
    expect(migrateV1({})).toEqual({ known: {}, unknown: {}, best: {} });
  });

  it('tiến độ các bộ đã chuyển sang chặng Cơ bản đổi mã theo', () => {
    expect(movedId('n5:chao-hoi-03')).toBe('co-ban:chao-hoi-03');
    expect(movedId('n5:tv:chu-cai-latinh')).toBe('co-ban:tv:chu-cai-latinh');
    expect(movedId('n5:danh-tu-01')).toBe('n5:danh-tu-01');
    const before = {
      known: { 'n5:chao-hoi-01': true as const, 'n5:danh-tu-01': true as const },
      unknown: { 'n5:chao-hoi-02': true as const },
      best: { 'n5:tv:chao-hoi': 80, 'kana:hiragana': 100 },
    };
    const after = migrateMoved(before);
    expect(after).toEqual({
      known: { 'co-ban:chao-hoi-01': true, 'n5:danh-tu-01': true },
      unknown: { 'co-ban:chao-hoi-02': true },
      best: { 'co-ban:tv:chao-hoi': 80, 'kana:hiragana': 100 },
    });
    expect(migrateMoved(after)).toBe(after);
    expect(findSetIn(coBan, 'chao-hoi')!.words[0].id).toBe(movedId('n5:chao-hoi-01'));
  });
});

describe('xử lý văn bản', () => {
  it('tìm kiếm không dấu', () => {
    expect(fold('Bữa sáng')).toBe('bua sang');
    expect(fold('Đường')).toBe('duong');
  });

  it('bỏ ký hiệu đánh dấu', () => {
    expect(plainText('V~~ます~~たい **muốn**')).toBe('V(ます)たい muốn');
    expect(speechText('なん/なに')).toBe('なん、なに');
    expect(speechText('この～')).toBe('この');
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

describe('đồng bộ với tài khoản', () => {
  it('gộp tiến độ: thuộc ở một bên là thuộc, chưa thuộc chỉ giữ khi không bên nào thuộc, điểm lấy cao nhất', () => {
    const local = { known: { a: true as const }, unknown: { b: true as const, c: true as const }, best: { 'n5:tv:x': 60, 'n5:tv:y': 90 } };
    const remote = { known: { b: true as const }, unknown: { d: true as const }, best: { 'n5:tv:x': 80 } };
    expect(mergeProgress(local, remote)).toEqual({
      known: { a: true, b: true },
      unknown: { c: true, d: true },
      best: { 'n5:tv:x': 80, 'n5:tv:y': 90 },
    });
  });

  it('gộp sổ tay: bỏ từ trùng, mới nhất lên đầu', () => {
    const note = (id: string, word: string, addedAt: number, source?: string): NoteEntry => ({
      id,
      word,
      kana: word,
      meaning: 'nghĩa',
      source,
      addedAt,
    });
    const local = [note('1', '学生', 3, 'n5:danh-tu-01'), note('2', 'ねこ', 1)];
    const remote = [note('9', '学生', 2, 'n5:danh-tu-01'), note('3', 'いぬ', 5), note('4', 'ねこ', 4)];
    expect(mergeNotes(local, remote).map((e) => e.id)).toEqual(['3', '1', '2']);
  });

  it('dữ liệu tài khoản thiếu trường thì coi như trống', () => {
    expect(normalizeProgress(undefined)).toEqual({ known: {}, unknown: {}, best: {} });
    expect(normalizeProgress({ known: { 'n5:chao-hoi-01': true } })).toEqual({ known: { 'co-ban:chao-hoi-01': true }, unknown: {}, best: {} });
  });
});

describe('gợi ý khi thêm từ vào sổ tay', () => {
  const index = buildIndex(levels);
  const first = (field: 'jp' | 'meaning', q: string) => suggest(index, field, q)[0];

  it('gõ cách đọc bằng kana, katakana hoặc romaji đều ra từ có chữ Hán', () => {
    expect(first('jp', 'がくせい').word).toBe('学生');
    expect(first('jp', 'がくせい').id).toMatch(/^n5:/);
    expect(first('jp', 'ガクセイ').word).toBe('学生');
    expect(first('jp', 'gakusei').word).toBe('学生');
    expect(first('jp', 'Gaku Sei').word).toBe('学生');
  });

  it('gõ một phần cũng gợi ý', () => {
    const list = suggest(index, 'jp', 'せん');
    expect(list.length).toBeGreaterThan(1);
    expect(list.some((s) => s.word === '先週')).toBe(true);
    // Từ ví dụ của chữ Hán cũng được gợi ý (先生 chỉ có ở chữ Hán 先).
    expect(suggest(index, 'jp', 'せんせい')[0]).toMatchObject({ word: '先生', id: undefined });
    expect(suggest(index, 'jp', 'がく').some((s) => s.word === '学生')).toBe(true);
    expect(suggest(index, 'jp', '学').some((s) => s.word === '学生')).toBe(true);
  });

  it('gõ nghĩa tiếng Việt, có dấu hay không dấu', () => {
    expect(suggest(index, 'meaning', 'học sinh').some((s) => s.word === '学生')).toBe(true);
    expect(suggest(index, 'meaning', 'hoc sinh').some((s) => s.word === '学生')).toBe(true);
  });

  it('chuỗi trống hoặc một chữ romaji thì không gợi ý; giới hạn số gợi ý', () => {
    expect(suggest(index, 'jp', '  ')).toEqual([]);
    expect(suggest(index, 'jp', 'g')).toEqual([]);
    expect(suggest(index, 'jp', 'が', 3).length).toBeLessThanOrEqual(3);
  });
});

describe('tự điền nghĩa (danh sách từ, chế độ ẩn nghĩa)', () => {
  it('gõ một trong các nghĩa, có dấu hay không dấu, đều đúng', () => {
    expect(checkMeaning('học sinh', 'học sinh, sinh viên')).toBe('correct');
    expect(checkMeaning('sinh vien', 'học sinh, sinh viên')).toBe('correct');
    expect(checkMeaning('  Học sinh. ', 'học sinh, sinh viên')).toBe('correct');
    expect(checkMeaning('thu may', 'Thứ mấy?')).toBe('correct');
    expect(checkMeaning('bac si', 'bác sĩ')).toBe('correct');
  });

  it('phần trong ngoặc có hay không đều được; thừa hoặc thiếu một ít chữ vẫn đúng', () => {
    expect(checkMeaning('con vật', 'con vật (nhỏ)')).toBe('correct');
    expect(checkMeaning('con vật nhỏ', 'con vật (nhỏ)')).toBe('correct');
    expect(checkMeaning('cái gì vậy', 'cái gì')).toBe('correct');
    expect(checkMeaning('viet nam', 'nước Việt Nam')).toBe('correct');
  });

  it('chung một chữ là gần đúng, khác hẳn là chưa đúng, để trống là chưa đúng', () => {
    expect(checkMeaning('tuần sau', 'tuần trước')).toBe('close');
    expect(checkMeaning('xe đạp', 'bác sĩ')).toBe('wrong');
    expect(checkMeaning('   ', 'bác sĩ')).toBe('wrong');
  });
});
