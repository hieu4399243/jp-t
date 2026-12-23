import type { ReactNode } from 'react';

/**
 * Hiển thị văn bản có đánh dấu đơn giản trong dữ liệu sách:
 *   **chữ đậm**,  ~~ます~~ (phần bị gạch bỏ khi chia, ví dụ V~~ます~~たい),
 *   {漢字|かんじ} (furigana),  __chữ gạch chân__  và  ［1］ (chỗ trống cần điền trong bài đọc).
 */
export function RichText({ text }: { text: string }) {
  const parts: ReactNode[] = [];
  const re = /\*\*(.+?)\*\*|~~(.+?)~~|\{([^{}|]+)\|([^{}|]+)\}|__(.+?)__|［\s*([0-9０-９]+)\s*］/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    const key = m.index;
    if (m[1] !== undefined)
      parts.push(
        <strong key={key}>
          <RichText text={m[1]} />
        </strong>,
      );
    else if (m[2] !== undefined) parts.push(<s key={key}>{m[2]}</s>);
    else if (m[3] !== undefined)
      parts.push(
        <ruby key={key}>
          {m[3]}
          <rp>(</rp>
          <rt>{m[4]}</rt>
          <rp>)</rp>
        </ruby>,
      );
    else if (m[5] !== undefined)
      parts.push(
        <u key={key}>
          <RichText text={m[5]} />
        </u>,
      );
    else
      parts.push(
        <span key={key} className="blank" aria-label={`chỗ trống ${m[6]}`}>
          {m[6]}
        </span>,
      );
    last = re.lastIndex;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <>{parts}</>;
}

/** Bỏ ký hiệu đánh dấu, dùng cho thuộc tính title, aria-label, đọc thành tiếng... */
export function plainText(text: string): string {
  return text
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/~~(.+?)~~/g, '($1)')
    .replace(/\{([^{}|]+)\|[^{}|]+\}/g, '$1')
    .replace(/__(.+?)__/g, '$1');
}
