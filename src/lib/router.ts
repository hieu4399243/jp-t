import { useMemo, useSyncExternalStore } from 'react';
import type { Script } from '../data/kana';
import { BASIC_LEVEL, movedSets } from './migrate';

/**
 * Định tuyến bằng tham số query giống trang "góc học tập" tham khảo:
 *   (không có tham số)                    trang chủ: bản đồ lộ trình Cơ bản → N5 → N1
 *   ?cap=co-ban&muc=co-ban                chặng Cơ bản: bảng chữ cái, chào hỏi, chữ cái Latinh
 *   ?so-tay&cap=n5                        sổ tay từ khó (chung mọi cấp); cap là cấp đang học lúc mở, để quay về đúng chỗ
 *   ?tai-lieu&cap=n5                      tài liệu PDF (chung mọi cấp, cap như sổ tay)
 *   ?tai-lieu=<tài liệu>                  xem thử một tài liệu trước khi tải
 *   ?tra-cuu=<từ hoặc câu>&che-do=cau&cap=n5   tra từ mọi cấp (mặc định), hoặc dịch và phân tích cả câu
 *   ?cap=n5&muc=co-ban | chu-han | tu-vung | ngu-phap | doc-hieu | hoi-thoai | phan-tich   (&bang=katakana ở mục cơ bản)
 *   ?cap=n5&tv=<bộ từ vựng>&che-do=danh-sach|flashcard|trac-nghiem
 *   ?cap=n5&tv=chua-thuoc&che-do=...     các từ chưa thuộc của cả cấp, gom từ mọi bộ
 *   ?cap=n5&kj=<bộ chữ Hán>&che-do=danh-sach|go-de-nho|flashcard|trac-nghiem
 *   ?cap=n5&kj=<bộ chữ Hán>&chu=<chữ>    trang chi tiết một chữ (nét viết, thành phần, luyện viết)
 *   ?cap=n5&kj=<bộ chữ Hán>&che-do=trac-nghiem&bai=tong-hop|ghep   mở thẳng một bài kiểm tra
 *   ?cap=n5&bt=tat-ca|thuong-gap          bảng bộ thủ
 *   ?cap=n5&np=<phần ngữ pháp>            ví dụ ?cap=n5&np=the-te
 *   ?cap=n5&pt=<bài phân tích>            ví dụ ?cap=n5&pt=phan-biet-wa-ga
 *   ?cap=n3&dh=<chương đọc hiểu>          ví dụ ?cap=n3&dh=c1
 *   ?cap=n4&ht=<bài hội thoại>&che-do=danh-sach|tu-tra-loi|flashcard   ví dụ ?cap=n4&ht=26
 *   ?cap=n5&lo-trinh                      lộ trình học (chưa lập thì là trang tư vấn chọn số ngày)
 *   ?cap=n5&lo-trinh=5&phan=chu-han&che-do=flashcard   ngày 5 của lộ trình
 * Đường dẫn cũ (trước khi chia cấp độ) không có `cap` thì hiểu là N5.
 * Chỉ dùng query nên chạy được trên mọi static hosting mà không cần cấu hình rewrite.
 */

export type HubTab = 'co-ban' | 'chu-han' | 'tu-vung' | 'ngu-phap' | 'doc-hieu' | 'hoi-thoai' | 'phan-tich';
export type VocabMode = 'danh-sach' | 'flashcard' | 'trac-nghiem';
/** Bộ chữ Hán có thêm chế độ "Gõ để nhớ" (tự điền Hán Việt, On, Kun) */
export type KanjiMode = VocabMode | 'go-de-nho';
/** Bài kiểm tra mở thẳng từ thẻ nhóm: tổng hợp 20 câu, hoặc ghép thành phần */
export type KanjiTest = 'tong-hop' | 'ghep';
export type RadicalFilter = 'tat-ca' | 'thuong-gap';
/** Bài hội thoại: xem cả bài, tự gõ câu trả lời rồi so với câu mẫu, hoặc flashcard */
export type KaiwaMode = 'danh-sach' | 'tu-tra-loi' | 'flashcard';
/** Phần học trong một ngày của lộ trình */
export type PlanPart = 'tu-vung' | 'chu-han' | 'ngu-phap';

/** Trang Tra cứu: tìm từ, hoặc dịch và phân tích cả câu */
export type SearchMode = 'tu' | 'cau';

export type LevelRoute =
  | { page: 'hub'; level: string; tab: HubTab; script: Script }
  | { page: 'vocab'; level: string; slug: string; mode: VocabMode }
  | { page: 'kanji'; level: string; slug: string; mode: KanjiMode; char?: string; test?: KanjiTest }
  | { page: 'radicals'; level: string; filter: RadicalFilter }
  | { page: 'grammar'; level: string; id: string }
  | { page: 'analysis'; level: string; id: string }
  | { page: 'reading'; level: string; id: string }
  | { page: 'kaiwa'; level: string; id: string; mode: KaiwaMode }
  | { page: 'plan'; level: string; day?: number; part?: PlanPart; mode?: VocabMode };

/** Sổ tay, tài liệu, tra cứu chung cho mọi cấp; `level` là cấp đang học lúc mở (để header và đường dẫn quay về đúng cấp). */
export type Route =
  | { page: 'home' }
  | { page: 'notebook'; level?: string }
  | { page: 'docs'; level?: string; slug?: string }
  | { page: 'search'; level?: string; mode: SearchMode; query?: string }
  | LevelRoute;

export const hubTabs: HubTab[] = ['co-ban', 'chu-han', 'tu-vung', 'ngu-phap', 'doc-hieu', 'hoi-thoai', 'phan-tich'];

export const tabInfo: Record<HubTab, { label: string; short: string; jp: string }> = {
  'co-ban': { label: 'Kiến thức cơ bản', short: 'Cơ bản', jp: '基本' },
  'chu-han': { label: 'Chữ Hán', short: 'Chữ Hán', jp: '漢字' },
  'tu-vung': { label: 'Từ vựng', short: 'Từ vựng', jp: '単語' },
  'ngu-phap': { label: 'Ngữ pháp', short: 'Ngữ pháp', jp: '文法' },
  'doc-hieu': { label: 'Đọc hiểu', short: 'Đọc hiểu', jp: '読解' },
  'hoi-thoai': { label: 'Hội thoại', short: 'Hội thoại', jp: '会話' },
  'phan-tich': { label: 'Phân tích chuyên sâu', short: 'Phân tích', jp: '比較' },
};

/** Slug dành riêng cho trang "Từ chưa thuộc"; không bộ từ nào được dùng slug này. */
export const UNKNOWN_SLUG = 'chua-thuoc';

const vocabModes: VocabMode[] = ['danh-sach', 'flashcard', 'trac-nghiem'];
const kanjiTests: KanjiTest[] = ['tong-hop', 'ghep'];
const kaiwaModes: KaiwaMode[] = ['danh-sach', 'tu-tra-loi', 'flashcard'];

/** Cấp độ cho đường dẫn cũ, khi trang chỉ có N5. */
const LEGACY_LEVEL = 'n5';
const levelParams = ['muc', 'tv', 'kj', 'bt', 'np', 'pt', 'dh', 'ht', 'lo-trinh'];
const planParts: PlanPart[] = ['tu-vung', 'chu-han', 'ngu-phap'];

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
  if (q.has('tai-lieu')) {
    const route: Route = { page: 'docs' };
    const slug = q.get('tai-lieu')?.trim();
    if (slug) route.slug = slug;
    if (cap) route.level = cap;
    return route;
  }
  if (q.has('tra-cuu')) {
    const route: Route = { page: 'search', mode: q.get('che-do') === 'cau' ? 'cau' : 'tu' };
    const query = q.get('tra-cuu')?.trim();
    if (query) route.query = query;
    if (cap) route.level = cap;
    return route;
  }
  if (!cap && !levelParams.some((p) => q.has(p))) return { page: 'home' };
  const level = cap || LEGACY_LEVEL;

  const tv = q.get('tv');
  // Bộ chào hỏi, chữ cái Latinh nay thuộc chặng Cơ bản: đường dẫn cũ vẫn mở đúng chỗ.
  if (tv) return { page: 'vocab', level: movedSets.includes(tv) ? BASIC_LEVEL : level, slug: tv, mode: modeOf(q) };
  const kj = q.get('kj');
  if (kj) {
    const route: LevelRoute = { page: 'kanji', level, slug: kj, mode: q.get('che-do') === 'go-de-nho' ? 'go-de-nho' : modeOf(q) };
    const chu = q.get('chu')?.trim();
    const bai = q.get('bai') as KanjiTest | null;
    if (chu) route.char = [...chu][0];
    else if (route.mode === 'trac-nghiem' && bai && kanjiTests.includes(bai)) route.test = bai;
    return route;
  }
  const bt = q.get('bt');
  if (bt !== null) return { page: 'radicals', level, filter: bt === 'thuong-gap' ? 'thuong-gap' : 'tat-ca' };
  const np = q.get('np');
  if (np) return { page: 'grammar', level, id: np };
  const pt = q.get('pt');
  if (pt) return { page: 'analysis', level, id: pt };
  const dh = q.get('dh');
  if (dh) return { page: 'reading', level, id: dh };
  const ht = q.get('ht');
  if (ht) {
    const mode = q.get('che-do') as KaiwaMode | null;
    return { page: 'kaiwa', level, id: ht, mode: mode && kaiwaModes.includes(mode) ? mode : 'danh-sach' };
  }
  if (q.has('lo-trinh')) {
    const day = Number(q.get('lo-trinh'));
    const phan = q.get('phan') as PlanPart | null;
    if (!Number.isInteger(day) || day < 1) return { page: 'plan', level };
    const route: LevelRoute = { page: 'plan', level, day };
    if (phan && planParts.includes(phan)) route.part = phan;
    if (q.has('che-do')) route.mode = modeOf(q);
    return route;
  }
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
  if (route.page === 'docs') {
    q.set('tai-lieu', route.slug ?? '');
    if (route.level) q.set('cap', route.level);
    return `?${q.toString().replace(/=(?=&|$)/g, '')}`;
  }
  if (route.page === 'search') {
    q.set('tra-cuu', route.query ?? '');
    if (route.mode === 'cau') q.set('che-do', 'cau');
    if (route.level) q.set('cap', route.level);
    return `?${q.toString().replace(/=(?=&|$)/g, '')}`;
  }
  q.set('cap', route.level);
  switch (route.page) {
    case 'hub':
      q.set('muc', route.tab);
      if (route.tab === 'co-ban' && route.script === 'katakana') q.set('bang', 'katakana');
      break;
    case 'vocab':
      q.set('tv', route.slug);
      if (route.mode !== 'danh-sach') q.set('che-do', route.mode);
      break;
    case 'kanji':
      q.set('kj', route.slug);
      if (route.char) q.set('chu', route.char);
      else {
        if (route.mode !== 'danh-sach') q.set('che-do', route.mode);
        if (route.mode === 'trac-nghiem' && route.test) q.set('bai', route.test);
      }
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
    case 'reading':
      q.set('dh', route.id);
      break;
    case 'kaiwa':
      q.set('ht', route.id);
      if (route.mode !== 'danh-sach') q.set('che-do', route.mode);
      break;
    case 'plan':
      q.set('lo-trinh', route.day ? String(route.day) : '');
      if (route.day && route.part) q.set('phan', route.part);
      if (route.day && route.mode && route.mode !== 'danh-sach') q.set('che-do', route.mode);
      break;
  }
  // "lo-trinh=" không cần dấu bằng.
  return `?${q.toString().replace(/=(?=&|$)/g, '')}`;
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
    case 'reading':
      return 'doc-hieu';
    case 'kaiwa':
      return 'hoi-thoai';
    case 'vocab':
    case 'plan':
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
