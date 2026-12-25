export interface Example {
  /** Câu tiếng Nhật */
  jp: string;
  /** Nghĩa tiếng Việt */
  vi: string;
  /** Nhãn hiển thị trước câu, ví dụ ①, ○, × */
  label?: string;
  /** Ghi chú thêm (hiện nhỏ, sau nghĩa) */
  note?: string;
}

export interface Word {
  /** Mã duy nhất, dạng `<cấp>:<slug-bộ>-<số>`, ví dụ `n5:danh-tu-12` */
  id: string;
  /** Cách viết thông dụng (kanji hoặc kana). Nhiều cách viết ngăn bằng "/". */
  word: string;
  /** Cách đọc bằng hiragana/katakana. Nhiều cách đọc ngăn bằng "/". */
  kana: string;
  /** Phiên âm Hepburn, sinh tự động từ kana; trường âm viết "ou", "uu"... như khi gõ bàn phím */
  romaji: string;
  /** Nghĩa tiếng Việt */
  meaning: string;
  /** Âm Hán Việt (nếu mọi chữ Hán trong từ đều có trong danh sách chữ Hán) */
  hanviet?: string;
  /** Ghi chú cách dùng */
  note?: string;
  /** Động từ: thể ます */
  masu?: string;
  /** Từ katakana: từ gốc tiếng nước ngoài */
  origin?: string;
  /** Loại từ theo ký hiệu trong sách: N, V I, V II, V III, Aい, Aな, Adv, Exp... (xem posLabel) */
  pos?: string;
  example?: Example;
  /** Các câu ví dụ tiếp theo (sách N3 có nhiều câu cho một từ, mỗi nghĩa một câu) */
  moreExamples?: Example[];
}

/** Phần trong sách: Kiến thức cơ bản, Từ vựng theo chủ đề, theo từ loại, số đếm, thời gian, theo bài (N4, N3, N2), từ trọng tâm JLPT (N3) */
export type VocabPart = 'co-ban' | 'chu-de' | 'tu-loai' | 'so-dem' | 'thoi-gian' | 'bai-hoc' | 'trong-tam';

export interface VocabSet {
  slug: string;
  title: string;
  titleJp: string;
  description: string;
  icon: string;
  part: VocabPart;
  /** true: chỉ luyện cách đọc (bảng số đếm...), vì các đáp án nghĩa quá dễ đoán */
  readingOnly?: boolean;
  /** Bộ gom lại từ các bộ theo bài (theo loại từ, theo chủ đề): từ đã nằm trong bộ khác, không tính thêm lần nữa */
  grouped?: boolean;
  /** Bộ gom có thêm từ riêng (từ trọng tâm): những từ trong `words` chỉ có ở bộ này */
  extra?: Word[];
  words: Word[];
}

export interface Radical {
  /** Chữ bộ thủ, có thể gồm các biến thể viết liền nhau, ví dụ 人亻 */
  chars: string;
  hanviet: string;
  /** Tên gọi tiếng Nhật */
  names: string;
  meaning: string;
  /** Bộ thủ thường gặp (đánh dấu ★ trong sách) */
  common: boolean;
}

export interface KanjiWord {
  word: string;
  /** Có thể có nhiều cách đọc ngăn bằng "/" */
  kana: string;
  meaning: string;
}

export interface Kanji {
  /** Mã dạng `kj-001` */
  id: string;
  /** Số thứ tự trong sách */
  no: number;
  char: string;
  /** Âm Hán Việt; trống với chữ Nhật tự tạo (quốc tự) */
  hanviet: string;
  on: string[];
  kun: string[];
  words: KanjiWord[];
  /** Câu chuyện gợi nhớ cách viết (N3), chữ in hoa kèm bộ thủ tô đậm bằng **...** */
  story?: string;
  /** Nghĩa tiếng Việt ngắn của chữ, ví dụ "làm việc" (file nghia-chu-han.txt, hoặc trích từ câu chuyện gợi nhớ) */
  meaning?: string;
}

export interface KanjiSet {
  slug: string;
  title: string;
  kanji: Kanji[];
}

/** Bảng: dòng đầu là tiêu đề cột */
export interface Table {
  title: string;
  rows: string[][];
}

/** Một ý giải thích cách dùng của mẫu ngữ pháp, có thể kèm câu ví dụ riêng (câu sai/đúng...). */
export interface GrammarPoint {
  text: string;
  examples: Example[];
}

export interface GrammarPattern {
  /** Số thứ tự trong sách, ví dụ "12", "28.1", "に-3" */
  no: string;
  pattern: string;
  meaning: string;
  note?: string;
  examples: Example[];
  /** Các ý giải thích (いみ, ☆ lưu ý) */
  points?: GrammarPoint[];
  /** Bảng của riêng mẫu này, hiện trước câu ví dụ (bảng chia) */
  tables?: Table[];
  /** Bảng của riêng mẫu này, hiện sau phần giải thích (bảng so sánh) */
  endTables?: Table[];
  /** Công thức kết hợp (khung "cách kết hợp" của sách N3), mỗi dòng một công thức */
  forms?: string[];
  /** true: sách đặt phần giải thích trước câu ví dụ (N3) */
  pointsFirst?: boolean;
  /** Bài dịch sang tiếng Nhật: `vi` là đề, `jp` là đáp án tham khảo */
  practice?: Example[];
}

/** Mã phần ngữ pháp của từng cấp, ví dụ N5: 'dong-tu', 'tinh-tu-danh-tu', 'tro-tu' (trợ từ có cách hiện riêng). */
export type GrammarPart = string;

export interface GrammarSection {
  id: string;
  title: string;
  /** Nhãn ngắn hiển thị trên thẻ, ví dụ "Vて" */
  tag: string;
  part: GrammarPart;
  intro: string[];
  tables: Table[];
  patterns: GrammarPattern[];
}

export interface AnalysisBlock {
  kind: 'text' | 'example';
  text: string;
  /** Ví dụ: nhãn ○ × ・ ① ... */
  mark?: string;
  vi?: string;
  note?: string;
}

export interface AnalysisRow {
  /** Hàng chung cho cả hai cột */
  shared?: AnalysisBlock[];
  left: AnalysisBlock[];
  right: AnalysisBlock[];
}

export interface AnalysisColumn {
  title: string;
  subtitle: string;
}

export interface Analysis {
  id: string;
  no: number;
  title: string;
  columns: [AnalysisColumn, AnalysisColumn];
  rows: AnalysisRow[];
}

/** Một dòng phần lý thuyết của chương đọc hiểu: tiêu đề mục, ý giải thích, câu ví dụ tiếng Nhật hoặc bảng. */
export interface ReadingBlock {
  kind: 'heading' | 'point' | 'example' | 'table';
  text: string;
  /** Bảng: dòng đầu là tiêu đề cột */
  rows?: string[][];
}

/** Một phần của bài đọc: tiêu đề, dòng căn phải (người viết, ngày tháng), đoạn văn, dòng giữ nguyên (thư, thông báo), chú thích (注). */
export interface ReadingLine {
  kind: 'title' | 'right' | 'para' | 'line' | 'note';
  text: string;
}

export interface ReadingQuestion {
  /** Nhãn câu hỏi như trong sách: "問1", "問い" */
  label: string;
  /** Đề câu hỏi; trống khi câu hỏi là chỗ trống ［1］ trong bài */
  text: string;
  options: string[];
  /** Chỉ số đáp án đúng trong `options` (JP-T soạn, sách không có đáp án) */
  answer: number;
  /** Giải thích đáp án (JP-T soạn) */
  explain: string;
}

/** Một bài luyện (練習) trong chương đọc hiểu. */
export interface ReadingPractice {
  /** Mã dạng `c1-1` */
  id: string;
  /** Nhãn như trong sách: "練習❶" */
  label: string;
  /** Đề bài */
  instruction: string;
  body: ReadingLine[];
  questions: ReadingQuestion[];
  /** Bài không có câu hỏi trắc nghiệm (luyện dịch, đoán nghĩa...): gợi ý đáp án, bản dịch do JP-T soạn */
  guide: string[];
}

/** Một chương của tài liệu đọc hiểu: lý thuyết kỹ năng rồi các bài luyện. */
export interface ReadingChapter {
  /** "c1" */
  id: string;
  /** "Chuyên đề ❶ · Kỹ năng đọc sâu" */
  title: string;
  /** Nội dung chính của chương, ví dụ "Kiến thức ngữ pháp quan trọng trong đọc hiểu" */
  subtitle: string;
  theory: ReadingBlock[];
  practices: ReadingPractice[];
}

/** Một câu hỏi (hoặc câu nói) của phần hội thoại và các câu trả lời mẫu. */
export interface KaiwaItem {
  /** Câu tiếng Nhật, furigana viết {漢字|かな} */
  jp: string;
  vi: string;
  /** Câu trả lời mẫu; ghi chú của một câu trả lời (chỗ JP-T sửa so với tài liệu...) nằm ở `note` */
  answers: Example[];
  /** Ghi chú cho câu hỏi (tình huống...), hiện trước câu trả lời */
  notes: string[];
}

/** Bài nghe hoặc video của giáo trình, phát trong trang qua trình xem của Google Drive (web không chứa file). */
export interface KaiwaMedia {
  kind: 'audio' | 'video';
  label: string;
  /** Mã file trên Google Drive */
  drive: string;
  /** Tên nhóm nút; bỏ trống là phần của giáo trình chính */
  group?: string;
}

/** Bài luyện nghe do JP-T soạn, trình duyệt đọc bằng giọng tiếng Nhật (không có file âm thanh). */
export interface ListeningLesson {
  /** Số bài Minna no Nihongo mà nội dung bám theo ngữ pháp */
  id: string;
  /** Bài hội thoại chứa phần nghe này; thường trùng `id` */
  page: string;
  words: Example[];
  sentences: Example[];
  dialog: (Example & { speaker: string })[];
  question: Example;
  options: { jp: string; correct: boolean }[];
}

/** Một bài hội thoại (kaiwa) theo giáo trình Minna no Nihongo. */
export interface KaiwaLesson {
  /** Số bài, dùng trong URL: "26", "36.2" */
  id: string;
  title: string;
  /** Các điểm ngữ pháp luyện trong bài: mẫu (có furigana) và nghĩa tiếng Việt */
  grammar: { pattern: string; meaning: string }[];
  /** Ghi chú chung của bài */
  notes: string[];
  items: KaiwaItem[];
  media: KaiwaMedia[];
  /** Phần luyện nghe của JP-T (N4) */
  listening?: ListeningLesson[];
}

export interface GrammarPartInfo {
  id: GrammarPart;
  title: string;
  description: string;
}

/**
 * Một cấp độ (N5, N4...): toàn bộ nội dung học của cấp đó.
 * Phần nào để trống (ví dụ cấp không có bài phân tích) thì mục tương ứng không hiện.
 */
export interface Level {
  /** Dùng trong URL (`?cap=n5`) và làm tiền tố mã tiến độ (`n5:...`) */
  id: string;
  /** Tên ngắn: "N5" */
  label: string;
  /** "Sơ cấp", "Trung cấp"... */
  name: string;
  /** Sách nguồn của nội dung */
  book: string;
  /** Số liệu hiện trên trang chủ; bỏ trống thì đếm từ vựng, chữ Hán, mẫu ngữ pháp, bài phân tích */
  stats?: { value: number; label: string }[];
  vocabSets: VocabSet[];
  words: Word[];
  radicals: Radical[];
  kanji: Kanji[];
  kanjiSets: KanjiSet[];
  grammarParts: GrammarPartInfo[];
  grammarSections: GrammarSection[];
  /** Bảng ôn nhanh ngữ pháp từ nguồn khác sách chính (N3): không tính vào số mẫu của cấp, không vào lộ trình */
  grammarReview?: { title: string; description: string; sections: GrammarSection[] };
  analyses: Analysis[];
  /** Đọc hiểu theo chương (N3, N2); cấp không có thì bỏ trống */
  reading?: ReadingChapter[];
  /** Hội thoại theo bài (N5, N4); cấp không có thì bỏ trống */
  kaiwa?: KaiwaLesson[];
}
