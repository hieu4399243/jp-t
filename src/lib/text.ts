/** Bỏ dấu tiếng Việt và viết thường để tìm kiếm không dấu: "Bữa sáng" → "bua sang". */
export function fold(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

const kanji = /[一-鿿々]/;

/**
 * Tìm phần của từ xuất hiện trong câu ví dụ để tô đậm, kể cả khi động từ đã chia
 * (食べる → 食べます: tô "食べ"). Trả về null nếu không tìm được đoạn đủ tin cậy.
 */
export function findInSentence(sentence: string, word: string): { start: number; end: number } | null {
  for (let len = word.length; len >= 1; len--) {
    const part = word.slice(0, len);
    // Đoạn quá ngắn chỉ toàn kana dễ khớp nhầm (ví dụ "た" trong "たべ").
    if (len < 2 && !kanji.test(part)) return null;
    const start = sentence.indexOf(part);
    if (start >= 0) return { start, end: start + len };
  }
  return null;
}

/** Câu hội thoại viết liền "A: …　B: …" (ngăn bằng dấu cách toàn góc) tách thành từng lượt lời. */
export function dialogLines(text: string): string[] {
  return text.split(/\s*　(?=[A-ZＡ-Ｚ]\s?[:：])/).filter(Boolean);
}
