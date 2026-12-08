import { useMemo, useSyncExternalStore } from 'react';
import type { Script } from '../data/kana';

/**
 * Định tuyến bằng tham số query giống trang "góc học tập" tham khảo:
 *   ?muc=co-ban | chu-han | tu-vung | ngu-phap | phan-tich   (&bang=katakana ở mục cơ bản)
 *   ?tv=<bộ từ vựng>&che-do=danh-sach|flashcard|trac-nghiem
 *   ?kj=<bộ chữ Hán>&che-do=...
 *   ?bt=tat-ca|thuong-gap          bảng bộ thủ
 *   ?np=<phần ngữ pháp>            ví dụ ?np=the-te
 *   ?pt=<bài phân tích>            ví dụ ?pt=phan-biet-wa-ga
 * Chỉ dùng query nên chạy được trên mọi static hosting mà không cần cấu hình rewrite.
 */

export type HubTab = 'co-ban' | 'chu-han' | 'tu-vung' | 'ngu-phap' | 'phan-tich';
export type VocabMode = 'danh-sach' | 'flashcard' | 'trac-nghiem';
export type RadicalFilter = 'tat-ca' | 'thuong-gap';

export type Route =
  | { page: 'hub'; tab: HubTab; script: Script }
  | { page: 'vocab'; slug: string; mode: VocabMode }
  | { page: 'kanji'; slug: string; mode: VocabMode }
  | { page: 'radicals'; filter: RadicalFilter }
  | { page: 'grammar'; id: string }
  | { page: 'analysis'; id: string };

export const hubTabs: HubTab[] = ['co-ban', 'chu-han', 'tu-vung', 'ngu-phap', 'phan-tich'];
const vocabModes: VocabMode[] = ['danh-sach', 'flashcard', 'trac-nghiem'];

/** Đường dẫn cũ vẫn mở được. */
const legacyTabs: Record<string, HubTab> = { 'bang-chu-cai': 'co-ban' };

function modeOf(q: URLSearchParams): VocabMode {
  const mode = q.get('che-do') as VocabMode | null;
  return mode && vocabModes.includes(mode) ? mode : 'danh-sach';
}

export function parseRoute(search: string): Route {
  const q = new URLSearchParams(search);
  const tv = q.get('tv');
  if (tv) return { page: 'vocab', slug: tv, mode: modeOf(q) };
  const kj = q.get('kj');
  if (kj) return { page: 'kanji', slug: kj, mode: modeOf(q) };
  const bt = q.get('bt');
  if (bt !== null) return { page: 'radicals', filter: bt === 'thuong-gap' ? 'thuong-gap' : 'tat-ca' };
  const np = q.get('np');
  if (np) return { page: 'grammar', id: np };
  const pt = q.get('pt');
  if (pt) return { page: 'analysis', id: pt };
  const muc = q.get('muc') ?? '';
  const tab = hubTabs.includes(muc as HubTab) ? (muc as HubTab) : (legacyTabs[muc] ?? 'tu-vung');
  return { page: 'hub', tab, script: q.get('bang') === 'katakana' ? 'katakana' : 'hiragana' };
}

export function routeToSearch(route: Route): string {
  const q = new URLSearchParams();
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

export function href(route: Route): string {
  return routeToSearch(route);
}

/** Mục trên thanh điều hướng ứng với một trang. */
export function tabOf(route: Route): HubTab {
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

export function hubRoute(tab: HubTab): Route {
  return { page: 'hub', tab, script: 'hiragana' };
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
  const url = routeToSearch(route);
  if (url === window.location.search) return;
  if (opts.replace) window.history.replaceState(null, '', url);
  else window.history.pushState(null, '', url);
  if (!opts.keepScroll) window.scrollTo({ top: 0 });
  listeners.forEach((l) => l());
}

export function useRoute(): Route {
  const search = useSyncExternalStore(subscribe, () => window.location.search);
  return useMemo(() => parseRoute(search), [search]);
}
