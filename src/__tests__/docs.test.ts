import { describe, expect, it } from 'vitest';
import { docs, driveId, driveLinks, formatSize } from '../data/documents';
import { roadmap } from '../data/levels';

/** Ảnh xem trước đã cắt trong public/tai-lieu (chỉ lấy tên file, không tải ảnh). */
const images = new Set(
  Object.keys(import.meta.glob('../../public/tai-lieu/*/*.{avif,jpg}')).map((p) => p.replace('../../public/tai-lieu/', '')),
);

describe('tài liệu PDF', () => {
  it('slug không trùng, chỉ gồm chữ thường, số và gạch ngang', () => {
    const slugs = docs.map((d) => d.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const s of slugs) expect(s).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  describe.each(docs.map((d) => [d.slug, d] as const))('%s', (_slug, doc) => {
    it('đủ thông tin, cấp độ có trên lộ trình, link Drive đọc được', () => {
      expect(doc.title.trim()).not.toBe('');
      expect(doc.author.trim()).not.toBe('');
      expect(doc.description.trim()).not.toBe('');
      expect(doc.levels.length).toBeGreaterThan(0);
      for (const id of doc.levels) expect(roadmap.map((s) => s.id)).toContain(id);
      expect(driveId(doc.drive), doc.drive).toBeDefined();
    });

    it('đã chạy npm run tai-lieu: có số trang, dung lượng, tỉ lệ trang', () => {
      expect(doc.pages).toBeGreaterThan(0);
      expect(doc.bytes).toBeGreaterThan(0);
      expect(doc.ratio).toBeGreaterThan(0);
    });

    it('trang xem thử nằm trong file, không trùng, có đủ ảnh', () => {
      const pages = doc.preview.map((p) => p.page);
      expect(pages.length).toBeGreaterThan(0);
      expect(new Set(pages).size).toBe(pages.length);
      for (const p of pages) expect(p >= 1 && p <= doc.pages, `trang ${p}`).toBe(true);
      for (const name of ['bia', ...pages]) {
        for (const ext of ['avif', 'jpg']) expect(images.has(`${doc.slug}/${name}.${ext}`), `${doc.slug}/${name}.${ext}`).toBe(true);
      }
    });
  });

  it('đọc mã file từ nhiều dạng link Google Drive', () => {
    expect(driveId('https://drive.google.com/file/d/1q4cYzYyRxW1YlxnemnVuXeMvOG60Br2P/view?usp=drive_link')).toBe(
      '1q4cYzYyRxW1YlxnemnVuXeMvOG60Br2P',
    );
    expect(driveId('https://drive.google.com/open?id=1q4cYzYyRxW1YlxnemnVuXeMvOG60Br2P')).toBe('1q4cYzYyRxW1YlxnemnVuXeMvOG60Br2P');
    expect(driveId('https://example.com/file.pdf')).toBeUndefined();
    expect(driveLinks({ ...docs[0], drive: 'https://drive.google.com/file/d/abcdefghijklmn/view' })).toEqual({
      view: 'https://drive.google.com/file/d/abcdefghijklmn/view',
      download: 'https://drive.google.com/uc?export=download&id=abcdefghijklmn',
    });
  });

  it('ghi dung lượng kiểu Việt Nam', () => {
    expect(formatSize(31851962)).toBe('31,9 MB');
    expect(formatSize(2_000_000)).toBe('2 MB');
    expect(formatSize(850_000)).toBe('850 KB');
  });
});
