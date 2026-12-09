import { useMemo, useSyncExternalStore } from 'react';
import type { Script } from '../data/kana';
import { BASIC_LEVEL, movedSets } from './migrate';

/**
 * Định tuyến bằng tham số query giống trang "góc học tập" tham khảo:
 *   (không có tham số)                    trang chủ: bản đồ lộ trình Cơ bản → N5 → N1
 *   ?cap=co-ban&muc=co-ban                chặng Cơ bản: bảng chữ cái, chào hỏi, chữ cái Latinh
 *   ?so-tay&cap=n5                        sổ tay từ khó (chung mọi cấp); cap là cấp đang học lúc mở, để quay về đúng chỗ
 *   ?cap=n5&muc=co-ban | chu-han | tu-vung | ngu-phap | phan-tich   (&bang=katakana ở mục cơ bản)
 *   ?cap=n5&tv=<bộ từ vựng>&che-do=danh-sach|flashcard|trac-nghiem
 *   ?cap=n5&tv=chua-thuoc&che-do=...     các từ chưa thuộc của cả cấp, gom từ mọi bộ
 *   ?cap=n5&kj=<bộ chữ Hán>&che-do=...
 *   ?cap=n5&bt=tat-ca|thuong-gap          bảng bộ thủ
 *   ?cap=n5&np=<phần ngữ pháp>            ví dụ ?cap=n5&np=the-te
 *   ?cap=n5&pt=<bài phân tích>            ví dụ ?cap=n5&pt=phan-biet-wa-ga
 * Đường dẫn cũ (trước khi chia cấp độ) không có `cap` thì hiểu là N5.
 * Chỉ dùng query nên chạy được trên mọi static hosting mà không cần cấu hình rewrite.
 */

export type HubTab = 'co-ban' | 'chu-han' | 'tu-vung' | 'ngu-phap' | 'phan-tich';
export type VocabMode = 'danh-sach' | 'flashcard' | 'trac-nghiem';
export type RadicalFilter = 'tat-ca' | 'thuong-gap';

export type LevelRoute =
  | { page: 'hub'; level: string; tab: HubTab; script: Script }
  | { page: 'vocab'; level: string; slug: string; mode: VocabMode }
  | { page: 'kanji'; level: string; slug: string; mode: VocabMode }
  | { page: 'radicals'; level: string; filter: RadicalFilter }
  | { page: 'grammar'; level: string; id: string }
  | { page: 'analysis'; level: string; id: string };

/** Sổ tay chung cho mọi cấp; `level` là cấp đang học lúc mở sổ tay (để header và đường dẫn quay về đúng cấp). */
export type Route = { page: 'home' } | { page: 'notebook'; level?: string } | LevelRoute;

export const hubTabs: HubTab[] = ['co-ban', 'chu-han', 'tu-vung', 'ngu-phap', 'phan-tich'];

export const tabInfo: Record<HubTab, { label: string; short: string; jp: string }> = {
  'co-ban': { label: 'Kiến thức cơ bản', short: 'Cơ bản', jp: '基本' },
  'chu-han': { label: 'Chữ Hán', short: 'Chữ Hán', jp: '漢字' },
  'tu-vung': { label: 'Từ vựng', short: 'Từ vựng', jp: '単語' },
  'ngu-phap': { label: 'Ngữ pháp', short: 'Ngữ pháp', jp: '文法' },
  'phan-tich': { label: 'Phân tích chuyên sâu', short: 'Phân tích', jp: '比較' },
};

/** Slug dành riêng cho trang "Từ chưa thuộc"; không bộ từ nào được dùng slug này. */
export const UNKNOWN_SLUG = 'chua-thuoc';

const vocabModes: VocabMode[] = ['danh-sach', 'flashcard', 'trac-nghiem'];

/** Cấp độ cho đường dẫn cũ, khi trang chỉ có N5. */
const LEGACY_LEVEL = 'n5';
const levelParams = ['muc', 'tv', 'kj', 'bt', 'np', 'pt'];

/** Đường dẫn cũ vẫn mở được. */
const legacyTabs: Record<string, HubTab> = { 'bang-chu-cai': 'co-ban' };

function modeOf(q: URLSearchParams): VocabMode {
  const mode = q.get('che-do') as VocabMode | null;
  return mode && vocabModes.includes(mode) ? mode : 'danh-sach';
}

export function parseRoute(search: string): Route {
  const q = new URLSearchParams(search);
  const cap = q.get('cap')?.trim().toLowerCase();
  if (q.has('so-tay')) return cap ? { page: 'notebook', level: cap } : { page: 'notebook' };
  if (!cap && !levelParams.some((p) => q.has(p))) return { page: 'home' };
  const level = cap || LEGACY_LEVEL;

  const tv = q.get('tv');
  // Bộ chào hỏi, chữ cái Latinh nay thuộc chặng Cơ bản: đường dẫn cũ vẫn mở đúng chỗ.
  if (tv) return { page: 'vocab', level: movedSets.includes(tv) ? BASIC_LEVEL : level, slug: tv, mode: modeOf(q) };
  const kj = q.get('kj');
  if (kj) return { page: 'kanji', level, slug: kj, mode: modeOf(q) };
  const bt = q.get('bt');
  if (bt !== null) return { page: 'radicals', level, filter: bt === 'thuong-gap' ? 'thuong-gap' : 'tat-ca' };
  const np = q.get('np');
  if (np) return { page: 'grammar', level, id: np };
  const pt = q.get('pt');
  if (pt) return { page: 'analysis', level, id: pt };
  const muc = q.get('muc') ?? '';
  const tab = hubTabs.includes(muc as HubTab) ? (muc as HubTab) : (legacyTabs[muc] ?? 'tu-vung');
  // Mục Kiến thức cơ bản chỉ có ở chặng Cơ bản.
  return { page: 'hub', level: tab === 'co-ban' ? BASIC_LEVEL : level, tab, script: q.get('bang') === 'katakana' ? 'katakana' : 'hiragana' };
}

/** Phần query của đường dẫn; trang chủ là chuỗi rỗng. */
export function routeToSearch(route: Route): string {
  if (route.page === 'home') return '';
  if (route.page === 'notebook') return route.level ? `?so-tay&cap=${encodeURIComponent(route.level)}` : '?so-tay';
  const q = new URLSearchParams();
  q.set('cap', route.level);
  switch (route.page) {
    case 'hub':
      q.set('muc', route.tab);
      if (route.tab === 'co-ban' && route.script === 'katakana') q.set('bang', 'katakana');
      break;
    case 'vocab':
    case 'kanji':
      q.set(route.page === 'vocab' ? 'tv' : 'kj', route.slug);
      if (route.mode !== 'danh-sach') q.set('che-do', route.mode);
      break;
    case 'radicals':
      q.set('bt', route.filter);
      break;
    case 'grammar':
      q.set('np', route.id);
      break;
    case 'analysis':
      q.set('pt', route.id);
      break;
  }
  return `?${q.toString()}`;
}

/** Giá trị href của liên kết. Trang chủ trỏ về đường dẫn hiện tại, bỏ phần query. */
export function href(route: Route): string {
  return routeToSearch(route) || (typeof window === 'undefined' ? './' : window.location.pathname);
}

/** Mục trên thanh điều hướng ứng với một trang. */
export function tabOf(route: LevelRoute): HubTab {
  switch (route.page) {
    case 'hub':
      return route.tab;
    case 'kanji':
    case 'radicals':
      return 'chu-han';
    case 'grammar':
      return 'ngu-phap';
    case 'analysis':
      return 'phan-tich';
    case 'vocab':
      return 'tu-vung';
  }
}

export function hubRoute(level: string, tab: HubTab): LevelRoute {
  return { page: 'hub', level, tab, script: 'hiragana' };
}

const listeners = new Set<() => void>();

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener('popstate', cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener('popstate', cb);
  };
}

export function navigate(route: Route, opts: { replace?: boolean; keepScroll?: boolean } = {}) {
  if (routeToSearch(route) === window.location.search) return;
  const url = href(route);
  if (opts.replace) window.history.replaceState(null, '', url);
  else window.history.pushState(null, '', url);
  if (!opts.keepScroll) window.scrollTo({ top: 0 });
  listeners.forEach((l) => l());
}

export function useRoute(): Route {
  const search = useSyncExternalStore(subscribe, () => window.location.search);
  return useMemo(() => parseRoute(search), [search]);
}
