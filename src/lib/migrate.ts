/**
 * Các bộ từ đã chuyển từ N5 sang chặng Cơ bản (Kiến thức cơ bản thành trang riêng).
 * Dùng để chuyển tiến độ, sổ tay và đường dẫn cũ sang mã mới.
 */
export const BASIC_LEVEL = 'co-ban';
export const movedSets = ['chao-hoi', 'chu-cai-latinh'];

/** Đổi mã cũ "n5:chao-hoi-03", "n5:tv:chao-hoi" sang "co-ban:..."; mã khác giữ nguyên. */
export function movedId(id: string): string {
  for (const slug of movedSets) {
    if (id.startsWith(`n5:${slug}-`) || id === `n5:tv:${slug}`) return `${BASIC_LEVEL}:${id.slice(3)}`;
  }
  return id;
}
