/**
 * Danh sách cấp độ và lộ trình trên trang chủ. Thêm cấp mới (ví dụ N1):
 *   1. Tạo thư mục src/data/n1/ với các file văn bản và index.ts giống src/data/n2/.
 *   2. Thêm cấp đó vào `levels`. Trạm N1 trên lộ trình sẽ tự mở.
 */
import { coBan } from './co-ban';
import { n2 } from './n2';
import { n3 } from './n3';
import { n4 } from './n4';
import { n5 } from './n5';
import type { Level } from './types';

/** Các cấp đã có nội dung. */
export const levels: Level[] = [coBan, n5, n4, n3, n2];

export function findLevel(id: string): Level | undefined {
  return levels.find((l) => l.id === id);
}

export interface RoadmapStop {
  id: string;
  label: string;
  /** Chữ trên nút tròn của trạm; mặc định là `label` */
  mark?: string;
  name: string;
  /** Mức năng lực của cấp, theo mô tả của kỳ thi JLPT */
  summary: string;
  /** Có nội dung thì trạm mở, không thì "Sắp có" */
  level?: Level;
}

/** Lộ trình từ dễ đến khó, hiện trên trang chủ: chặng Cơ bản rồi N5 → N1 theo JLPT. */
export const roadmap: RoadmapStop[] = [
  {
    id: 'co-ban',
    label: 'Cơ bản',
    mark: 'あ',
    name: 'Nhập môn',
    summary: 'Làm quen bảng chữ cái hiragana, katakana, câu chào hỏi hằng ngày và cách đọc chữ cái Latinh.',
  },
  { id: 'n5', label: 'N5', name: 'Sơ cấp', summary: 'Đọc hiểu câu cơ bản viết bằng hiragana, katakana và chữ Hán đơn giản.' },
  { id: 'n4', label: 'N4', name: 'Sơ cấp', summary: 'Hiểu tiếng Nhật cơ bản dùng trong sinh hoạt hằng ngày.' },
  { id: 'n3', label: 'N3', name: 'Trung cấp', summary: 'Hiểu tiếng Nhật trong các tình huống hằng ngày ở mức nhất định.' },
  { id: 'n2', label: 'N2', name: 'Trung cao cấp', summary: 'Hiểu tiếng Nhật hằng ngày và cả tin tức, bài báo về nhiều chủ đề.' },
  { id: 'n1', label: 'N1', name: 'Cao cấp', summary: 'Hiểu tiếng Nhật trong nhiều tình huống đa dạng, kể cả văn bản phức tạp.' },
].map((stop) => ({ ...stop, level: findLevel(stop.id) }));
