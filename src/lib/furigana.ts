import { useState } from 'react';

const FURIGANA_KEY = 'jpt-furigana';

/** Bật/tắt furigana (đọc hiểu, hội thoại), nhớ lựa chọn cho lần sau. */
export function useFurigana(): [boolean, (on: boolean) => void] {
  const [on, setOn] = useState(() => {
    try {
      return localStorage.getItem(FURIGANA_KEY) !== 'off';
    } catch {
      return true;
    }
  });
  const set = (next: boolean) => {
    setOn(next);
    try {
      localStorage.setItem(FURIGANA_KEY, next ? 'on' : 'off');
    } catch {
      // Trình duyệt chặn lưu trữ: chỉ đổi trong phiên này.
    }
  };
  return [on, set];
}
