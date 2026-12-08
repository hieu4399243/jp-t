import type { ReactNode } from 'react';

/**
 * Hiển thị văn bản có đánh dấu đơn giản trong dữ liệu sách:
 *   **chữ đậm**   và   ~~ます~~ (phần bị gạch bỏ khi chia, ví dụ V~~ます~~たい).
 */
export function RichText({ text }: { text: string }) {
  const parts: ReactNode[] = [];
  const re = /\*\*(.+?)\*\*|~~(.+?)~~/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    parts.push(m[1] !== undefined ? <strong key={m.index}>{m[1]}</strong> : <s key={m.index}>{m[2]}</s>);
    last = re.lastIndex;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <>{parts}</>;
}

/** Bỏ ký hiệu đánh dấu, dùng cho thuộc tính title, aria-label... */
export function plainText(text: string): string {
  return text.replace(/\*\*(.+?)\*\*/g, '$1').replace(/~~(.+?)~~/g, '($1)');
}
