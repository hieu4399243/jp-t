/**
 * Chuyển kana sang romaji Hepburn, viết trường âm theo mặt chữ như khi gõ bàn phím:
 * おう → ou, ええ → ee, ー → lặp lại nguyên âm trước (コーヒー → koohii).
 */

const base: Record<string, string> = {
  あ: 'a', い: 'i', う: 'u', え: 'e', お: 'o',
  か: 'ka', き: 'ki', く: 'ku', け: 'ke', こ: 'ko',
  が: 'ga', ぎ: 'gi', ぐ: 'gu', げ: 'ge', ご: 'go',
  さ: 'sa', し: 'shi', す: 'su', せ: 'se', そ: 'so',
  ざ: 'za', じ: 'ji', ず: 'zu', ぜ: 'ze', ぞ: 'zo',
  た: 'ta', ち: 'chi', つ: 'tsu', て: 'te', と: 'to',
  だ: 'da', ぢ: 'ji', づ: 'zu', で: 'de', ど: 'do',
  な: 'na', に: 'ni', ぬ: 'nu', ね: 'ne', の: 'no',
  は: 'ha', ひ: 'hi', ふ: 'fu', へ: 'he', ほ: 'ho',
  ば: 'ba', び: 'bi', ぶ: 'bu', べ: 'be', ぼ: 'bo',
  ぱ: 'pa', ぴ: 'pi', ぷ: 'pu', ぺ: 'pe', ぽ: 'po',
  ま: 'ma', み: 'mi', む: 'mu', め: 'me', も: 'mo',
  や: 'ya', ゆ: 'yu', よ: 'yo',
  ら: 'ra', り: 'ri', る: 'ru', れ: 're', ろ: 'ro',
  わ: 'wa', ゐ: 'i', ゑ: 'e', を: 'wo', ん: 'n', ゔ: 'vu',
  ぁ: 'a', ぃ: 'i', ぅ: 'u', ぇ: 'e', ぉ: 'o', ゃ: 'ya', ゅ: 'yu', ょ: 'yo', ゎ: 'wa',
};

/** Âm ghép hai chữ (tính trên hiragana). */
const pairs: Record<string, string> = {
  きゃ: 'kya', きゅ: 'kyu', きょ: 'kyo', ぎゃ: 'gya', ぎゅ: 'gyu', ぎょ: 'gyo',
  しゃ: 'sha', しゅ: 'shu', しょ: 'sho', しぇ: 'she', じゃ: 'ja', じゅ: 'ju', じょ: 'jo', じぇ: 'je',
  ちゃ: 'cha', ちゅ: 'chu', ちょ: 'cho', ちぇ: 'che', ぢゃ: 'ja', ぢゅ: 'ju', ぢょ: 'jo',
  にゃ: 'nya', にゅ: 'nyu', にょ: 'nyo', ひゃ: 'hya', ひゅ: 'hyu', ひょ: 'hyo',
  びゃ: 'bya', びゅ: 'byu', びょ: 'byo', ぴゃ: 'pya', ぴゅ: 'pyu', ぴょ: 'pyo',
  みゃ: 'mya', みゅ: 'myu', みょ: 'myo', りゃ: 'rya', りゅ: 'ryu', りょ: 'ryo',
  // Âm mở rộng thường gặp trong từ katakana
  てぃ: 'ti', でぃ: 'di', てゅ: 'tyu', でゅ: 'dyu', とぅ: 'tu', どぅ: 'du',
  ふぁ: 'fa', ふぃ: 'fi', ふぇ: 'fe', ふぉ: 'fo', ふゅ: 'fyu',
  うぃ: 'wi', うぇ: 'we', うぉ: 'wo', いぇ: 'ye', つぁ: 'tsa', つぃ: 'tsi', つぇ: 'tse', つぉ: 'tso',
  ゔぁ: 'va', ゔぃ: 'vi', ゔぇ: 've', ゔぉ: 'vo', くぁ: 'kwa', ぐぁ: 'gwa',
};

/** Một số câu có は đọc là "wa" mà quy tắc chữ-theo-chữ không đoán được. */
const exceptions: Record<string, string> = {
  こんにちは: 'konnichiwa',
  こんばんは: 'konbanwa',
};

function toHiragana(text: string): string {
  // ァ (U+30A1) … ヶ (U+30F6) → ぁ (U+3041) …; ヷ-ヺ ít gặp, giữ nguyên.
  return text.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
}

function convertOne(kana: string): string {
  const exact = exceptions[kana];
  if (exact) return exact;
  const s = toHiragana(kana);
  let out = '';
  let geminate = false;
  let afterN = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === 'っ') {
      geminate = true;
      afterN = false;
      continue;
    }
    if (c === 'ー') {
      const vowel = out.match(/[aiueo](?=[^aiueo]*$)/)?.[0];
      if (vowel) out += vowel;
      afterN = false;
      continue;
    }
    let syl = pairs[s.slice(i, i + 2)];
    if (syl) i++;
    else syl = base[c];
    if (syl === undefined) {
      // Dấu câu, ～, chữ số, chữ Latinh: giữ dạng đọc được.
      if (c === '～' || c === '〜') out += '~';
      else if (/[・\s、。]/.test(c)) out += ' ';
      else if (/[0-9A-Za-z]/.test(c)) out += c.toLowerCase();
      geminate = false;
      afterN = false;
      continue;
    }
    if (geminate) {
      out += syl.startsWith('ch') ? 't' : syl[0];
      geminate = false;
    }
    // ん trước nguyên âm hoặc y: thêm dấu ' để không đọc nhầm (kin'en, hon'ya).
    if (afterN && /^[aiueoy]/.test(syl)) out += "'";
    out += syl;
    afterN = c === 'ん';
  }
  return out.replace(/\s+/g, ' ').trim();
}

/** Chuyển kana sang romaji. Nhiều cách đọc ngăn bằng "/" được giữ nguyên dấu "/". */
export function toRomaji(kana: string): string {
  return kana
    .split('/')
    .map((k) => convertOne(k.trim()))
    .join(' / ');
}
