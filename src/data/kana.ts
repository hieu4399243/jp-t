export type Script = 'hiragana' | 'katakana';

export interface KanaChar {
  char: string;
  romaji: string;
}

/** Một hàng trong bảng; null là ô trống (ví dụ hàng や chỉ có や・ゆ・よ). */
export type KanaRow = (KanaChar | null)[];

export interface KanaTable {
  id: 'basic' | 'dakuten' | 'youon';
  title: string;
  description: string;
  columns: number;
  rows: KanaRow[];
}

/** Ký tự hiragana và romaji, '・' đánh dấu ô trống. */
function row(chars: string, romaji: string): KanaRow {
  const r = romaji.split(' ');
  return [...chars].map((c, i) => (c === '・' ? null : { char: c, romaji: r[i] }));
}

/** Âm ghép (拗音) gồm 2 ký tự nên tách bằng dấu cách. */
function comboRow(chars: string, romaji: string): KanaRow {
  const c = chars.split(' ');
  const r = romaji.split(' ');
  return c.map((ch, i) => ({ char: ch, romaji: r[i] }));
}

const hiraganaTables: KanaTable[] = [
  {
    id: 'basic',
    title: 'Âm cơ bản',
    description: '46 chữ cái gốc (五十音), học đầu tiên.',
    columns: 5,
    rows: [
      row('あいうえお', 'a i u e o'),
      row('かきくけこ', 'ka ki ku ke ko'),
      row('さしすせそ', 'sa shi su se so'),
      row('たちつてと', 'ta chi tsu te to'),
      row('なにぬねの', 'na ni nu ne no'),
      row('はひふへほ', 'ha hi fu he ho'),
      row('まみむめも', 'ma mi mu me mo'),
      row('や・ゆ・よ', 'ya - yu - yo'),
      row('らりるれろ', 'ra ri ru re ro'),
      row('わ・・・を', 'wa - - - wo'),
      row('ん・・・・', 'n - - - -'),
    ],
  },
  {
    id: 'dakuten',
    title: 'Âm đục & bán đục',
    description: 'Thêm dấu ゛(dakuten) hoặc ゜(handakuten) vào chữ gốc.',
    columns: 5,
    rows: [
      row('がぎぐげご', 'ga gi gu ge go'),
      row('ざじずぜぞ', 'za ji zu ze zo'),
      row('だぢづでど', 'da ji zu de do'),
      row('ばびぶべぼ', 'ba bi bu be bo'),
      row('ぱぴぷぺぽ', 'pa pi pu pe po'),
    ],
  },
  {
    id: 'youon',
    title: 'Âm ghép',
    description: 'Chữ cột い ghép với ゃ・ゅ・ょ viết nhỏ.',
    columns: 3,
    rows: [
      comboRow('きゃ きゅ きょ', 'kya kyu kyo'),
      comboRow('しゃ しゅ しょ', 'sha shu sho'),
      comboRow('ちゃ ちゅ ちょ', 'cha chu cho'),
      comboRow('にゃ にゅ にょ', 'nya nyu nyo'),
      comboRow('ひゃ ひゅ ひょ', 'hya hyu hyo'),
      comboRow('みゃ みゅ みょ', 'mya myu myo'),
      comboRow('りゃ りゅ りょ', 'rya ryu ryo'),
      comboRow('ぎゃ ぎゅ ぎょ', 'gya gyu gyo'),
      comboRow('じゃ じゅ じょ', 'ja ju jo'),
      comboRow('びゃ びゅ びょ', 'bya byu byo'),
      comboRow('ぴゃ ぴゅ ぴょ', 'pya pyu pyo'),
    ],
  },
];

/** Hiragana (U+3041–U+3096) → katakana: cộng 0x60 vào mã ký tự. */
export function toKatakana(text: string): string {
  return [...text]
    .map((c) => {
      const code = c.charCodeAt(0);
      return code >= 0x3041 && code <= 0x3096 ? String.fromCharCode(code + 0x60) : c;
    })
    .join('');
}

const katakanaTables: KanaTable[] = hiraganaTables.map((t) => ({
  ...t,
  rows: t.rows.map((r) => r.map((k) => (k ? { ...k, char: toKatakana(k.char) } : null))),
}));

export function kanaTables(script: Script): KanaTable[] {
  return script === 'hiragana' ? hiraganaTables : katakanaTables;
}

export function allKana(script: Script, tableIds?: KanaTable['id'][]): KanaChar[] {
  return kanaTables(script)
    .filter((t) => !tableIds || tableIds.includes(t.id))
    .flatMap((t) => t.rows.flat())
    .filter((k): k is KanaChar => k !== null);
}
