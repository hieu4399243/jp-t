/** Phát âm tiếng Nhật bằng Web Speech API của trình duyệt (không cần file âm thanh). */

let cachedVoice: SpeechSynthesisVoice | null | undefined;

function pickVoice(): SpeechSynthesisVoice | null {
  if (cachedVoice !== undefined && cachedVoice !== null) return cachedVoice;
  const voices = window.speechSynthesis.getVoices();
  const ja = voices.filter((v) => v.lang.toLowerCase().replace('_', '-').startsWith('ja'));
  // Ưu tiên giọng chất lượng cao nếu hệ điều hành có.
  cachedVoice = ja.find((v) => /premium|enhanced|natural|google/i.test(v.name)) ?? ja[0] ?? null;
  return cachedVoice;
}

export function speechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

/** true nếu đã tìm thấy giọng tiếng Nhật; danh sách giọng có thể nạp chậm nên kiểm tra lại sau. */
export function hasJapaneseVoice(): boolean {
  return speechSupported() && pickVoice() !== null;
}

export function onVoicesChanged(cb: () => void): () => void {
  if (!speechSupported()) return () => {};
  const handler = () => {
    cachedVoice = undefined;
    cb();
  };
  window.speechSynthesis.addEventListener('voiceschanged', handler);
  return () => window.speechSynthesis.removeEventListener('voiceschanged', handler);
}

/** Văn bản để đọc: "なん/なに" đọc thành hai từ, bỏ dấu ～, ký hiệu gạch bỏ và nhãn người nói "A:" của câu hội thoại. */
export function speechText(text: string): string {
  return text
    .replace(/(^|　)\s*[A-ZＡ-Ｚ]\s?[:：]\s*/g, '$1')
    .replace(/~~/g, '')
    .replace(/\s*\/\s*/g, '、')
    .replace(/[～〜]/g, '');
}

export function speak(text: string, rate = 0.9): void {
  if (!speechSupported()) return;
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(speechText(text));
  u.lang = 'ja-JP';
  u.rate = rate;
  const voice = pickVoice();
  if (voice) u.voice = voice;
  synth.speak(u);
}
