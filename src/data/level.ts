/** Tra cứu trong dữ liệu của một cấp độ. Mọi trang đều nhận cấp độ đang học và tra qua các hàm này. */
import type { HubTab } from '../lib/router';
import type { Analysis, GrammarPart, GrammarSection, KaiwaLesson, Kanji, KanjiSet, Level, ReadingChapter, VocabPart, VocabSet } from './types';

export function setsOf(level: Level, part: VocabPart): VocabSet[] {
  return level.vocabSets.filter((s) => s.part === part);
}

export function findSet(level: Level, slug: string): VocabSet | undefined {
  return level.vocabSets.find((s) => s.slug === slug);
}

/**
 * Các bộ gốc của cấp, mỗi từ nằm đúng một bộ (bỏ các bộ gom lại theo loại từ, chủ đề).
 * Bộ từ trọng tâm chỉ giữ những từ không có ở bộ nào khác.
 */
export function ownSets(level: Level): VocabSet[] {
  return level.vocabSets.flatMap((s) => (!s.grouped ? [s] : s.extra?.length ? [{ ...s, words: s.extra }] : []));
}

/** Bộ gốc chứa từ (bộ theo bài ở N4, không phải bộ gom lại). */
export function setOfWord(level: Level, id: string): VocabSet | undefined {
  return ownSets(level).find((s) => s.words.some((w) => w.id === id));
}

export function findKanjiSet(level: Level, slug: string): KanjiSet | undefined {
  const set = level.kanjiSets.find((s) => s.slug === slug);
  if (set) return set;
  // Đường dẫn cũ của bộ chia theo số thứ tự (N5 trước đây 20 chữ một bộ, "001-020"): mở bộ chứa chữ đầu tiên.
  const from = slug.match(/^(\d{3})-\d{3}$/)?.[1];
  return from ? level.kanjiSets.find((s) => s.kanji.some((k) => k.no === Number(from))) : undefined;
}

/** Bộ chứa một chữ Hán (để mở trang chi tiết chữ từ lộ trình, kết quả tìm kiếm). */
export function kanjiSetOf(level: Level, id: string): KanjiSet | undefined {
  return level.kanjiSets.find((s) => s.kanji.some((k) => k.id === id));
}

export function findSection(level: Level, id: string): GrammarSection | undefined {
  return [...level.grammarSections, ...(level.grammarReview?.sections ?? [])].find((s) => s.id === id);
}

export function sectionsOf(level: Level, part: GrammarPart): GrammarSection[] {
  return level.grammarSections.filter((s) => s.part === part);
}

export function findAnalysis(level: Level, id: string): Analysis | undefined {
  return level.analyses.find((a) => a.id === id);
}

export function findReading(level: Level, id: string): ReadingChapter | undefined {
  return level.reading?.find((c) => c.id === id);
}

export function findKaiwa(level: Level, id: string): KaiwaLesson | undefined {
  return level.kaiwa?.find((l) => l.id === id);
}

export function patternCount(level: Level): number {
  return level.grammarSections.reduce((n, s) => n + s.patterns.length, 0);
}

/** Các mục có nội dung của một cấp, theo thứ tự trong sách. */
export function levelTabs(level: Level): HubTab[] {
  const has: Record<HubTab, boolean> = {
    'co-ban': setsOf(level, 'co-ban').length > 0,
    'chu-han': level.kanji.length > 0 || level.radicals.length > 0,
    'tu-vung': level.vocabSets.some((s) => s.part !== 'co-ban'),
    'ngu-phap': level.grammarSections.length > 0,
    'doc-hieu': (level.reading?.length ?? 0) > 0,
    'hoi-thoai': (level.kaiwa?.length ?? 0) > 0,
    'phan-tich': level.analyses.length > 0,
  };
  return (Object.keys(has) as HubTab[]).filter((t) => has[t]);
}

/** Mục mở ra khi vào một cấp: Từ vựng nếu có, không thì mục đầu tiên. */
export function defaultTab(level: Level): HubTab {
  const tabs = levelTabs(level);
  return tabs.includes('tu-vung') ? 'tu-vung' : (tabs[0] ?? 'tu-vung');
}

function pad(n: number) {
  return String(n).padStart(3, '0');
}

/** Chia chữ Hán thành các nhóm học theo số thứ tự trong sách (001–010, 011–020, ...). */
export function makeKanjiSets(list: Kanji[], size = 10): KanjiSet[] {
  if (list.length === 0) return [];
  const last = Math.max(...list.map((k) => k.no));
  const sets: KanjiSet[] = [];
  for (let from = 1; from <= last; from += size) {
    // Bộ cuối gom luôn phần lẻ để không có bộ quá ít chữ.
    const to = last - from < size * 1.5 ? last : from + size - 1;
    sets.push({
      slug: `${pad(from)}-${pad(to)}`,
      title: `Chữ Hán ${pad(from)}–${pad(to)}`,
      kanji: list.filter((k) => k.no >= from && k.no <= to),
    });
    if (to === last) break;
  }
  return sets;
}
