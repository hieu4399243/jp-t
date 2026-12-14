/**
 * Tài liệu PDF ở trang Tài liệu (`?tai-lieu`). File PDF nằm trên Google Drive của tác giả; web chỉ giữ vài trang
 * đã cắt thành ảnh để người học xem thử trước khi tải. Cách thêm tài liệu: xem README, mục "Thêm tài liệu PDF".
 */
import list from './tai-lieu.json';
import { roadmap } from './levels';

export interface DocPreview {
  page: number;
  caption?: string;
}

export interface StudyDoc {
  slug: string;
  title: string;
  /** Tên file PDF trên máy, chỉ để `npm run tai-lieu` tìm file khi cắt ảnh */
  file: string;
  /** Link chia sẻ Google Drive của file */
  drive: string;
  /** Mã cấp độ trên lộ trình: n5, n4... */
  levels: string[];
  author: string;
  description: string;
  /** Bên trong có gì, mỗi ý một dòng */
  contents: string[];
  /** Các trang cho xem thử (trang bìa luôn có, không cần ghi) */
  preview: DocPreview[];
  /** Ba trường dưới do `npm run tai-lieu` điền */
  pages: number;
  bytes: number;
  /** Chiều cao / chiều rộng của trang */
  ratio: number;
}

export const docs: StudyDoc[] = list;

export function findDoc(slug: string): StudyDoc | undefined {
  return docs.find((d) => d.slug === slug);
}

/** Các cấp có tài liệu, theo thứ tự lộ trình. */
export function docLevels(): string[] {
  const used = new Set(docs.flatMap((d) => d.levels));
  return roadmap.map((s) => s.id).filter((id) => used.has(id));
}

export function levelLabel(id: string): string {
  return roadmap.find((s) => s.id === id)?.label ?? id.toUpperCase();
}

/** Ảnh trang đã cắt: `bia` là ảnh bìa nhỏ, số là trang xem thử. */
export function docImage(doc: StudyDoc, name: 'bia' | number, ext: 'avif' | 'jpg'): string {
  return `${import.meta.env.BASE_URL}tai-lieu/${doc.slug}/${name}.${ext}`;
}

/** Mã file trong link Google Drive (dạng /file/d/<mã>/view hoặc ?id=<mã>). */
export function driveId(url: string): string | undefined {
  return url.match(/\/d\/([\w-]{10,})/)?.[1] ?? url.match(/[?&]id=([\w-]{10,})/)?.[1];
}

export function driveLinks(doc: StudyDoc): { view: string; download: string } {
  const id = driveId(doc.drive);
  if (!id) return { view: doc.drive, download: doc.drive };
  return {
    view: `https://drive.google.com/file/d/${id}/view`,
    download: `https://drive.google.com/uc?export=download&id=${id}`,
  };
}

/** Dung lượng theo cách của Finder: 31851962 → "31,9 MB". */
export function formatSize(bytes: number): string {
  const fmt = (n: number) => new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 }).format(n);
  return bytes >= 1e6 ? `${fmt(bytes / 1e6)} MB` : `${fmt(Math.max(1, bytes / 1e3))} KB`;
}
