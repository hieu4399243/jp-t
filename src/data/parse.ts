/**
 * Đọc các file dữ liệu dạng văn bản của từng cấp (src/data/n5/...). Định dạng từng file được ghi ở
 * các dòng "#" đầu file. Giữ dữ liệu ở dạng văn bản để dễ chép thêm từ sách mà không phải viết code.
 */
import { toRomaji } from '../lib/romaji';
import type {
  Analysis,
  AnalysisBlock,
  AnalysisRow,
  Example,
  GrammarPart,
  GrammarSection,
  Kanji,
  Radical,
  VocabPart,
  VocabSet,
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

function idOf(opts: IdOptions, id: string): string {
  return opts.level ? `${opts.level}:${id}` : id;
}

export interface VocabParseOptions extends IdOptions {
  /** Mô tả cho từng bộ (theo slug) */
  descriptions?: Record<string, string>;
  /** Tính âm Hán Việt của một từ, trả undefined nếu không tính được */
  hanviet?: (word: string) => string | undefined;
}

/** Tiêu đề bộ: `## slug|tên|tên tiếng Nhật|biểu tượng|phần|kiểu` */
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
    const c = cells(line);
    let word: string, kana: string, meaning: string;
    let note = '', masu = '', origin = '', exJp = '', exVi = '';
    if (kind === 'verb') [word, kana, masu, meaning, note = ''] = c;
    else if (kind === 'katakana') [word, kana, meaning, note = '', origin = ''] = c;
    else [word, kana, meaning, note = '', exJp = '', exVi = ''] = c;
    if (!word || !meaning) fail('từ vựng', line);
    kana = kana || word;
    set.words.push({
      id: idOf(opts, `${set.slug}-${String(set.words.length + 1).padStart(2, '0')}`),
      word,
      kana,
      romaji: toRomaji(kana),
      meaning,
      hanviet: opts.hanviet?.(word),
      note: note || undefined,
      masu: masu || undefined,
      origin: origin || undefined,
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

/** Dòng: `số|chữ|Hán Việt|On|Kun|từ;kana;nghĩa // ...` */
export function parseKanji(text: string, opts: IdOptions = {}): Kanji[] {
  return contentLines(text).map((line) => {
    const [no, char, hv, on, kun, words] = cells(line);
    if (!/^\d+$/.test(no) || !char) fail('chữ Hán', line);
    return {
      id: idOf(opts, `kj-${no}`),
      no: Number(no),
      char,
      hanviet: hv === '—' ? '' : hv,
      on: splitList(on),
      kun: splitList(kun),
      words: (words ?? '')
        .split('//')
        .map((w) => w.trim())
        .filter(Boolean)
        .map((w) => {
          const [word, kana, meaning] = cells(w, ';');
          if (!word || !kana || !meaning) fail('từ ví dụ của chữ Hán', line);
          return { word, kana, meaning };
        }),
    };
  });
}

// ─── Ngữ pháp ───────────────────────────────────────────────────────────────

function parseExample(body: string, label?: string): Example {
  const [jp, vi = ''] = cells(body);
  return { jp, vi, label };
}

export function parseGrammar(text: string): GrammarSection[] {
  const sections: GrammarSection[] = [];
  for (const line of contentLines(text)) {
    if (line.startsWith('=== ')) {
      const [id, title, tag, part] = cells(line.slice(4));
      if (!id || !title || !part) fail('tiêu đề phần ngữ pháp', line);
      sections.push({ id, title, tag, part: part as GrammarPart, intro: [], tables: [], patterns: [] });
      continue;
    }
    const s = sections.at(-1);
    if (!s) fail('ngữ pháp (chưa có tiêu đề phần)', line);
    if (line.startsWith('> ')) s.intro.push(line.slice(2).trim());
    else if (line.startsWith('T ')) s.tables.push({ title: line.slice(2).trim(), rows: [] });
    else if (line.startsWith('| ')) {
      const t = s.tables.at(-1) ?? fail('bảng (chưa có dòng T)', line);
      t.rows.push(cells(line.slice(2)));
    } else if (line.startsWith('P ')) {
      const [no, pattern, meaning, note] = cells(line.slice(2));
      if (!no || !pattern || !meaning) fail('mẫu ngữ pháp', line);
      s.patterns.push({ no, pattern, meaning, note: note || undefined, examples: [] });
    } else if (line.startsWith('E')) {
      const m = line.match(/^E(?:\[(.+?)\])?\s+(.*)$/) ?? fail('ví dụ', line);
      const p = s.patterns.at(-1) ?? fail('ví dụ (chưa có mẫu P)', line);
      p.examples.push(parseExample(m[2], m[1]));
    } else if (line.startsWith('N ')) {
      const p = s.patterns.at(-1) ?? fail('ghi chú (chưa có mẫu P)', line);
      p.note = p.note ? `${p.note} ${line.slice(2).trim()}` : line.slice(2).trim();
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
    const first = word.split('/')[0];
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
