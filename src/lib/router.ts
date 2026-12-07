import { useMemo, useSyncExternalStore } from 'react';
import type { Script } from '../data/kana';

/**
 * Định tuyến bằng tham số query giống trang "góc học tập" tham khảo:
 *   ?muc=tu-vung | ngu-phap | bang-chu-cai (&bang=hiragana|katakana)
 *   ?tv=<bộ từ vựng>(&che-do=danh-sach|flashcard|trac-nghiem)
 *   ?np=<số bài ngữ pháp>
 * Chỉ dùng query nên chạy được trên mọi static hosting mà không cần cấu hình rewrite.
 */

export type HubTab = 'tu-vung' | 'ngu-phap' | 'bang-chu-cai';
export type VocabMode = 'danh-sach' | 'flashcard' | 'trac-nghiem';

export type Route =
  | { page: 'hub'; tab: HubTab; script: Script }
  | { page: 'vocab'; slug: string; mode: VocabMode }
  | { page: 'grammar'; id: number };

const hubTabs: HubTab[] = ['tu-vung', 'ngu-phap', 'bang-chu-cai'];
const vocabModes: VocabMode[] = ['danh-sach', 'flashcard', 'trac-nghiem'];

export function parseRoute(search: string): Route {
  const q = new URLSearchParams(search);
  const tv = q.get('tv');
  if (tv) {
    const mode = q.get('che-do') as VocabMode | null;
    return { page: 'vocab', slug: tv, mode: mode && vocabModes.includes(mode) ? mode : 'danh-sach' };
  }
  const np = q.get('np');
  if (np && /^\d+$/.test(np)) return { page: 'grammar', id: Number(np) };
  const muc = q.get('muc') as HubTab | null;
  const tab = muc && hubTabs.includes(muc) ? muc : 'tu-vung';
  return { page: 'hub', tab, script: q.get('bang') === 'katakana' ? 'katakana' : 'hiragana' };
}

export function routeToSearch(route: Route): string {
  const q = new URLSearchParams();
  switch (route.page) {
    case 'hub':
      q.set('muc', route.tab);
      if (route.tab === 'bang-chu-cai' && route.script === 'katakana') q.set('bang', 'katakana');
      break;
    case 'vocab':
      q.set('tv', route.slug);
      if (route.mode !== 'danh-sach') q.set('che-do', route.mode);
      break;
    case 'grammar':
      q.set('np', String(route.id));
      break;
  }
  return `?${q.toString()}`;
}

export function href(route: Route): string {
  return routeToSearch(route);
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
