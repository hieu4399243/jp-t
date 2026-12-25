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

/** Tăng mỗi lần bắt đầu đọc thứ khác, để hàng đợi đang chạy tự dừng. */
let session = 0;
/** Báo cho nơi đang phát hàng đợi biết nó đã dừng. */
let onStopped: (() => void) | null = null;

export function stopSpeaking(): void {
  session++;
  const notify = onStopped;
  onStopped = null;
  notify?.();
  if (speechSupported()) window.speechSynthesis.cancel();
}

/** Đọc lần lượt từng câu. `onStep` nhận vị trí câu đang đọc, và null khi đọc xong hoặc bị dừng (kể cả khi bấm nghe chỗ khác). */
export function speakAll(texts: string[], rate: number, onStep: (index: number | null) => void): void {
  if (!speechSupported()) return;
  stopSpeaking();
  const mine = session;
  onStopped = () => onStep(null);
  const next = (i: number) => {
    if (mine !== session) return;
    if (i >= texts.length) return stopSpeaking();
    onStep(i);
    const u = utterance(texts[i], rate);
    // Nghỉ một nhịp giữa hai câu để kịp nhắc lại.
    u.onend = () => window.setTimeout(() => next(i + 1), i + 1 < texts.length ? 700 : 0);
    u.onerror = () => {
      if (mine === session) stopSpeaking();
    };
    window.speechSynthesis.speak(u);
  };
  next(0);
}

/** Giữ tham chiếu: Chrome có thể thu hồi đối tượng đang đọc làm mất sự kiện onend. */
let current: SpeechSynthesisUtterance | null = null;

function utterance(text: string, rate: number): SpeechSynthesisUtterance {
  current = new SpeechSynthesisUtterance(speechText(text));
  current.lang = 'ja-JP';
  current.rate = rate;
  const voice = pickVoice();
  if (voice) current.voice = voice;
  return current;
}

export function speak(text: string, rate = 0.9): void {
  if (!speechSupported()) return;
  stopSpeaking();
  window.speechSynthesis.speak(utterance(text, rate));
}
