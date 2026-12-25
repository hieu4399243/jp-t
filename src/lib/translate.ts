/**
 * Dịch máy bằng Translator API có sẵn trong trình duyệt (Chrome, Edge trên máy tính): bộ dịch tải về một lần
 * rồi chạy trên máy, câu của người học không gửi đi đâu. Trình duyệt khác không có thì trang hiện nút mở Google Dịch.
 */
export type Lang = 'ja' | 'vi';

interface TranslatorLike {
  translate(text: string): Promise<string>;
}

interface TranslatorStatic {
  create(options: {
    sourceLanguage: Lang;
    targetLanguage: Lang;
    monitor?: (m: EventTarget) => void;
  }): Promise<TranslatorLike>;
}

const api = () => (globalThis as { Translator?: TranslatorStatic }).Translator;

export const translatorSupported = () => Boolean(api());

const ready = new Map<string, TranslatorLike>();

/** Phải gọi ngay trong lúc xử lý cú bấm: trình duyệt chỉ cho tải bộ dịch khi người dùng vừa bấm. */
export async function translateText(text: string, from: Lang, to: Lang, onProgress: (percent: number) => void): Promise<string> {
  const Translator = api();
  if (!Translator) throw new Error('Trình duyệt không có Translator API');
  const key = `${from}-${to}`;
  let translator = ready.get(key);
  if (!translator) {
    translator = await Translator.create({
      sourceLanguage: from,
      targetLanguage: to,
      monitor: (m) =>
        m.addEventListener('downloadprogress', (e) => onProgress(Math.round((e as unknown as { loaded: number }).loaded * 100))),
    });
    ready.set(key, translator);
  }
  return translator.translate(text);
}
