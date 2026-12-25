/**
 * Đọc các file dữ liệu dạng văn bản của từng cấp (src/data/n5/...). Định dạng từng file được ghi ở
 * các dòng "#" đầu file. Giữ dữ liệu ở dạng văn bản để dễ chép thêm từ sách mà không phải viết code.
 */
import { toRomaji } from '../lib/romaji';
import { fold } from '../lib/text';
import type {
  Analysis,
  AnalysisBlock,
  AnalysisRow,
  Example,
  GrammarPart,
  GrammarSection,
  KaiwaLesson,
  KaiwaMedia,
  ListeningLesson,
  Kanji,
  KanjiSet,
  Radical,
  ReadingChapter,
  ReadingLine,
  ReadingPractice,
  Table,
  VocabPart,
  VocabSet,
  Word,
} from './types';

/** Các dòng có nội dung, bỏ dòng trống và dòng chú thích "# ...". */
function contentLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.trimEnd())
    .filter((l) => l.trim() !== '' && !/^#(\s|$)/.test(l));
}

function cells(line: string, sep = '|'): string[] {
  return line.split(sep).map((c) => c.trim());
}

function fail(what: string, line: string): never {
  throw new Error(`Dữ liệu ${what} sai định dạng: "${line}"`);
}

// ─── Từ vựng ────────────────────────────────────────────────────────────────

type RowKind = 'word' | 'katakana' | 'verb' | 'letter';

/** Mã cấp độ ("n5") đặt trước mã từ, mã chữ Hán để tiến độ các cấp không lẫn vào nhau. */
export interface IdOptions {
  level?: string;
}

export interface KanjiOptions extends IdOptions {
  /** Chữ → nghĩa tiếng Việt ngắn (xem parseKanjiMeanings) */
  meanings?: Map<string, string>;
}

function idOf(opts: IdOptions, id: string): string {
  return opts.level ? `${opts.level}:${id}` : id;
}

export interface VocabParseOptions extends IdOptions {
  /** Mô tả cho từng bộ (theo slug) */
  descriptions?: Record<string, string>;
  /** Tính âm Hán Việt của một từ, trả undefined nếu không tính được */
  hanviet?: (word: string) => string | undefined;
}

/**
 * Tiêu đề bộ: `## slug|tên|tên tiếng Nhật|biểu tượng|phần|kiểu`.
 * Dòng từ (kiểu word): `từ|kana|nghĩa|ghi chú|câu ví dụ|nghĩa câu ví dụ|loại từ|âm Hán Việt`.
 * Cột âm Hán Việt (nếu có) dùng thay cho âm tự ghép. Dòng `+ câu|nghĩa` thêm câu ví dụ cho từ ngay trên.
 */
export function parseVocab(text: string, opts: VocabParseOptions = {}): VocabSet[] {
  const sets: VocabSet[] = [];
  let kind: RowKind = 'word';
  for (const line of contentLines(text)) {
    if (line.startsWith('## ')) {
      const [slug, title, titleJp, icon, part, k] = cells(line.slice(3));
      if (!slug || !title || !part) fail('tiêu đề bộ từ', line);
      kind = (k || 'word') as RowKind;
      sets.push({
        slug,
        title,
        titleJp,
        icon,
        part: part as VocabPart,
        description: opts.descriptions?.[slug] ?? '',
        readingOnly: kind === 'letter' || undefined,
        words: [],
      });
      continue;
    }
    const set = sets.at(-1);
    if (!set) fail('từ vựng (chưa có tiêu đề bộ)', line);
    if (line.startsWith('+ ')) {
      const w = set.words.at(-1) ?? fail('câu ví dụ thêm (chưa có từ)', line);
      const [jp, vi = ''] = cells(line.slice(2));
      if (!jp) fail('câu ví dụ thêm', line);
      if (!w.example) w.example = { jp, vi };
      else (w.moreExamples ??= []).push({ jp, vi });
      continue;
    }
    const c = cells(line);
    let word: string, kana: string, meaning: string;
    let note = '', masu = '', origin = '', exJp = '', exVi = '', pos = '', hv = '';
    if (kind === 'verb') [word, kana, masu, meaning, note = ''] = c;
    else if (kind === 'katakana') [word, kana, meaning, note = '', origin = ''] = c;
    else [word, kana, meaning, note = '', exJp = '', exVi = '', pos = '', hv = ''] = c;
    if (!word || !meaning) fail('từ vựng', line);
    kana = kana || word;
    set.words.push({
      id: idOf(opts, `${set.slug}-${String(set.words.length + 1).padStart(2, '0')}`),
      word,
      kana,
      romaji: toRomaji(kana),
      meaning,
      // Âm ghi sẵn trong sách ("THỨ HỒI") viết giống âm tự ghép: "Thứ Hồi".
      hanviet: hv ? titleCase(hv) : opts.hanviet?.(word),
      note: note || undefined,
      masu: masu || undefined,
      origin: origin || undefined,
      pos: pos || undefined,
      example: exJp ? { jp: exJp, vi: exVi } : undefined,
    });
  }
  return sets;
}

/**
 * Bảng số đếm: tiêu đề `## id|tên|ghi chú|nhóm|mẫu nghĩa`, dòng `nhãn|cách viết|cách đọc`.
 * Mỗi bảng thành một bộ từ.
 */
export function parseCounters(text: string, opts: IdOptions = {}): VocabSet[] {
  const sets: VocabSet[] = [];
  let template = '{n}';
  for (const line of contentLines(text)) {
    if (line.startsWith('## ')) {
      const [slug, title, note, group, tpl] = cells(line.slice(3));
      if (!slug || !title || !group) fail('tiêu đề bảng số đếm', line);
      template = tpl || '{n}';
      sets.push({
        slug,
        title,
        titleJp: '',
        icon: group === 'thoi-gian' ? '📅' : '🔢',
        part: group as VocabPart,
        description: note,
        words: [],
      });
      continue;
    }
    const set = sets.at(-1);
    if (!set) fail('số đếm (chưa có tiêu đề bảng)', line);
    const [label, word, kana] = cells(line);
    if (!label || !word || !kana) fail('số đếm', line);
    // Nhãn là con số thì câu hỏi về nghĩa quá dễ đoán: bảng này chỉ luyện cách đọc.
    if (/\d/.test(label)) set.readingOnly = true;
    const meaning = label === '?' ? `${template.replace('{n}', 'mấy')}?` : template.replace('{n}', label);
    set.words.push({
      id: idOf(opts, `${set.slug}-${String(set.words.length + 1).padStart(2, '0')}`),
      word,
      kana,
      romaji: toRomaji(kana),
      meaning: meaning.charAt(0).toUpperCase() + meaning.slice(1),
    });
  }
  return sets;
}

// ─── Nhóm từ gom lại từ các bộ theo bài ─────────────────────────────────────

/** Chữ của từ, bỏ phần gợi ý trong ngoặc (kể cả ngoặc lồng nhau): "（（人）に～を）頼む" → "頼む". */
export function wordKey(word: string): string {
  let s = word;
  for (let prev = ''; prev !== s; ) {
    prev = s;
    s = s.replace(/[（(][^（）()]*[）)]/g, '');
  }
  return s.trim();
}

function groupSet(slug: string, title: string, titleJp: string, icon: string, part: VocabPart): VocabSet {
  return { slug, title, titleJp, icon, part, grouped: true, description: '', words: [] };
}

/**
 * Nhóm từ tự chia (theo chủ đề...) từ các từ đã có trong `words`: dòng `## slug|tên|tên tiếng Nhật|biểu tượng`
 * rồi các từ ngăn bằng ";", ghi theo wordKey. Chữ trùng nhiều mục thì lấy cả các mục; "取る#2" là mục thứ 2 theo thứ tự trong `words`.
 */
export function parseVocabGroups(text: string, words: Word[], part: VocabPart): VocabSet[] {
  const byKey = new Map<string, Word[]>();
  for (const w of words) {
    const k = wordKey(w.word);
    byKey.set(k, [...(byKey.get(k) ?? []), w]);
  }
  const sets: VocabSet[] = [];
  for (const line of contentLines(text)) {
    if (line.startsWith('## ')) {
      const [slug, title, titleJp = '', icon = ''] = cells(line.slice(3));
      if (!slug || !title) fail('nhóm từ', line);
      sets.push(groupSet(slug, title, titleJp, icon, part));
      continue;
    }
    const set = sets.at(-1) ?? fail('nhóm từ (chưa có tiêu đề nhóm)', line);
    for (const item of cells(line, ';').filter(Boolean)) {
      const [, key, nth] = item.match(/^(.*?)(?:#(\d+))?$/)!;
      const found = byKey.get(key) ?? fail('nhóm từ (không có từ này)', item);
      set.words.push(...(nth ? [found[Number(nth) - 1] ?? fail('nhóm từ (không có mục này)', item)] : found));
    }
  }
  return sets;
}

/** Các cặp "chữ|cách đọc" của một từ, để nhận ra cùng một từ ở hai nguồn: bỏ phần trong ngoặc và する ở cuối. */
function matchKeys(word: string, kana: string): string[] {
  const parts = (s: string) => wordKey(s).split('/').map((x) => x.trim().replace(/(?<=.)する$/, ''));
  return parts(word).flatMap((w) => parts(kana).map((k) => `${w}|${k}`));
}

/**
 * Bộ từ trọng tâm (định dạng ghi ở đầu file trong-tam.txt): `## slug|tên|tên tiếng Nhật|biểu tượng|loại từ`,
 * dòng từ `từ|kana|nghĩa|âm Hán Việt hoặc từ gốc`. Từ đã có trong `known` (cấp này trước, rồi các cấp dưới)
 * giữ mã và câu ví dụ của từ đó nên chung tiến độ, chỉ thay nghĩa; từ chưa có thì nằm thêm trong `extra` của bộ.
 */
export function parseKeyVocab(text: string, known: Word[], opts: VocabParseOptions = {}): VocabSet[] {
  const byKey = new Map<string, Word>();
  for (const w of known) for (const k of matchKeys(w.word, w.kana)) if (!byKey.has(k)) byKey.set(k, w);
  const sets: (VocabSet & { extra: Word[] })[] = [];
  let pos = '';
  for (const line of contentLines(text)) {
    if (line.startsWith('## ')) {
      const [slug, title, titleJp, icon, p] = cells(line.slice(3));
      if (!slug || !title || !p) fail('tiêu đề bộ từ trọng tâm', line);
      pos = p;
      sets.push({ ...groupSet(slug, title, titleJp, icon, 'trong-tam'), extra: [] });
      continue;
    }
    const set = sets.at(-1) ?? fail('từ trọng tâm (chưa có tiêu đề bộ)', line);
    const [word, k, meaning, last, ...rest] = cells(line);
    if (!word || !meaning || last === undefined || rest.length > 0) fail('từ trọng tâm', line);
    const kana = k || word;
    const base = { word, kana, romaji: toRomaji(kana), meaning };
    const same = matchKeys(word, kana).map((x) => byKey.get(x)).find(Boolean);
    if (same) {
      set.words.push({ ...same, ...base, pos: same.pos ?? pos });
      continue;
    }
    const latin = /^[a-z]/.test(last);
    const w: Word = {
      ...base,
      // Mã theo vị trí trong bộ, tính cả từ dùng chung.
      id: idOf(opts, `${set.slug}-${String(set.words.length + 1).padStart(2, '0')}`),
      hanviet: latin ? undefined : last || opts.hanviet?.(word),
      origin: latin ? last : undefined,
      pos,
    };
    set.words.push(w);
    set.extra.push(w);
  }
  return sets;
}

/** Một nhóm loại từ: các ký hiệu loại từ của sách thuộc nhóm (chuỗi rỗng là từ sách không ghi loại). */
export interface PosGroup {
  slug: string;
  title: string;
  titleJp: string;
  icon: string;
  pos: string[];
}

/** Gom từ theo loại từ của sách, giữ thứ tự trong sách; nhóm không có từ nào thì bỏ. */
export function groupByPos(words: Word[], groups: PosGroup[]): VocabSet[] {
  return groups
    .map((g) => {
      const set = groupSet(g.slug, g.title, g.titleJp, g.icon, 'tu-loai');
      set.words = words.filter((w) => g.pos.includes(w.pos ?? ''));
      return set;
    })
    .filter((s) => s.words.length > 0);
}

// ─── Chữ Hán ────────────────────────────────────────────────────────────────

/** Dòng: `chữ|Hán Việt|tên gọi|ý nghĩa|*` */
export function parseRadicals(text: string): Radical[] {
  return contentLines(text).map((line) => {
    const [chars, hanviet, names, meaning, star] = cells(line);
    if (!chars || !hanviet) fail('bộ thủ', line);
    return { chars, hanviet, names, meaning, common: star === '*' };
  });
}

function splitList(s: string): string[] {
  return s
    ? s
        .split('、')
        .map((x) => x.trim())
        .filter(Boolean)
    : [];
}

/** Nghĩa ngắn của từng chữ Hán. Dòng: `chữ|nghĩa`. */
export function parseKanjiMeanings(text: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const line of contentLines(text)) {
    const [char, meaning] = cells(line);
    if (!char || !meaning) fail('nghĩa chữ Hán', line);
    out.set(char, meaning);
  }
  return out;
}

/**
 * Nghĩa trong câu chuyện gợi nhớ: chữ được tô đậm kèm nghĩa viết hoa, "**XOAY 回** chuyển..." → "xoay".
 * Bỏ qua khi phần viết hoa chỉ là âm Hán Việt ("**KHOÁN 券**"), vì như vậy không phải là nghĩa.
 */
export function storyMeaning(story: string | undefined, char: string, hanviet: string): string | undefined {
  const m = story?.match(new RegExp(`\\*\\*([^*]*?)\\s*${char}\\*\\*`));
  const meaning = m?.[1].trim().toLowerCase();
  if (!meaning) return undefined;
  const hv = hanviet.split(',').map((h) => fold(h.trim()));
  return hv.includes(fold(meaning)) ? undefined : meaning;
}

/**
 * Dòng: `số|chữ|Hán Việt|On|Kun|từ;kana;nghĩa // ...|câu chuyện gợi nhớ`. Dòng tiêu đề bài `## slug|tên` được bỏ qua
 * (xem parseKanjiLessons). Nghĩa lấy từ `opts.meanings`, không có thì trích từ câu chuyện gợi nhớ.
 */
export function parseKanji(text: string, opts: KanjiOptions = {}): Kanji[] {
  return contentLines(text)
    .filter((line) => !line.startsWith('## '))
    .map((line) => {
      const [no, char, hv, on, kun, words, story] = cells(line);
      if (!/^\d+$/.test(no) || !char) fail('chữ Hán', line);
      const hanviet = hv === '—' ? '' : hv;
      return {
        id: idOf(opts, `kj-${no}`),
        no: Number(no),
        char,
        hanviet,
        on: splitList(on),
        kun: splitList(kun),
        story: story || undefined,
        meaning: opts.meanings?.get(char) ?? storyMeaning(story, char, hanviet),
        words: (words ?? '')
          .split('//')
          .map((w) => w.trim())
          .filter(Boolean)
          .map((w) => {
            // Nghĩa có thể chứa "; " (nhiều nghĩa): ghép lại phần sau cách đọc.
            const [word, kana, ...rest] = cells(w, ';');
            const meaning = rest.filter(Boolean).join('; ');
            if (!word || !kana || !meaning) fail('từ ví dụ của chữ Hán', line);
            return { word, kana, meaning };
          }),
      };
    });
}

/** Chữ Hán chia theo bài: mỗi dòng `## slug|tên` mở một bộ, các chữ bên dưới thuộc bộ đó. */
export function parseKanjiLessons(text: string, opts: KanjiOptions = {}): { kanji: Kanji[]; sets: KanjiSet[] } {
  const kanji = parseKanji(text, opts);
  const byNo = new Map(kanji.map((k) => [k.no, k]));
  const sets: KanjiSet[] = [];
  for (const line of contentLines(text)) {
    if (line.startsWith('## ')) {
      const [slug, title] = cells(line.slice(3));
      if (!slug || !title) fail('tiêu đề bài chữ Hán', line);
      sets.push({ slug, title, kanji: [] });
      continue;
    }
    const set = sets.at(-1) ?? fail('chữ Hán (chưa có tiêu đề bài)', line);
    set.kanji.push(byNo.get(Number(cells(line)[0]))!);
  }
  return { kanji, sets };
}

// ─── Ngữ pháp ───────────────────────────────────────────────────────────────

function parseExample(body: string, label?: string): Example {
  const [jp, vi = ''] = cells(body);
  return { jp, vi, label };
}

/**
 * Dòng: `=== id|tên|nhãn|phần`, `> giới thiệu`, `T tên bảng` + `| ô | ô`, `P số|mẫu|nghĩa|ghi chú`,
 * `E[nhãn] câu|nghĩa`, `N ghi chú`, `- ý giải thích`, `X[nhãn] câu|nghĩa` (ví dụ của ý giải thích ngay trên),
 * `S công thức kết hợp`, `Q[nhãn] câu tiếng Việt|đáp án tiếng Nhật` (bài dịch sang tiếng Nhật).
 * Bảng `T` đặt trước mọi mẫu thì thuộc cả bài; đặt sau một mẫu `P` thì thuộc mẫu đó (trước ví dụ: hiện ở đầu mẫu,
 * sau ví dụ/giải thích: hiện ở cuối mẫu). Ý giải thích viết trước mọi câu ví dụ thì hiện trước câu ví dụ.
 */
export function parseGrammar(text: string): GrammarSection[] {
  const sections: GrammarSection[] = [];
  let lastTable: Table | undefined;
  for (const line of contentLines(text)) {
    if (!line.startsWith('| ')) lastTable = undefined;
    if (line.startsWith('=== ')) {
      const [id, title, tag, part] = cells(line.slice(4));
      if (!id || !title || !part) fail('tiêu đề phần ngữ pháp', line);
      sections.push({ id, title, tag, part: part as GrammarPart, intro: [], tables: [], patterns: [] });
      continue;
    }
    const s = sections.at(-1);
    if (!s) fail('ngữ pháp (chưa có tiêu đề phần)', line);
    const p = s.patterns.at(-1);
    if (line.startsWith('> ')) s.intro.push(line.slice(2).trim());
    else if (line.startsWith('T ')) {
      const table = { title: line.slice(2).trim(), rows: [] };
      if (!p) s.tables.push(table);
      // Bảng đứng trước ví dụ của mẫu (bảng chia) hiện ở đầu mẫu, đứng sau ví dụ/giải thích (bảng so sánh) hiện ở cuối.
      else if (p.examples.length === 0 && !p.points) (p.tables ??= []).push(table);
      else (p.endTables ??= []).push(table);
      lastTable = table;
    } else if (line.startsWith('| ')) {
      const t = lastTable ?? fail('bảng (chưa có dòng T)', line);
      t.rows.push(cells(line.slice(2)));
    } else if (line.startsWith('P ')) {
      const [no, pattern, meaning, note] = cells(line.slice(2));
      if (!no || !pattern || !meaning) fail('mẫu ngữ pháp', line);
      s.patterns.push({ no, pattern, meaning, note: note || undefined, examples: [] });
    } else if (line.startsWith('E')) {
      const m = line.match(/^E(?:\[(.+?)\])?\s+(.*)$/) ?? fail('ví dụ', line);
      (p ?? fail('ví dụ (chưa có mẫu P)', line)).examples.push(parseExample(m[2], m[1]));
    } else if (line.startsWith('N ')) {
      if (!p) fail('ghi chú (chưa có mẫu P)', line);
      p.note = p.note ? `${p.note} ${line.slice(2).trim()}` : line.slice(2).trim();
    } else if (line.startsWith('-')) {
      if (!p) fail('ý giải thích (chưa có mẫu P)', line);
      if (!p.points && p.examples.length === 0) p.pointsFirst = true;
      (p.points ??= []).push({ text: line.slice(1).trim(), examples: [] });
    } else if (line.startsWith('S ')) {
      const q = p ?? fail('công thức (chưa có mẫu P)', line);
      (q.forms ??= []).push(line.slice(2).trim());
    } else if (line.startsWith('Q')) {
      const m = line.match(/^Q(?:\[(.+?)\])?\s+(.*)$/) ?? fail('bài dịch', line);
      const [vi, jp] = cells(m[2]);
      if (!vi || !jp) fail('bài dịch (cần câu tiếng Việt | đáp án)', line);
      const q = p ?? fail('bài dịch (chưa có mẫu P)', line);
      (q.practice ??= []).push({ jp, vi, label: m[1] });
    } else if (line.startsWith('X')) {
      const m = line.match(/^X(?:\[(.+?)\])?\s+(.*)$/) ?? fail('ví dụ của ý giải thích', line);
      const point = p?.points?.at(-1) ?? fail('ví dụ của ý giải thích (chưa có dòng -)', line);
      point.examples.push(parseExample(m[2], m[1]));
    } else fail('ngữ pháp', line);
  }
  return sections;
}

// ─── Phân tích chuyên sâu ───────────────────────────────────────────────────

function analysisExample(body: string): AnalysisBlock {
  const [mark, jp, vi, note] = cells(body);
  return { kind: 'example', mark: mark || undefined, text: jp, vi: vi || undefined, note: note || undefined };
}

export function parseAnalysis(text: string): Analysis[] {
  const list: Analysis[] = [];
  let row: AnalysisRow | null = null;
  for (const line of contentLines(text)) {
    const [, tag, body = ''] = line.match(/^(\S+)\s?(.*)$/) ?? [];
    if (tag === '===') {
      const [id, title] = cells(body);
      list.push({ id, no: list.length + 1, title, columns: [{ title: '', subtitle: '' }, { title: '', subtitle: '' }], rows: [] });
      row = null;
      continue;
    }
    const a = list.at(-1) ?? fail('phân tích (chưa có tiêu đề)', line);
    switch (tag) {
      case 'H': {
        const [l, r] = body.split('||').map((side) => {
          const [title, subtitle = ''] = cells(side);
          return { title, subtitle };
        });
        a.columns = [l, r];
        break;
      }
      case 'ROW':
        row = { left: [], right: [] };
        a.rows.push(row);
        break;
      case 'S':
        if (!row?.shared || row.left.length || row.right.length) {
          row = { shared: [], left: [], right: [] };
          a.rows.push(row);
        }
        row.shared!.push({ kind: 'text', text: body });
        break;
      case 'SE': {
        if (!row) fail('ví dụ chung (chưa có S)', line);
        const [l, r] = body.split('||');
        row.left.push(analysisExample(l));
        if (r) row.right.push(analysisExample(r));
        break;
      }
      case 'L':
      case 'R':
        if (!row) fail('phân tích (chưa có ROW)', line);
        (tag === 'L' ? row.left : row.right).push({ kind: 'text', text: body });
        break;
      case 'LE':
      case 'RE':
        if (!row) fail('phân tích (chưa có ROW)', line);
        (tag === 'LE' ? row.left : row.right).push(analysisExample(body));
        break;
      default:
        fail('phân tích', line);
    }
  }
  return list;
}

// ─── Đọc hiểu ───────────────────────────────────────────────────────────────

const readingLineKinds: Record<string, ReadingLine['kind']> = { T: 'title', R: 'right', P: 'para', L: 'line', N: 'note' };
const optionMarks = ['①', '②', '③', '④', '⑤'];

/** Như cells nhưng giữ nguyên dấu | nằm trong furigana {漢字|かな}. */
function rubyCells(line: string): string[] {
  return line.split(/\|(?![^{}]*\})/).map((c) => c.trim());
}

/**
 * Tài liệu đọc hiểu theo chương (định dạng ghi ở đầu file doc-hieu.txt):
 * phần lý thuyết (### mục, - ý, > ví dụ, | bảng |) rồi các bài luyện (=== 練習❶ | đề bài).
 */
export function parseReading(text: string): ReadingChapter[] {
  const chapters: ReadingChapter[] = [];
  let practice: ReadingPractice | null = null;
  for (const line of contentLines(text)) {
    if (line.startsWith('## ')) {
      const [id, title, subtitle = ''] = rubyCells(line.slice(3));
      if (!id || !title) fail('đọc hiểu (chương)', line);
      chapters.push({ id, title, subtitle, theory: [], practices: [] });
      practice = null;
      continue;
    }
    const chapter = chapters.at(-1) ?? fail('đọc hiểu (chưa có chương)', line);
    if (line.startsWith('=== ')) {
      const [label, instruction = ''] = rubyCells(line.slice(4));
      // Mã bài không có tiền tố cấp: điểm lưu bằng scoreKey(cấp, 'dh', mã).
      practice = { id: `${chapter.id}-${chapter.practices.length + 1}`, label, instruction, body: [], questions: [], guide: [] };
      chapter.practices.push(practice);
      continue;
    }
    if (!practice) {
      // Phần lý thuyết
      const [, mark, body = ''] = line.match(/^(###|-|>|\|)\s?(.*)$/) ?? fail('đọc hiểu (lý thuyết)', line);
      if (mark === '|') {
        const row = rubyCells(line.replace(/^\||\|$/g, ''));
        const last = chapter.theory.at(-1);
        if (last?.kind === 'table') last.rows!.push(row);
        else chapter.theory.push({ kind: 'table', text: '', rows: [row] });
      } else {
        chapter.theory.push({ kind: mark === '###' ? 'heading' : mark === '-' ? 'point' : 'example', text: body });
      }
      continue;
    }
    const [, tag, body = ''] = line.match(/^(\S+)\s?(.*)$/) ?? [];
    if (readingLineKinds[tag]) {
      practice.body.push({ kind: readingLineKinds[tag], text: body });
    } else if (tag === 'Q') {
      const [no, q = ''] = rubyCells(body);
      practice.questions.push({ label: `問${no}`, text: q, options: [], answer: -1, explain: '' });
    } else if (optionMarks.includes(tag)) {
      const q = practice.questions.at(-1) ?? fail('đọc hiểu (lựa chọn khi chưa có câu hỏi)', line);
      if (optionMarks.indexOf(tag) !== q.options.length) fail('đọc hiểu (lựa chọn sai thứ tự)', line);
      q.options.push(body);
    } else if (tag === 'K') {
      const q = practice.questions.at(-1) ?? fail('đọc hiểu (đáp án khi chưa có câu hỏi)', line);
      const [mark, explain = ''] = rubyCells(body);
      q.answer = optionMarks.indexOf(mark);
      if (q.answer < 0 || q.answer >= q.options.length) fail('đọc hiểu (đáp án)', line);
      q.explain = explain;
    } else if (tag === 'D') {
      practice.guide.push(body);
    } else {
      fail('đọc hiểu', line);
    }
  }
  return chapters;
}

// ─── Hội thoại ──────────────────────────────────────────────────────────────

const mediaKinds: KaiwaMedia['kind'][] = ['audio', 'video'];

/**
 * Hội thoại theo bài (định dạng ghi ở đầu file hoi-thoai.txt): `## số bài|tiêu đề`, `G|mẫu ngữ pháp|nghĩa`,
 * `Q|câu tiếng Nhật|dịch` rồi một hay nhiều `A|câu trả lời mẫu|dịch`, `N|ghi chú` (của dòng Q hoặc A ngay trên, chưa có câu nào thì của bài),
 * `M|audio hoặc video|nhãn|mã file Google Drive|nhóm` (nhóm có thể bỏ; bài nghe, video của giáo trình).
 */
export function parseKaiwa(text: string): KaiwaLesson[] {
  const lessons: KaiwaLesson[] = [];
  for (const line of contentLines(text)) {
    if (line.startsWith('## ')) {
      const [id, title, ...rest] = rubyCells(line.slice(3));
      if (!id || !title || rest.length > 0) fail('hội thoại (bài)', line);
      if (lessons.some((l) => l.id === id)) fail('hội thoại (trùng số bài)', line);
      lessons.push({ id, title, grammar: [], notes: [], items: [], media: [] });
      continue;
    }
    const lesson = lessons.at(-1) ?? fail('hội thoại (chưa có bài)', line);
    const [tag, ...cols] = rubyCells(line);
    const item = lesson.items.at(-1);
    if (tag === 'N') {
      if (cols.length !== 1 || !cols[0]) fail('hội thoại', line);
      const answer = item?.answers.at(-1);
      if (answer) answer.note = answer.note ? `${answer.note} ${cols[0]}` : cols[0];
      else (item?.notes ?? lesson.notes).push(cols[0]);
    } else if (tag === 'M') {
      const kind = mediaKinds.find((k) => k === cols[0]);
      const [, label, drive, group] = cols;
      if (cols.length < 3 || cols.length > 4 || !kind || !label || !/^[\w-]{20,}$/.test(drive)) fail('hội thoại (bài nghe)', line);
      lesson.media.push({ kind, label, drive, ...(group && { group }) });
    } else if (tag === 'G' || tag === 'Q' || tag === 'A') {
      const [jp, vi] = cols;
      if (cols.length !== 2 || !jp || !vi) fail('hội thoại', line);
      if (tag === 'G') lesson.grammar.push({ pattern: jp, meaning: vi });
      else if (tag === 'Q') lesson.items.push({ jp, vi, answers: [], notes: [] });
      else (item ?? fail('hội thoại (câu trả lời khi chưa có câu hỏi)', line)).answers.push({ jp, vi });
    } else {
      fail('hội thoại', line);
    }
  }
  for (const l of lessons) {
    const q = l.items.find((i) => i.answers.length === 0);
    if (q) fail('hội thoại (câu chưa có câu trả lời)', q.jp);
  }
  return lessons;
}

// ─── Âm Hán Việt của từ ─────────────────────────────────────────────────────

const kanjiChar = /[一-鿿]/;

function titleCase(s: string): string {
  return s
    .toLocaleLowerCase('vi')
    .split(' ')
    .map((w) => w.charAt(0).toLocaleUpperCase('vi') + w.slice(1))
    .join(' ');
}

/**
 * Âm Hán Việt của một từ, ghép từ âm của từng chữ Hán trong từ (bỏ qua kana).
 * Trả undefined nếu từ không có chữ Hán hoặc có chữ chưa biết âm.
 */
export function makeHanviet(map: Map<string, string>) {
  return (word: string): string | undefined => {
    // Bỏ phần gợi ý trong ngoặc, ví dụ "（～を）中止（する）" → "中止".
    const first = word.split('/')[0].replace(/[（(][^）)]*[）)]/g, '');
    const parts: string[] = [];
    for (const ch of first) {
      if (ch === '々' && parts.length) parts.push(parts[parts.length - 1]);
      else if (kanjiChar.test(ch)) {
        const hv = map.get(ch);
        if (!hv) return undefined;
        parts.push(titleCase(hv.split(',')[0].trim()));
      }
    }
    return parts.length ? parts.join(' ') : undefined;
  };
}

// ─── Luyện nghe ─────────────────────────────────────────────────────────────

/** Bài luyện nghe (định dạng ghi ở đầu file nghe.txt). Mỗi bài phải có đủ từ, câu, hội thoại, câu hỏi với đúng một đáp án đúng. */
export function parseListening(text: string): ListeningLesson[] {
  const lessons: ListeningLesson[] = [];
  for (const line of contentLines(text)) {
    if (line.startsWith('## ')) {
      const [id, page = id] = rubyCells(line.slice(3));
      lessons.push({ id, page, words: [], sentences: [], dialog: [], question: { jp: '', vi: '' }, options: [] });
      continue;
    }
    const lesson = lessons.at(-1) ?? fail('luyện nghe (chưa có bài)', line);
    const [tag, ...cols] = rubyCells(line);
    const size = tag === 'D' ? 3 : tag === '*' || tag === '-' ? 1 : 2;
    if (cols.length !== size || cols.some((c) => !c)) fail('luyện nghe', line);
    if (tag === 'W') lesson.words.push({ jp: cols[0], vi: cols[1] });
    else if (tag === 'S') lesson.sentences.push({ jp: cols[0], vi: cols[1] });
    else if (tag === 'D') lesson.dialog.push({ speaker: cols[0], jp: cols[1], vi: cols[2] });
    else if (tag === '?') lesson.question = { jp: cols[0], vi: cols[1] };
    else if (tag === '*' || tag === '-') lesson.options.push({ jp: cols[0], correct: tag === '*' });
    else fail('luyện nghe', line);
  }
  for (const l of lessons)
    if (!l.words.length || !l.sentences.length || !l.dialog.length || !l.question.jp || l.options.filter((o) => o.correct).length !== 1)
      fail('luyện nghe (thiếu phần)', `## ${l.id}`);
  return lessons;
}
