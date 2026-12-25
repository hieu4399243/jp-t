import { describe, expect, it } from 'vitest';
import { plainText } from '../components/RichText';
import { allKana } from '../data/kana';
import { defaultTab, findSet as findSetIn, levelTabs, makeKanjiSets, sectionsOf as sectionsIn } from '../data/level';
import { coBan } from '../data/co-ban';
import { n3 } from '../data/n3';
import { n5 } from '../data/n5';
import {
  groupByPos,
  makeHanviet,
  parseAnalysis,
  parseCounters,
  parseGrammar,
  parseKaiwa,
  parseKanji,
  parseKanjiLessons,
  parseKanjiMeanings,
  parseReading,
  parseVocab,
  parseVocabGroups,
  storyMeaning,
  wordKey,
} from '../data/parse';
import { posLabel } from '../data/pos';
import type { Level } from '../data/types';
import { checkHanviet, checkMeaning, checkReading, checkReadings, normalizeRomaji } from '../lib/answer';
import { gradeKanji } from '../pages/KanjiSetPage';
import {
  buildGrammarQuestions,
  buildKanaQuestions,
  buildKanjiQuestions,
  buildRadicalQuestions,
  buildVocabQuestions,
  grammarModesFor,
  grammarSentences,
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
import { baseForms, buildCorpus, buildDictionary, findGrammar, loadRules, similarSentences, tokenize } from '../lib/analyze';
import { parseRoute, routeToSearch, type Route } from '../lib/router';
import { bestMatch, kaiwaId, matchAnswer } from '../lib/kaiwa';
import { speechText } from '../lib/speech';
import { buildPartsQuestions, isPartsCorrect, pairOf } from '../lib/strokes';
import { mergeNotes, mergePlans, mergeProgress } from '../lib/sync';
import {
  addDays,
  buildEntryTest,
  buildPlan,
  calendarDay,
  createPlan,
  curated,
  dayChecklist,
  dayUnlocked,
  daysBetween,
  deletePlan,
  getPlans,
  formatDate,
  isReviewDay,
  needsEntryTest,
  nextDay,
  normalizePlans,
  planAvailable,
  removeSavedPlan,
  setDayDone,
  spread,
  summarize,
  switchPlan,
  type Plan,
} from '../lib/plan';
import { buildIndex, suggest } from '../lib/suggest';
import { levels } from '../data/levels';
import { dialogLines, findInSentence, fold } from '../lib/text';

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

  it('trắc nghiệm nghĩa chữ: đáp án là nghĩa của chữ, không có hai lựa chọn trùng', () => {
    const withMeaning = kanjiList.filter((k) => k.meaning);
    const qs = buildKanjiQuestions(withMeaning.slice(0, 30), kanjiList, 'nghia', 30, seeded(4));
    expect(qs).toHaveLength(30);
    for (const q of qs) {
      expectValid(q);
      expect(q.options[q.answer]).toBe(kanjiList.find((k) => k.char === q.prompt)!.meaning);
    }
    // Chữ chưa có nghĩa thì bỏ qua.
    expect(buildKanjiQuestions([{ ...withMeaning[0], meaning: undefined }], kanjiList, 'nghia', 1, seeded(4))).toEqual([]);
  });

  it('ghép thành phần: hai mảnh đúng, hai mảnh nhiễu cùng vị trí', () => {
    expect(pairOf('休')).toBe('lr');
    expect(pairOf('男')).toBe('tb');
    expect(pairOf('一')).toBeNull();
    expect(pairOf('国')).toBeNull();
    const all = levels.flatMap((l) => l.kanji);
    const pairs = all.filter((k) => pairOf(k.char));
    expect(pairs.length).toBeGreaterThan(300);
    const qs = buildPartsQuestions(pairs, all, pairs.length, seeded(11));
    expect(qs).toHaveLength(pairs.length);
    for (const q of qs) {
      expect(q.options).toHaveLength(4);
      expect(new Set(q.options.map((o) => `${o.char}:${o.part}`)).size).toBe(4);
      expect(q.options.filter((o) => o.char === q.kanji.char)).toHaveLength(2);
      const elements = q.options.map((o) => o.element);
      // Mảnh nhiễu không trùng mảnh đúng (nếu trùng thì chọn mảnh nhiễu cũng thành đúng).
      for (const o of q.options.filter((x) => x.char !== q.kanji.char)) {
        expect(pairOf(o.char)).toBe(q.layout);
        expect(q.answer.map((a) => a.element)).not.toContain(o.element);
      }
      expect(elements.filter((e) => e === q.answer[0].element).length).toBeGreaterThanOrEqual(1);
      expect(isPartsCorrect(q, q.answer)).toBe(true);
      expect(isPartsCorrect(q, [q.answer[1], q.answer[0]])).toBe(q.answer[0].element === q.answer[1].element);
      expect(isPartsCorrect(q, [q.answer[0]])).toBe(false);
    }
    const lin = buildPartsQuestions([all.find((k) => k.char === '林')!], all, 1, seeded(2))[0];
    expect(isPartsCorrect(lin, [lin.answer[1], lin.answer[0]])).toBe(true);
    expect(buildPartsQuestions(all.filter((k) => k.char === '一'), all, 1)).toEqual([]);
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

  it('bảng ôn ngữ pháp không có câu ví dụ: chỉ hỏi Mẫu → Nghĩa', () => {
    const { sections } = n3.grammarReview!;
    expect(grammarModesFor(sections[5]).map((m) => m.id)).toEqual(['mau-nghia']);
    const qs = buildGrammarQuestions(sections[5], sections, 'mau-nghia', 1000, seeded(4));
    expect(qs).toHaveLength(13);
    for (const q of qs) expect(new Set(q.options).size, q.prompt).toBe(4);
  });

  it('từ trọng tâm: không lấy nghĩa khác của chính từ đó làm đáp án nhiễu', () => {
    const set = findSetIn(n3, 'tt-dong-tu-1')!;
    for (const q of buildVocabQuestions(set.words, [...set.words, ...n3.words], 'jp-vi', 1000, seeded(5))) {
      const own = n3.words.find((w) => w.id === q.key)?.meaning;
      const right = q.options[q.answer];
      if (own && own !== right) expect(q.options, q.prompt).not.toContain(own);
    }
  });

  it.each(n3.grammarSections.map((s) => [s.id, s] as const))('ngữ pháp N3 %s: đề lấy cả câu trong bài dịch', (_id, s) => {
    expect(grammarModesFor(s).map((m) => m.id)).toEqual(['cach-dung', 'dich-cau', 'mau-nghia']);
    const all = s.patterns.flatMap((p) => grammarSentences(p).map((e) => ({ p, e })));
    const dich = buildGrammarQuestions(s, n3.grammarSections, 'dich-cau', 1000, seeded(4));
    // Câu ví dụ của sách N3 không có nghĩa: "Dịch câu" chỉ hỏi câu trong bài dịch.
    expect(dich).toHaveLength(all.filter((x) => x.e.vi).length);
    for (const q of dich) {
      expectValid(q);
      expect(q.options[q.answer]).toBe(all.find((x) => x.e.jp === q.prompt)!.e.vi);
    }
    const cach = buildGrammarQuestions(s, n3.grammarSections, 'cach-dung', 1000, seeded(4));
    expect(cach).toHaveLength(all.length);
    for (const q of cach) {
      expectValid(q);
      expect(q.options[q.answer]).toBe(all.find((x) => x.e.jp === q.prompt)!.p.pattern);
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

  it('từ vựng theo bài: cột loại từ, âm Hán Việt bỏ phần gợi ý trong ngoặc', () => {
    const hv = makeHanviet(new Map([['中', 'TRUNG'], ['止', 'CHỈ']]));
    const [s] = parseVocab('## bai-15|Bài 15|第15課|15|bai-hoc|word\n（～を）中止（する）|ちゅうし/ちゅうしする|dừng, hoãn||||N/V III', { level: 'n4', hanviet: hv });
    expect(s.part).toBe('bai-hoc');
    expect(s.words[0]).toMatchObject({ id: 'n4:bai-15-01', pos: 'N/V III', hanviet: 'Trung Chỉ', romaji: 'chuushi / chuushisuru' });
    expect(posLabel('N/V III')).toBe('Danh từ / Động từ nhóm 3');
    expect(posLabel('Exp')).toBe('Cụm từ');
  });

  it('chữ Hán chia theo bài', () => {
    const { kanji, sets } = parseKanjiLessons(
      ['## bai-15|Bài 15', '001|力|LỰC|リョク|ちから|力;ちから;sức mạnh', '## bai-16|Bài 16', '002|工|CÔNG|コウ、ク||工場;こうじょう;nhà máy'].join('\n'),
      { level: 'n4' },
    );
    expect(kanji.map((k) => k.id)).toEqual(['n4:kj-001', 'n4:kj-002']);
    expect(sets.map((s) => [s.slug, s.title, s.kanji.map((k) => k.char).join('')])).toEqual([
      ['bai-15', 'Bài 15', '力'],
      ['bai-16', 'Bài 16', '工'],
    ]);
    // parseKanji đọc được cùng file, bỏ qua dòng tiêu đề bài.
    expect(parseKanji('## bai-15|Bài 15\n001|力|LỰC|リョク|ちから|力;ちから;sức mạnh')).toHaveLength(1);
  });

  it('ngữ pháp: ý giải thích, ví dụ của ý, bảng riêng của mẫu', () => {
    const [s] = parseGrammar(
      [
        '=== a | Bị động | れる | p2',
        'P 058 | Thể bị động | bị V |',
        'T Cách chia',
        '| Nhóm | Ví dụ',
        '| 1 | 押される',
        'E 犬に起こされた。| Bị chó đánh thức.',
        '- Tập trung vào người nhận hành động.',
        '- ☆ Thường là tha động từ.',
        'X[×] 私は来年日本に行くはずです。 |',
        'T Phân biệt',
        '| A | B',
        '| 1 | 2',
      ].join('\n'),
    );
    const p = s.patterns[0];
    expect(s.tables).toEqual([]);
    expect(p.tables?.map((t) => t.title)).toEqual(['Cách chia']);
    expect(p.endTables?.[0].rows).toEqual([
      ['A', 'B'],
      ['1', '2'],
    ]);
    expect(p.points).toEqual([
      { text: 'Tập trung vào người nhận hành động.', examples: [] },
      { text: '☆ Thường là tha động từ.', examples: [{ jp: '私は来年日本に行くはずです。', vi: '', label: '×' }] },
    ]);
    expect(() => parseGrammar('=== a | b | c | p1\nP 1 | x | y |\nX câu | nghĩa')).toThrow(/sai định dạng/);
  });

  it('N3: câu ví dụ thêm, âm Hán Việt theo sách, câu chuyện gợi nhớ chữ Hán', () => {
    const [set] = parseVocab(
      [
        '## c1-bai-1|Chương 1 · Bài 1|第1章 第1課|1|bai-hoc|word',
        '次回|じかい|lần sau||次回は気をつけます。|Lần sau tôi sẽ chú ý hơn.|N|THỨ HỒI',
        '+ 次回の会議|Cuộc họp lần sau',
        '+ 次回もよろしく。|Lần sau cũng mong được giúp đỡ.',
        'ぎりぎり||sát nút||ぎりぎり間に合った。|Kịp sát nút.|PT|',
      ].join('\n'),
      { level: 'n3', hanviet: () => 'Tự Ghép' },
    );
    expect(set.words[0]).toMatchObject({ hanviet: 'Thứ Hồi', pos: 'N', example: { jp: '次回は気をつけます。' } });
    expect(set.words[0].moreExamples?.map((e) => e.vi)).toEqual(['Cuộc họp lần sau', 'Lần sau cũng mong được giúp đỡ.']);
    // Sách không ghi âm thì dùng âm tự ghép.
    expect(set.words[1].hanviet).toBe('Tự Ghép');
    expect(set.words[1].moreExamples).toBeUndefined();
    expect(posLabel('N/Nする')).toBe('Danh từ / Danh từ + する');
    expect(() => parseVocab('## a|A|あ|x|bai-hoc|word\n+ câu|nghĩa')).toThrow(/sai định dạng/);

    const [k] = parseKanji('001|回|HỒI|カイ、エ|まわ・る、まわ・す|回す;まわす;xoay|**XOAY 回** chuyển tình hình');
    expect(k).toMatchObject({ kun: ['まわ・る', 'まわ・す'], story: '**XOAY 回** chuyển tình hình' });
    expect(parseKanji('001|力|LỰC|リョク|ちから|力;ちから;sức mạnh')[0].story).toBeUndefined();
  });

  it('nghĩa chữ Hán: lấy từ bảng nghĩa, không có thì từ câu chuyện', () => {
    const meanings = parseKanjiMeanings('# ghi chú\n力|sức mạnh\n回|quay, vòng');
    expect([...meanings]).toEqual([
      ['力', 'sức mạnh'],
      ['回', 'quay, vòng'],
    ]);
    expect(() => parseKanjiMeanings('力')).toThrow(/sai định dạng/);
    expect(parseKanji('001|力|LỰC|リョク|ちから|力;ちから;sức mạnh', { meanings })[0].meaning).toBe('sức mạnh');
    expect(parseKanji('001|回|HỒI|カイ||回す;まわす;xoay|**XOAY 回** chuyển', { meanings })[0].meaning).toBe('quay, vòng');
    expect(parseKanji('001|回|HỒI|カイ||回す;まわす;xoay|**XOAY 回** chuyển')[0].meaning).toBe('xoay');
    expect(parseKanji('001|力|LỰC|リョク|ちから|力;ちから;sức mạnh')[0].meaning).toBeUndefined();
    expect(storyMeaning('**XOAY 回** chuyển', '回', 'HỒI')).toBe('xoay');
    // Câu chuyện chỉ nhắc lại âm Hán Việt thì không coi là nghĩa.
    expect(storyMeaning('**HỒI 回** chuyển', '回', 'HỒI')).toBeUndefined();
    expect(storyMeaning('**Hoi 回**', '回', 'HỒI')).toBeUndefined();
    expect(storyMeaning('**XOAY 力**', '回', 'HỒI')).toBeUndefined();
    expect(storyMeaning(undefined, '回', 'HỒI')).toBeUndefined();
  });

  it('N3: công thức kết hợp, giải thích trước ví dụ, bài dịch', () => {
    const [s] = parseGrammar(
      [
        '=== c1-bai-1 | Bài 1 | 1·1 | c1',
        'P 1 | ～ように | Để V |',
        'S Vる / Vない ＋ **ように**',
        '- Nói về mục đích.',
        'E[①] 忘れないようにメモする。',
        'Q[①] Hãy cẩn thận để không bị nhầm đường nhé. | 道を間違えないように気を付けてね。',
        'P 2 | ～って | Nghe nói |',
        'E 晴れだって。| Nghe nói trời nắng.',
        '- Trích dẫn.',
      ].join('\n'),
    );
    const [a, b] = s.patterns;
    expect(a).toMatchObject({
      forms: ['Vる / Vない ＋ **ように**'],
      pointsFirst: true,
      examples: [{ jp: '忘れないようにメモする。', vi: '', label: '①' }],
      practice: [{ vi: 'Hãy cẩn thận để không bị nhầm đường nhé.', jp: '道を間違えないように気を付けてね。', label: '①' }],
    });
    expect(b.pointsFirst).toBeUndefined();
    expect(grammarSentences(a).map((e) => e.jp)).toEqual(['忘れないようにメモする。', '道を間違えないように気を付けてね。']);
    expect(() => parseGrammar('=== a | b | c | c1\nP 1 | x | y |\nQ chỉ có câu tiếng Việt')).toThrow(/sai định dạng/);
    expect(() => parseGrammar('=== a | b | c | c1\nS Vる')).toThrow(/sai định dạng/);
  });

  it('báo lỗi khi sai định dạng', () => {
    expect(() => parseVocab('thiếu tiêu đề|x|y')).toThrow(/sai định dạng/);
    expect(() => parseGrammar('=== a | b | c | dong-tu\nE câu | nghĩa')).toThrow(/sai định dạng/);
  });

  it('nhóm từ gom lại: theo danh sách tự chia, theo loại từ', () => {
    expect(wordKey('（（人）に～を）頼む')).toBe('頼む');
    expect(wordKey('（～を）中止（する）')).toBe('中止');
    const [set] = parseVocab('## bai-1|Bài 1|第1課|1|bai-hoc|word\n（～を）取る|とる|tháo||||V I\n取る|とる|lấy||||V I\n本|ほん|sách||||N\nまず||trước hết||||', {
      level: 'x',
    });
    const [a, b] = parseVocabGroups('# chú thích\n## a|Nhóm A|A|🅰️\n取る#2; 本\n## b|Nhóm B\n取る#1;まず', set.words, 'chu-de');
    expect(a).toMatchObject({ slug: 'a', title: 'Nhóm A', icon: '🅰️', part: 'chu-de', grouped: true });
    expect(a.words.map((w) => w.meaning)).toEqual(['lấy', 'sách']);
    expect(b.words.map((w) => w.meaning)).toEqual(['tháo', 'trước hết']);
    expect(parseVocabGroups('## c|C\n取る', set.words, 'chu-de')[0].words).toHaveLength(2);
    expect(() => parseVocabGroups('## c|C\n本棚', set.words, 'chu-de')).toThrow(/không có từ này/);
    expect(() => parseVocabGroups('## c|C\n取る#3', set.words, 'chu-de')).toThrow(/không có mục này/);
    expect(() => parseVocabGroups('本', set.words, 'chu-de')).toThrow(/chưa có tiêu đề/);
    const byPos = groupByPos(set.words, [
      { slug: 'dt', title: 'Động từ', titleJp: '', icon: '', pos: ['V I'] },
      { slug: 'tt', title: 'Tính từ', titleJp: '', icon: '', pos: ['Aい'] },
      { slug: 'khac', title: 'Khác', titleJp: '', icon: '', pos: ['N', ''] },
    ]);
    expect(byPos.map((s) => [s.slug, s.part, s.words.length])).toEqual([
      ['dt', 'tu-loai', 2],
      ['khac', 'tu-loai', 2],
    ]);
  });

  it('đọc hiểu: lý thuyết, bài đọc, câu hỏi; dấu | trong furigana không tách ô', () => {
    const [c] = parseReading(
      [
        '# chú thích',
        '## c1|Chuyên đề ❶|Hỏi {理由|りゆう}',
        '### Mục',
        '- ý',
        '> ・{例|れい}',
        '| Cột | Ví dụ |',
        '| a | {雨|あめ} |',
        '=== 練習❶ | {次|つぎ}の文章を読んで',
        'T お知らせ',
        'P {桜|さくら}が咲きます。',
        'N （注）x',
        'Q い | {三寒四温|さんかんしおん}の時期は？',
        '① {風邪|かぜ}',
        '② 雨',
        'K ① | {風邪|かぜ}を引く人も多い。',
        'D dịch',
      ].join('\n'),
    );
    expect(c).toMatchObject({ id: 'c1', title: 'Chuyên đề ❶', subtitle: 'Hỏi {理由|りゆう}' });
    expect(c.theory.map((b) => b.kind)).toEqual(['heading', 'point', 'example', 'table']);
    expect(c.theory[3].rows).toEqual([['Cột', 'Ví dụ'], ['a', '{雨|あめ}']]);
    expect(c.practices[0]).toEqual({
      id: 'c1-1',
      label: '練習❶',
      instruction: '{次|つぎ}の文章を読んで',
      body: [
        { kind: 'title', text: 'お知らせ' },
        { kind: 'para', text: '{桜|さくら}が咲きます。' },
        { kind: 'note', text: '（注）x' },
      ],
      questions: [{ label: '問い', text: '{三寒四温|さんかんしおん}の時期は？', options: ['{風邪|かぜ}', '雨'], answer: 0, explain: '{風邪|かぜ}を引く人も多い。' }],
      guide: ['dịch'],
    });
    expect(() => parseReading('### chưa có chương')).toThrow(/sai định dạng/);
    expect(() => parseReading('## c1|a\n=== b\nQ 1 | x\n② y')).toThrow(/lựa chọn sai thứ tự/);
    expect(() => parseReading('## c1|a\n=== b\nQ 1 | x\n① y\nK ③ | z')).toThrow(/đáp án/);
    expect(() => parseReading('## c1|a\n=== b\nX lạ')).toThrow(/sai định dạng/);
  });

  it('hội thoại: bài, điểm ngữ pháp, câu hỏi và câu trả lời mẫu, ghi chú gắn vào dòng ngay trên', () => {
    const [l] = parseKaiwa(
      [
        '# chú thích',
        '## 36.2|Đã có thể: ～ようになりました',
        'G|V{辞書形|じしょけい} + ようになりました|Đã có thể…',
        'N|ghi chú của bài',
        'Q|{日本語|にほんご}が{話|はな}せますか。|Bạn nói được tiếng Nhật không?',
        'N|tình huống',
        'A|はい、{少|すこ}し。|Vâng, một chút.',
        'N|đã sửa',
        'A|いいえ。|Không.',
      ].join('\n'),
    );
    expect(l).toEqual({
      id: '36.2',
      media: [],
      title: 'Đã có thể: ～ようになりました',
      grammar: [{ pattern: 'V{辞書形|じしょけい} + ようになりました', meaning: 'Đã có thể…' }],
      notes: ['ghi chú của bài'],
      items: [
        {
          jp: '{日本語|にほんご}が{話|はな}せますか。',
          vi: 'Bạn nói được tiếng Nhật không?',
          notes: ['tình huống'],
          answers: [{ jp: 'はい、{少|すこ}し。', vi: 'Vâng, một chút.', note: 'đã sửa' }, { jp: 'いいえ。', vi: 'Không.' }],
        },
      ],
    });
    expect(() => parseKaiwa('Q|a|b')).toThrow(/chưa có bài/);
    expect(() => parseKaiwa('## 1|a\nA|x|y')).toThrow(/câu trả lời khi chưa có câu hỏi/);
    expect(() => parseKaiwa('## 1|a\nQ|x|y')).toThrow(/chưa có câu trả lời/);
    expect(() => parseKaiwa('## 1|a\nQ|x')).toThrow(/sai định dạng/);
    expect(() => parseKaiwa('## 1|a\nQ|x|y|z')).toThrow(/sai định dạng/);
    expect(() => parseKaiwa('## 1|a\n## 1|b')).toThrow(/trùng số bài/);
    expect(() => parseKaiwa('## 1|a\nX|lạ')).toThrow(/sai định dạng/);
    expect(() => parseKaiwa('## 1|a\nG|～ば')).toThrow(/sai định dạng/);
  });
});

describe('hội thoại: tự trả lời', () => {
  const sample = 'はい、{少|すこ}し{話|はな}せます。';
  const hits = (typed: string) =>
    matchAnswer(typed, sample)
      .segments.filter((s) => s.hit)
      .map((s) => s.text)
      .join('');

  it('gõ chữ Hán hay kana, hiragana hay katakana, có hay không dấu câu đều khớp', () => {
    for (const typed of ['はい、少し話せます。', 'はいすこしはなせます', 'ハイ　スコシ　ハナセマス', 'はい、少しはなせます']) {
      expect(matchAnswer(typed, sample).score, typed).toBe(100);
    }
    // Dấu câu không tính, không bị đánh dấu thiếu.
    expect(matchAnswer('はい', sample).segments.filter((s) => s.hit === null).map((s) => s.text)).toEqual(['、', '。']);
  });

  it('đánh dấu phần có và phần thiếu theo thứ tự câu mẫu, điểm tính theo số âm', () => {
    expect(hits('はい、話せます')).toBe('はい話せます');
    // はい(2) + はなせます(5) trên tổng はいすこしはなせます(10)
    expect(matchAnswer('はい、話せます', sample).score).toBe(70);
    expect(matchAnswer('', sample).score).toBe(0);
    expect(matchAnswer('いいえ、全然', sample).score).toBeLessThan(30);
    // Gõ đủ cách đọc của cụm chữ Hán thì tính cả cụm, gõ một phần thì chưa tính.
    expect(hits('すこ')).toBe('少');
    expect(hits('こ')).toBe('');
  });

  it('nhiều câu mẫu thì so với câu giống nhất; mã tiến độ theo cấp, bài, số câu', () => {
    const answers = [
      { jp: 'はい、{行|い}きます。', vi: 'Có' },
      { jp: 'いいえ、{行|い}きません。', vi: 'Không' },
    ];
    expect(bestMatch('いいえ、いきません', answers).answer.vi).toBe('Không');
    expect(kaiwaId('n4', '36.2', 0)).toBe('n4:ht-36.2-1');
  });
});

describe('định tuyến', () => {
  const routes: Route[] = [
    { page: 'home' },
    { page: 'notebook' },
    { page: 'notebook', level: 'n5' },
    { page: 'docs' },
    { page: 'docs', level: 'n5' },
    { page: 'docs', slug: '1000-cau-hoi-kaiwa-minna-n5-n4' },
    { page: 'docs', slug: '1000-cau-hoi-kaiwa-minna-n5-n4', level: 'co-ban' },
    { page: 'hub', level: 'n5', tab: 'tu-vung', script: 'hiragana' },
    { page: 'hub', level: 'co-ban', tab: 'co-ban', script: 'katakana' },
    { page: 'hub', level: 'n4', tab: 'phan-tich', script: 'hiragana' },
    { page: 'hub', level: 'n2', tab: 'doc-hieu', script: 'hiragana' },
    { page: 'reading', level: 'n3', id: 'c1' },
    { page: 'hub', level: 'n4', tab: 'hoi-thoai', script: 'hiragana' },
    { page: 'kaiwa', level: 'n4', id: '36.2', mode: 'danh-sach' },
    { page: 'kaiwa', level: 'n4', id: '26', mode: 'tu-tra-loi' },
    { page: 'kaiwa', level: 'n4', id: '50', mode: 'flashcard' },
    { page: 'vocab', level: 'n5', slug: 'danh-tu', mode: 'danh-sach' },
    { page: 'vocab', level: 'co-ban', slug: 'chao-hoi', mode: 'flashcard' },
    { page: 'vocab', level: 'n5', slug: 'chua-thuoc', mode: 'trac-nghiem' },
    { page: 'kanji', level: 'n5', slug: '001-020', mode: 'trac-nghiem' },
    { page: 'kanji', level: 'n5', slug: '001-010', mode: 'go-de-nho' },
    { page: 'kanji', level: 'n5', slug: '001-010', mode: 'trac-nghiem', test: 'tong-hop' },
    { page: 'kanji', level: 'n4', slug: 'bai-15', mode: 'trac-nghiem', test: 'ghep' },
    { page: 'kanji', level: 'n5', slug: '001-010', mode: 'danh-sach', char: '日' },
    { page: 'radicals', level: 'n5', filter: 'thuong-gap' },
    { page: 'grammar', level: 'n5', id: 'the-te' },
    { page: 'analysis', level: 'n5', id: 'phan-biet-wa-ga' },
    { page: 'plan', level: 'n5' },
    { page: 'plan', level: 'n5', day: 12 },
    { page: 'plan', level: 'n5', day: 3, part: 'chu-han', mode: 'flashcard' },
    { page: 'plan', level: 'n5', day: 3, part: 'ngu-phap' },
    { page: 'search', mode: 'tu' },
    { page: 'search', mode: 'tu', query: '食べる', level: 'n4' },
    { page: 'search', mode: 'cau', query: 'A=B & 薬を飲む？' },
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
    expect(parseRoute('?tai-lieu=')).toEqual({ page: 'docs' });
    expect(routeToSearch({ page: 'docs', slug: 'abc', level: 'n5' })).toBe('?tai-lieu=abc&cap=n5');
    expect(parseRoute('?tv=danh-tu&che-do=xyz')).toEqual({ page: 'vocab', level: 'n5', slug: 'danh-tu', mode: 'danh-sach' });
    expect(parseRoute('?np=the-te')).toEqual({ page: 'grammar', level: 'n5', id: 'the-te' });
    expect(parseRoute('?bt=')).toEqual({ page: 'radicals', level: 'n5', filter: 'tat-ca' });
  });

  it('lộ trình: đường dẫn gọn, ngày sai thì về bảng các ngày', () => {
    expect(routeToSearch({ page: 'plan', level: 'n5' })).toBe('?cap=n5&lo-trinh');
    expect(routeToSearch({ page: 'plan', level: 'n5', day: 5, part: 'tu-vung', mode: 'danh-sach' })).toBe('?cap=n5&lo-trinh=5&phan=tu-vung');
    expect(parseRoute('?cap=n5&lo-trinh=')).toEqual({ page: 'plan', level: 'n5' });
    expect(parseRoute('?cap=n5&lo-trinh=abc')).toEqual({ page: 'plan', level: 'n5' });
    expect(parseRoute('?cap=n5&lo-trinh=0')).toEqual({ page: 'plan', level: 'n5' });
    expect(parseRoute('?cap=n5&lo-trinh=2&phan=xyz')).toEqual({ page: 'plan', level: 'n5', day: 2 });
    expect(parseRoute('?lo-trinh')).toEqual({ page: 'plan', level: 'n5' });
  });
});

describe('cấp độ', () => {
  const empty: Level = { ...n5, id: 'x', vocabSets: [], words: [], radicals: [], kanji: [], kanjiSets: [], grammarSections: [], analyses: [], kaiwa: undefined };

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
      ['001-010', 10],
      ['011-020', 10],
      ['021-030', 10],
      ['031-045', 15],
    ]);
    expect(makeKanjiSets(list, 20).map((s) => [s.slug, s.kanji.length])).toEqual([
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
    expect(plainText('__{現代|げんだい}社会__の{問題|もんだい}')).toBe('現代社会の問題');
    expect(speechText('なん/なに')).toBe('なん、なに');
    expect(speechText('この～')).toBe('この');
    expect(speechText('A: 大丈夫？　B: うん。')).toBe('大丈夫？　うん。');
  });

  it('câu hội thoại tách thành từng lượt lời', () => {
    expect(dialogLines('A: 大丈夫？　B: うーん…。風邪を引いたみたい。')).toEqual(['A: 大丈夫？', 'B: うーん…。風邪を引いたみたい。']);
    expect(dialogLines('今週はずっと雨でしょう。')).toEqual(['今週はずっと雨でしょう。']);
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
    const list = suggest(index, 'jp', 'せんしゅ');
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

describe('tự điền âm chữ Hán (Hán Việt, On, Kun)', () => {
  it('Hán Việt: đúng dấu là đúng, sai dấu là gần đúng, chữ hai âm gõ một âm là đủ', () => {
    expect(checkHanviet('nhất', 'NHẤT')).toBe('correct');
    expect(checkHanviet(' NHẤT ', 'NHẤT')).toBe('correct');
    expect(checkHanviet('nhất'.normalize('NFD'), 'NHẤT')).toBe('correct');
    expect(checkHanviet('nhật', 'NHẤT')).toBe('close');
    expect(checkHanviet('nhat', 'NHẤT')).toBe('close');
    expect(checkHanviet('nhị', 'NHẤT')).toBe('wrong');
    expect(checkHanviet('truyện', 'TRUYỀN, TRUYỆN')).toBe('correct');
    expect(checkHanviet('', 'NHẤT')).toBe('wrong');
  });

  it('On, Kun: kana hoặc romaji, đủ mọi âm mới đúng, thứ tự tuỳ ý', () => {
    expect(checkReadings('イチ、イツ', ['イチ', 'イツ']).result).toBe('correct');
    expect(checkReadings('itsu, ichi', ['イチ', 'イツ']).result).toBe('correct');
    expect(checkReadings('いち いつ', ['イチ', 'イツ']).result).toBe('correct');
    const part = checkReadings('ichi', ['イチ', 'イツ']);
    expect(part).toMatchObject({ result: 'close', matched: 1, total: 2, missing: ['イツ'] });
    expect(checkReadings('ichi, abc', ['イチ']).result).toBe('close');
    expect(checkReadings('kyu', ['キュウ']).result).toBe('close');
    expect(checkReadings('kyuu', ['キュウ']).result).toBe('correct');
    expect(checkReadings('san', ['イチ', 'イツ']).result).toBe('wrong');
    // Okurigana: gõ cả đuôi hoặc phần gốc đều được, gõ dấu ・ cũng được.
    expect(checkReadings('ひとつ', ['ひと・つ']).result).toBe('correct');
    expect(checkReadings('ひと・つ', ['ひと・つ']).result).toBe('correct');
    expect(checkReadings('ugoku, ugokasu', ['うご・く', 'うご・かす']).result).toBe('correct');
  });

  it('chấm cả chữ: sai một ô là sai, đúng mọi ô mới đúng, bỏ trống hết thì chỉ mở đáp án', () => {
    const ichi = n5.kanji.find((k) => k.char === '一')!;
    const form = (hv: string, on: string, kun: string) => {
      const f = new FormData();
      f.set('hv', hv);
      f.set('on', on);
      f.set('kun', kun);
      return f;
    };
    expect(gradeKanji(ichi, form('', '', ''))).toBeNull();
    expect(gradeKanji(ichi, form('nhất', 'ichi, itsu', 'hito, hitotsu'))?.result).toBe('correct');
    expect(gradeKanji(ichi, form('nhất', 'ichi', 'hito'))?.result).toBe('close');
    expect(gradeKanji(ichi, form('nhất', '', ''))?.result).toBe('close');
    const wrong = gradeKanji(ichi, form('nhị', 'ichi, itsu', 'hitotsu'));
    expect(wrong?.result).toBe('wrong');
    expect(wrong?.parts?.map((p) => p.label)).toEqual(['Hán Việt', 'On', 'Kun']);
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

  it('bỏ loại từ đứng đầu (cơn, cái, con…) vẫn đúng, trừ chữ mà bỏ đi thì đổi nghĩa', () => {
    expect(checkMeaning('bão', 'cơn bão')).toBe('correct');
    expect(checkMeaning('bao', 'cơn bão')).toBe('correct');
    expect(checkMeaning('mèo', 'con mèo')).toBe('correct');
    expect(checkMeaning('sách', 'quyển sách')).toBe('correct');
    expect(checkMeaning('báo', 'tờ báo')).toBe('correct');
    expect(checkMeaning('bát', 'cái bát, chén')).toBe('correct');
    expect(checkMeaning('cơn bão', 'cơn bão')).toBe('correct');
    // "đôi khi" bỏ "đôi" thành "khi" (lúc), "căn hộ" bỏ "căn" thành "hộ": chỉ gần đúng.
    expect(checkMeaning('khi', 'đôi khi')).toBe('close');
    expect(checkMeaning('hộ', 'căn hộ')).toBe('close');
  });

  it('chung một chữ là gần đúng, khác hẳn là chưa đúng, để trống là chưa đúng', () => {
    expect(checkMeaning('tuần sau', 'tuần trước')).toBe('close');
    expect(checkMeaning('xe đạp', 'bác sĩ')).toBe('wrong');
    expect(checkMeaning('   ', 'bác sĩ')).toBe('wrong');
  });
});

describe('lộ trình học', () => {
  const ids = <T extends { id: string }>(xs: T[]) => xs.map((x) => x.id);
  const studyOf = (days: number) => buildPlan(n5, days).filter((d) => d.kind === 'study');

  it('chỉ lập cho cấp có chữ Hán, ngữ pháp', () => {
    expect(planAvailable(n5)).toBe(true);
    expect(planAvailable(coBan)).toBe(false);
  });

  it('chia đều, giữ thứ tự, lệch nhau nhiều nhất một phần tử', () => {
    const parts = spread([1, 2, 3, 4, 5, 6, 7], 3);
    expect(parts.flat()).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(parts.map((p) => p.length)).toEqual([2, 2, 3]);
    expect(spread([1, 2], 4).flat()).toEqual([1, 2]);
  });

  it('thứ tự ngữ pháp, bài phân tích tự chọn khớp đủ dữ liệu N5', () => {
    expect([...curated.n5.grammar].sort()).toEqual(ids(n5.grammarSections).sort());
    expect([...curated.n5.analyses].sort()).toEqual(ids(n5.analyses).sort());
  });

  it('30 ngày: ôn vào ngày 7, 14, 21, 28, tổng ôn ngày 30', () => {
    const plan = buildPlan(n5, 30);
    expect(plan).toHaveLength(30);
    expect(plan.map((d) => d.day)).toEqual(Array.from({ length: 30 }, (_, i) => i + 1));
    expect(plan.filter((d) => d.kind === 'review').map((d) => d.day)).toEqual([7, 14, 21, 28]);
    expect(plan[29].kind).toBe('final');
    expect(plan[6].covers).toEqual([1, 2, 3, 4, 5, 6]);
    expect(plan[29].covers).toHaveLength(25);
    // Ngày ôn gom nội dung các ngày được ôn.
    expect(ids(plan[6].words)).toEqual(plan.slice(0, 6).flatMap((d) => ids(d.words)));
    expect(isReviewDay(14, 30)).toBe(true);
    expect(isReviewDay(15, 30)).toBe(false);
  });

  it.each([7, 8, 14, 30, 45, 60, 90, 180])('%i ngày: mỗi từ, chữ Hán, bài học xuất hiện đúng một lần', (days) => {
    const study = studyOf(days);
    expect(study.length).toBeGreaterThan(0);
    expect(ids(study.flatMap((d) => d.words)).sort()).toEqual(ids(vocabSets.flatMap((s) => s.words)).sort());
    expect(ids(study.flatMap((d) => d.kanji)).sort()).toEqual(ids(kanjiList).sort());
    expect(ids(study.flatMap((d) => d.grammar)).sort()).toEqual(ids(grammarSections).sort());
    expect(ids(study.flatMap((d) => d.analyses)).sort()).toEqual(ids(n5.analyses).sort());
    // Ngày nào cũng có từ mới, và số từ giữa các ngày chênh nhau ít.
    const counts = study.map((d) => d.words.length);
    expect(Math.min(...counts)).toBeGreaterThan(0);
    expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(wordStreamsCount());
  });

  function wordStreamsCount() {
    return vocabSets.filter((s) => s.part === 'tu-loai').length + 1;
  }

  it('ngày nào cũng có cả danh từ lẫn động từ; ngữ pháp bắt đầu từ câu danh từ', () => {
    const study = studyOf(30);
    const nouns = new Set(findSet('danh-tu')!.words.map((w) => w.id));
    const verbs = new Set(['dong-tu-1', 'dong-tu-2', 'dong-tu-3'].flatMap((s) => findSet(s)!.words.map((w) => w.id)));
    for (const d of study) {
      expect(d.words.some((w) => nouns.has(w.id))).toBe(true);
      expect(d.words.some((w) => verbs.has(w.id))).toBe(true);
    }
    expect(study[0].grammar[0].id).toBe('danh-tu');
    // Bài phân tích chỉ có từ khoảng 1/3 lộ trình trở đi.
    const firstAnalysis = study.findIndex((d) => d.analyses.length > 0);
    expect(firstAnalysis).toBeGreaterThanOrEqual(Math.floor(study.length * 0.35));
  });

  it('càng ít ngày thì mỗi ngày học càng nhiều', () => {
    const [d14, d30, d60, d90] = [14, 30, 60, 90].map((n) => summarize(buildPlan(n5, n)));
    expect(d14.words).toBeGreaterThan(d30.words);
    expect(d30.minutes).toBeGreaterThan(d60.minutes);
    expect(d60.minutes).toBeGreaterThan(d90.minutes);
    expect(d30.studyDays + d30.reviewDays).toBe(30);
    expect(d30.lessons).toBe(n5.grammarSections.length + n5.analyses.length);
  });

  it('số ngày ngoài khoảng cho phép được đưa về 7–180', () => {
    expect(buildPlan(n5, 2)).toHaveLength(7);
    expect(buildPlan(n5, 999)).toHaveLength(180);
  });

  it('ngày tháng', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(daysBetween('2026-12-10', '2027-01-09')).toBe(30);
    expect(formatDate('2026-12-10')).toBe('T5, 10/12');
    expect(formatDate('2026-12-13', false)).toBe('13/12');
    const plan: Plan = { level: 'n5', days: 30, start: '2026-12-10', createdAt: 1, updatedAt: 1, done: [1, 2, 4], tests: {}, activeAt: 1, saved: [] };
    expect(calendarDay(plan, '2026-12-10')).toBe(1);
    expect(calendarDay(plan, '2026-12-14')).toBe(5);
    expect(calendarDay(plan, '2026-12-01')).toBeLessThan(1);
    expect(nextDay(plan)).toBe(3);
    expect(nextDay({ ...plan, done: Array.from({ length: 30 }, (_, i) => i + 1) })).toBeUndefined();
  });

  it('đọc dữ liệu lộ trình: bỏ mục hỏng, ngày đã xong ngoài khoảng', () => {
    const plans = normalizePlans({
      n5: { days: 30, start: '2026-12-10', createdAt: 5, done: [3, 1, 1, 31, 0, 'x'], tests: { 2: 80, 1: 90, 31: 50, 3: 150, 4: 'x', 5: 66.6 } },
      n4: { days: 30, start: 'hôm nay' },
      n3: null,
    });
    expect(Object.keys(plans)).toEqual(['n5']);
    expect(plans.n5).toEqual({
      level: 'n5',
      days: 30,
      start: '2026-12-10',
      createdAt: 5,
      updatedAt: 5,
      done: [1, 3],
      tests: { 2: 80, 5: 67 },
      activeAt: 5,
      saved: [],
    });
    expect(normalizePlans({ n5: { days: 30, start: '2026-12-10' } }).n5.tests).toEqual({});
    // Lộ trình đã lưu: bỏ mục hỏng, trùng số ngày với lộ trình đang học thì bỏ, sửa gần nhất đứng trước.
    const withSaved = normalizePlans({
      n5: {
        days: 30,
        start: '2026-12-10',
        createdAt: 9,
        activeAt: 12,
        saved: [
          { days: 60, start: '2026-11-01', createdAt: 3, updatedAt: 4, done: [1] },
          { days: 30, start: '2026-11-01', createdAt: 2 },
          { days: 90, start: '2026-11-01', createdAt: 5, updatedAt: 8 },
          'x',
        ],
      },
    }).n5;
    expect(withSaved.activeAt).toBe(12);
    expect(withSaved.saved.map((r) => [r.days, r.done])).toEqual([
      [90, []],
      [60, [1]],
    ]);
    expect(normalizePlans([1, 2])).toEqual({});
    expect(normalizePlans(undefined)).toEqual({});
  });

  it('gộp lộ trình hai máy: chọn sau thắng, lộ trình kia vào danh sách đã lưu, cùng lộ trình thì gộp ngày đã xong', () => {
    const base: Plan = { level: 'n5', days: 30, start: '2026-12-10', createdAt: 10, updatedAt: 10, done: [1, 2], tests: { 2: 60 }, activeAt: 10, saved: [] };
    const run = ({ level: _l, activeAt: _a, saved: _s, ...r }: Plan) => r;
    expect(mergePlans({ n5: base }, {})).toEqual({ n5: base });
    expect(mergePlans({}, { n5: base })).toEqual({ n5: base });
    const newer: Plan = { ...base, days: 60, createdAt: 20, updatedAt: 20, done: [], tests: {}, activeAt: 20 };
    expect(mergePlans({ n5: base }, { n5: newer }).n5).toEqual({ ...newer, saved: [run(base)] });
    expect(mergePlans({ n5: newer }, { n5: base }).n5).toEqual({ ...newer, saved: [run(base)] });
    // Máy kia chuyển lại lộ trình 30 ngày sau đó: 30 ngày là lộ trình đang học, 60 ngày vào danh sách đã lưu.
    const back: Plan = { ...base, activeAt: 30, saved: [run(newer)] };
    expect(mergePlans({ n5: newer }, { n5: back }).n5).toEqual({ ...base, activeAt: 30, saved: [run(newer)] });
    // Lập lại cùng số ngày (làm lại từ đầu): lộ trình cũ cùng số ngày bị bỏ.
    const restart: Plan = { ...base, createdAt: 40, updatedAt: 40, done: [], tests: {}, activeAt: 40 };
    expect(mergePlans({ n5: base }, { n5: restart }).n5).toEqual(restart);
    const moved: Plan = { ...base, start: '2026-12-12', updatedAt: 30, done: [3], tests: { 2: 40, 3: 90 } };
    expect(mergePlans({ n5: base }, { n5: moved }).n5).toEqual({ ...moved, done: [1, 2, 3], tests: { 2: 60, 3: 90 } });
    expect(mergePlans({ n5: moved }, { n5: base }).n5).toEqual({ ...moved, done: [1, 2, 3], tests: { 2: 60, 3: 90 } });
  });

  it('chọn lại lộ trình: lập mới, lộ trình cũ giữ nguyên tiến độ, chuyển lại học tiếp', () => {
    const lv = 'test-chon-lai';
    const cur = () => getPlans()[lv];
    createPlan(lv, 30, '2026-12-01');
    setDayDone(lv, 1, true);
    setDayDone(lv, 2, true);
    const first = cur().createdAt;
    // Chọn 60 ngày: lộ trình mới, lộ trình 30 ngày vào danh sách đã lưu với 2 ngày đã xong.
    createPlan(lv, 60, '2026-12-20');
    expect(cur()).toMatchObject({ days: 60, start: '2026-12-20', done: [] });
    expect(cur().saved.map((r) => [r.days, r.createdAt, r.done])).toEqual([[30, first, [1, 2]]]);
    setDayDone(lv, 1, true);
    // Chuyển lại 30 ngày: học tiếp đúng chỗ cũ, 60 ngày được cất lại.
    switchPlan(lv, first);
    expect(cur()).toMatchObject({ days: 30, start: '2026-12-01', createdAt: first, done: [1, 2] });
    expect(cur().saved.map((r) => [r.days, r.done])).toEqual([[60, [1]]]);
    // Lập lại cùng số ngày: làm lại từ đầu, chỉ lộ trình cùng số ngày bị thay.
    createPlan(lv, 60, '2026-12-22');
    expect(cur()).toMatchObject({ days: 60, start: '2026-12-22', done: [] });
    expect(cur().saved.map((r) => [r.days, r.done])).toEqual([[30, [1, 2]]]);
    // Xoá lộ trình đang học: lộ trình đã lưu thành lộ trình đang học.
    deletePlan(lv);
    expect(cur()).toMatchObject({ days: 30, done: [1, 2], saved: [] });
    createPlan(lv, 90);
    removeSavedPlan(lv, first);
    expect(cur().saved).toEqual([]);
    deletePlan(lv);
    expect(cur()).toBeUndefined();
  });

  it('học lần lượt: ngày sau chỉ mở khi các ngày trước đã xong', () => {
    const plan: Plan = { level: 'n5', days: 30, start: '2026-12-10', createdAt: 1, updatedAt: 1, done: [], tests: {}, activeAt: 1, saved: [] };
    expect(dayUnlocked(plan, 1)).toBe(true);
    expect(dayUnlocked(plan, 2)).toBe(false);
    const p2 = { ...plan, done: [1, 2] };
    expect(dayUnlocked(p2, 3)).toBe(true);
    expect(dayUnlocked(p2, 4)).toBe(false);
    // Bỏ đánh dấu ngày 2: ngày 3 khoá lại, ngày 1 vẫn mở.
    const p3 = { ...plan, done: [1, 3] };
    expect([1, 2, 3, 4].map((d) => dayUnlocked(p3, d))).toEqual([true, true, true, false]);
    // Xong hết thì mở hết.
    expect(dayUnlocked({ ...plan, done: Array.from({ length: 30 }, (_, i) => i + 1) }, 30)).toBe(true);
  });

  it('bài kiểm tra đầu ngày: ôn ngày hôm trước, làm một lần', () => {
    const days = buildPlan(n5, 30);
    const plan: Plan = { level: 'n5', days: 30, start: '2026-12-10', createdAt: 1, updatedAt: 1, done: [1], tests: {}, activeAt: 1, saved: [] };
    expect(needsEntryTest(plan, days, 1)).toBe(false);
    expect(needsEntryTest(plan, days, 2)).toBe(true);
    expect(needsEntryTest({ ...plan, tests: { 2: 40 } }, days, 2)).toBe(false);
    expect(needsEntryTest({ ...plan, done: [1, 2] }, days, 2)).toBe(false);

    let seed = 7;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (const prev of [days[0], days[6]]) {
      const { questions, marks } = buildEntryTest(n5, prev, rand);
      expect(questions.length).toBeGreaterThanOrEqual(10);
      expect(questions.length).toBeLessThanOrEqual(20);
      expect(new Set(questions.map((q) => q.key)).size).toBe(questions.length);
      const ids = new Set([...prev.words.map((w) => w.id), ...prev.kanji.map((k) => k.id)]);
      for (const q of questions) {
        expect(q.options.length).toBeGreaterThanOrEqual(2);
        expect(q.answer).toBeGreaterThanOrEqual(0);
        if (!q.key.startsWith('g:')) expect(ids.has(marks[q.key])).toBe(true);
      }
      expect(questions.some((q) => q.key.startsWith('k:'))).toBe(prev.kanji.some((k) => k.hanviet || k.words.length));
    }
  });

  it('hoàn thành ngày: mọi từ, chữ Hán đã đánh dấu và đã làm trắc nghiệm ngữ pháp', () => {
    const d = buildPlan(n5, 30)[0];
    const empty = { known: {}, unknown: {}, best: {} };
    const start = dayChecklist('n5', d.words, d.kanji, d.grammar, empty);
    expect(start).toMatchObject({ wordsLeft: d.words.length, kanjiLeft: d.kanji.length, ready: false });
    expect(start.grammar.length).toBeGreaterThan(0);
    // Đánh dấu hết (thuộc hay chưa thuộc đều tính là đã học qua), làm hết trắc nghiệm ngữ pháp.
    const ids = [...d.words, ...d.kanji].map((x) => x.id);
    const known = Object.fromEntries(ids.slice(0, 5).map((id) => [id, true as const]));
    const unknown = Object.fromEntries(ids.slice(5).map((id) => [id, true as const]));
    const marked = { known, unknown, best: {} };
    expect(dayChecklist('n5', d.words, d.kanji, d.grammar, marked)).toMatchObject({ wordsLeft: 0, kanjiLeft: 0, ready: false });
    const best = Object.fromEntries(start.grammar.map((g) => [`n5:np:${g.section.id}`, 40]));
    expect(dayChecklist('n5', d.words, d.kanji, d.grammar, { ...marked, best }).ready).toBe(true);
  });

  it('bài kiểm tra đầu ngày có đủ câu ở mọi cấp, mọi ngày', () => {
    for (const level of levels.filter(planAvailable)) {
      const days = buildPlan(level, 60);
      for (const prev of days.slice(0, -1)) {
        const { questions } = buildEntryTest(level, prev);
        expect(questions.length, `${level.id} ngày ${prev.day}`).toBeGreaterThan(0);
        expect(new Set(questions.map((q) => q.key)).size).toBe(questions.length);
        for (const q of questions) expect(new Set(q.options).size, `${level.id} ${q.key}`).toBe(q.options.length);
      }
    }
  });
});

describe('tra cứu: phân tích câu', () => {
  const rules = loadRules(levels);
  const dict = buildDictionary(levels);
  const names = (s: string) => findGrammar(s, rules).flatMap((h) => h.refs.map((r) => `${r.level}:${r.pattern.no}`));

  it('nhận diện: mỗi quy tắc bắt được ít nhất một câu ví dụ của mẫu', () => {
    const missed = rules.flatMap((r) =>
      r.refs
        .filter(({ pattern: p }) => p.examples.length > 0 && ![...p.examples, ...(p.practice ?? [])].some((e) => e.jp.match(r.regex)))
        .map((x) => `${r.level} ${x.section}/${x.pattern.no}`),
    );
    expect(missed).toEqual([]);
  });

  it('tìm mẫu theo cấp, bỏ mẫu nằm trong mẫu dài hơn', () => {
    expect(names('毎日勉強しなければなりません。')).toEqual(['n5:26']);
    expect(names('彼は忙しいにもかかわらず、来た。')).toContain('n2:4');
    expect(names('薬を飲んだほうがいいですよ。')).toContain('n4:081');
  });

  it('đưa từ đã chia về thể từ điển', () => {
    const cases = { 飲んだ: '飲む', 食べました: '食べる', 書いて: '書く', 行って: '行く', 高くない: '高い', 話せる: '話す', 勉強して: '勉強する' };
    for (const [from, to] of Object.entries(cases)) expect(baseForms(from), from).toContain(to);
  });

  it('tách câu, không làm mất chữ', () => {
    const s = '日本へ来てから、毎日日本語を勉強しています。';
    const tokens = tokenize(s, dict);
    expect(tokens.map((t) => t.text).join('')).toBe(s);
    expect(tokens.find((t) => t.text === '日本語')?.words[0]).toBeDefined();
    expect(tokens.find((t) => t.text === 'を')?.role).toBeDefined();
  });

  it('câu có sẵn trong bài thì trả về bản dịch của bài', () => {
    const corpus = buildCorpus(levels);
    const c = corpus.find((x) => x.jp.length > 12)!;
    expect(similarSentences(c.jp, corpus)[0]).toMatchObject({ exact: true, sentence: { jp: c.jp, vi: c.vi } });
    expect(similarSentences('あ', corpus)).toEqual([]);
  });
});
