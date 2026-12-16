/**
 * Đăng nhập Google và lưu tiến độ học, sổ tay, lộ trình học vào tài khoản (Firebase Auth + Firestore, tài liệu users/<uid>).
 *
 * - Chưa đăng nhập: mọi thứ vẫn lưu trong localStorage như trước; Firebase chưa được tải.
 * - Phiên đăng nhập lưu trên máy (Firebase giữ trong IndexedDB): mở lại web trên máy đó là vẫn đăng nhập, đến khi bấm Đăng xuất.
 * - Đăng nhập lần đầu trên một máy: tiến độ đang có trên máy được gộp vào tài khoản.
 * - Máy đã liên kết với tài khoản: lấy dữ liệu trong tài khoản làm chuẩn, trừ khi máy còn thay đổi chưa kịp lưu lên (thì gộp).
 * - Đang đăng nhập: thay đổi được gom lại và lưu lên vài giây một lần (và ngay khi đóng tab); thay đổi từ máy khác được tải về ngay.
 * - Đăng xuất: xoá tiến độ trên máy này (đã nằm trong tài khoản), để người dùng sau không thấy.
 */
import { useSyncExternalStore } from 'react';
import type { Auth, User } from 'firebase/auth';
import type { DocumentReference, Firestore, Unsubscribe } from 'firebase/firestore';
import { firebaseConfig } from './firebase-config';
import { getNotes, normalizeNotes, onNotesChange, replaceNotes, type NoteEntry } from './notebook';
import { getPlans, normalizePlans, onPlansChange, replacePlans, type Plans } from './plan';
import { emptyProgress, getProgress, normalizeProgress, onProgressChange, replaceProgress, type Progress } from './progress';
import { mergeNotes, mergePlans, mergeProgress, sameData } from './sync';

export const cloudEnabled = firebaseConfig !== null;

export interface AccountUser {
  name: string;
  email: string;
  photo?: string;
}

export interface Account {
  /** off: chưa cấu hình Firebase · loading: đang khôi phục phiên đăng nhập · guest · syncing: đang tải dữ liệu tài khoản · ready */
  status: 'off' | 'loading' | 'guest' | 'syncing' | 'ready';
  user?: AccountUser;
  /** Còn thay đổi chưa lưu xong lên tài khoản */
  saving: boolean;
  /** Firebase đã tải và khôi phục phiên xong: bấm đăng nhập là cửa sổ Google mở ngay, trình duyệt không chặn. */
  canSignIn?: boolean;
  error?: string;
}

/** uid của tài khoản mà dữ liệu trên máy đang là bản sao. */
const LINK_KEY = 'jpt-cloud-uid';
/**
 * Tên, email, ảnh của tài khoản đang đăng nhập trên máy. Ghi ngay khi đăng nhập (trước khi tải dữ liệu tài khoản):
 * mở lại web là biết máy đang đăng nhập, hiện ảnh đại diện ngay trong lúc Firebase khôi phục phiên.
 */
const USER_KEY = 'jpt-cloud-user';
/** "1" khi máy có thay đổi chưa lưu lên tài khoản. */
const DIRTY_KEY = 'jpt-cloud-dirty';
/** Gom thay đổi: lưu lên tối đa một lần mỗi 4 giây (gói miễn phí của Firestore giới hạn số lần ghi mỗi ngày). */
const SAVE_DELAY = 4000;

function storageGet(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function storageSet(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // Chế độ riêng tư: bỏ qua.
  }
}

// ─── Trạng thái tài khoản cho giao diện ─────────────────────────────────────

let account: Account = { status: 'off', saving: false };
const accountListeners = new Set<() => void>();

function setAccount(patch: Partial<Account>) {
  account = { ...account, ...patch };
  accountListeners.forEach((l) => l());
}

export function useAccount(): Account {
  return useSyncExternalStore(
    (cb) => {
      accountListeners.add(cb);
      return () => {
        accountListeners.delete(cb);
      };
    },
    () => account,
  );
}

// ─── Tải Firebase khi cần ───────────────────────────────────────────────────

interface Fb {
  auth: Auth;
  db: Firestore;
  authMod: typeof import('firebase/auth');
  fsMod: typeof import('firebase/firestore');
}

let fbPromise: Promise<Fb> | null = null;
/** Có ngay khi đã tải xong: nút đăng nhập gọi popup đồng bộ, trình duyệt không chặn. */
let fb: Fb | null = null;

function loadFirebase(): Promise<Fb> {
  fbPromise ??= (async () => {
    const [appMod, authMod, fsMod] = await Promise.all([import('firebase/app'), import('firebase/auth'), import('firebase/firestore')]);
    const app = appMod.initializeApp(firebaseConfig!);
    const auth = authMod.getAuth(app);
    // Ghi chú trống (undefined) trong sổ tay: Firestore bỏ qua thay vì báo lỗi.
    const db = fsMod.initializeFirestore(app, { ignoreUndefinedProperties: true });
    const f: Fb = { auth, db, authMod, fsMod };
    fb = f;
    authMod.onAuthStateChanged(auth, (user) => void onUser(user));
    await auth.authStateReady();
    return f;
  })().catch((err: unknown) => {
    fbPromise = null;
    throw err;
  });
  return fbPromise;
}

/**
 * Tải sẵn khung đăng nhập Google (khung ẩn của Firebase để nhận kết quả từ cửa sổ Google). Firebase chỉ tự tải sẵn trên điện thoại
 * và Safari; ở Chrome máy tính, lúc bấm nút Firebase mới tải khung này rồi mới mở cửa sổ. Trễ quá vài giây sau cú bấm thì trình duyệt
 * coi là cửa sổ tự bật và chặn (auth/popup-blocked). Dùng hàm nội bộ của Firebase: bản sau đổi tên thì bỏ qua (chỉ chậm hơn lúc bấm).
 */
async function warmPopup(auth: Auth) {
  const resolver = (auth as unknown as { _popupRedirectResolver?: { _initialize?: (a: Auth) => Promise<unknown> } })._popupRedirectResolver;
  if (typeof resolver?._initialize !== 'function') return;
  // Tải lỗi (mạng chặn Google) thì vẫn cho bấm, để Firebase tự báo lỗi cụ thể.
  await Promise.race([resolver._initialize(auth).catch(() => undefined), new Promise((r) => setTimeout(r, 8000))]);
}

let preparing: Promise<Fb> | null = null;

/** Tải Firebase và khung đăng nhập Google; xong thì bật nút đăng nhập. Chỉ gọi khi người dùng sắp đăng nhập (người đã đăng nhập không cần khung này). */
function prepareSignIn(): Promise<Fb> {
  preparing ??= loadFirebase()
    .then(async (f) => {
      await warmPopup(f.auth);
      setAccount({ canSignIn: true });
      return f;
    })
    .catch((err: unknown) => {
      preparing = null;
      throw err;
    });
  return preparing;
}

/** Chuẩn bị đăng nhập (khi trỏ vào hoặc mở menu đăng nhập), để lúc bấm nút thì cửa sổ Google mở ngay. */
export function preloadCloud() {
  if (cloudEnabled) prepareSignIn().catch(() => setAccount({ error: messageOf(null) }));
}

// ─── Đồng bộ ────────────────────────────────────────────────────────────────

let session = 0;
let docRef: DocumentReference | null = null;
let stopRemote: Unsubscribe | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;
let inflight = 0;
let applying = false;

function apply(progress: Progress, notes: NoteEntry[], plans: Plans) {
  applying = true;
  try {
    if (!sameData(progress, getProgress())) replaceProgress(progress);
    if (!sameData(notes, getNotes())) replaceNotes(notes);
    if (!sameData(plans, getPlans())) replacePlans(plans);
  } finally {
    applying = false;
  }
}

function localChanged() {
  if (applying) return;
  // Máy đã liên kết với tài khoản (kể cả lúc phiên đăng nhập hết hạn): nhớ là có thay đổi chưa lưu lên.
  if (!account.user && !storageGet(LINK_KEY)) return;
  storageSet(DIRTY_KEY, '1');
  if (!docRef) return;
  timer ??= setTimeout(() => void upload(), SAVE_DELAY);
  setAccount({ saving: true });
}

async function upload() {
  if (timer) clearTimeout(timer);
  timer = null;
  if (!docRef || !fb) return;
  const { setDoc, serverTimestamp } = fb.fsMod;
  inflight++;
  setAccount({ saving: true });
  try {
    await setDoc(docRef, { progress: getProgress(), notebook: getNotes(), plans: getPlans(), updatedAt: serverTimestamp() });
    inflight--;
    if (!timer && inflight === 0) {
      storageSet(DIRTY_KEY, null);
      setAccount({ saving: false, error: undefined });
    }
  } catch (err) {
    inflight--;
    setAccount({ saving: false, error: messageOf(err) });
  }
}

function stopSync() {
  stopRemote?.();
  stopRemote = null;
  docRef = null;
  if (timer) clearTimeout(timer);
  timer = null;
}

function profileOf(user: User): AccountUser {
  return { name: user.displayName || user.email || 'Bạn', email: user.email ?? '', photo: user.photoURL ?? undefined };
}

function savedUser(): AccountUser | null {
  try {
    const u = JSON.parse(storageGet(USER_KEY) ?? 'null') as Partial<AccountUser> | null;
    if (!u || typeof u.name !== 'string' || !u.name) return null;
    return { name: u.name, email: typeof u.email === 'string' ? u.email : '', photo: typeof u.photo === 'string' ? u.photo : undefined };
  } catch {
    return null;
  }
}

const SESSION_LOST = 'Phiên đăng nhập trên máy này đã hết. Bấm "Tiếp tục với Google" để đăng nhập lại, tiến độ học trên máy vẫn còn và sẽ được gộp vào tài khoản.';

async function onUser(user: User | null) {
  const mine = ++session;
  stopSync();
  if (!user || !fb) {
    // Máy nhớ là đang đăng nhập mà Firebase không còn phiên (bị thu hồi, trình duyệt xoá dữ liệu đăng nhập): báo để người dùng biết.
    const lost = savedUser() !== null;
    storageSet(USER_KEY, null);
    setAccount({ status: 'guest', user: undefined, saving: false, ...(lost ? { error: SESSION_LOST } : {}) });
    return;
  }
  const profile = profileOf(user);
  storageSet(USER_KEY, JSON.stringify(profile));
  setAccount({ status: 'syncing', user: profile, error: undefined });
  const { doc, getDoc, onSnapshot } = fb.fsMod;
  const ref = doc(fb.db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (mine !== session) return;
    const remote = snap.exists() ? snap.data() : null;
    const linked = storageGet(LINK_KEY) === user.uid;
    const dirty = storageGet(DIRTY_KEY) === '1';
    const remoteProgress = normalizeProgress(remote?.progress);
    const remoteNotes = normalizeNotes(remote?.notebook);
    const remotePlans = normalizePlans(remote?.plans);
    let progress = remoteProgress;
    let notes = remoteNotes;
    let plans = remotePlans;
    if (!remote) {
      progress = getProgress();
      notes = getNotes();
      plans = getPlans();
    } else if (!linked || dirty) {
      progress = mergeProgress(getProgress(), remoteProgress);
      notes = mergeNotes(getNotes(), remoteNotes);
      plans = mergePlans(getPlans(), remotePlans);
    }
    apply(progress, notes, plans);
    storageSet(LINK_KEY, user.uid);
    docRef = ref;
    if (!remote || !sameData({ progress, notes, plans }, { progress: remoteProgress, notes: remoteNotes, plans: remotePlans })) await upload();
    else storageSet(DIRTY_KEY, null);
    if (mine !== session) return;

    stopRemote = onSnapshot(
      ref,
      (s) => {
        // Bỏ qua bản ghi của chính máy này đang chờ gửi.
        if (s.metadata.hasPendingWrites || !s.exists()) return;
        const data = s.data();
        const p = normalizeProgress(data.progress);
        const n = normalizeNotes(data.notebook);
        const l = normalizePlans(data.plans);
        if (timer || inflight > 0) {
          // Máy này cũng vừa đổi: gộp hai bên rồi lưu lại.
          apply(mergeProgress(getProgress(), p), mergeNotes(getNotes(), n), mergePlans(getPlans(), l));
          if (!timer) timer = setTimeout(() => void upload(), SAVE_DELAY);
        } else apply(p, n, l);
      },
      (err) => setAccount({ error: messageOf(err) }),
    );
    setAccount({ status: 'ready', saving: Boolean(timer) || inflight > 0 });
  } catch (err) {
    if (mine !== session) return;
    // Không tải được (mất mạng, chưa cấp quyền): vẫn học bình thường trên máy.
    setAccount({ status: 'ready', error: messageOf(err) });
  }
}

// ─── Đăng nhập, đăng xuất ──────────────────────────────────────────────────

/** Trình duyệt trong app (Zalo, Facebook, Messenger, Instagram, TikTok…): Google chặn đăng nhập ở đây. */
export function inAppBrowser(): boolean {
  return typeof navigator !== 'undefined' && /FBAN|FBAV|FB_IAB|Instagram|Zalo|Line\/|MicroMessenger|TikTok|musical_ly/i.test(navigator.userAgent);
}

const messages: Record<string, string> = {
  'auth/popup-blocked':
    'Trình duyệt đã chặn cửa sổ đăng nhập Google. Bấm "Tiếp tục với Google" lần nữa. Vẫn bị thì cho phép cửa sổ bật lên (pop-up) với trang này trong cài đặt trình duyệt.',
  'auth/unauthorized-domain': 'Tên miền này chưa được phép đăng nhập. Thêm tên miền vào Firebase → Authentication → Settings → Authorized domains.',
  'auth/network-request-failed': 'Không kết nối được. Kiểm tra mạng rồi thử lại.',
  'auth/configuration-not-found': 'Chưa bật Authentication trong Firebase (Build → Authentication → Get started, rồi bật Google).',
  'auth/operation-not-allowed': 'Chưa bật đăng nhập Google trong Firebase → Authentication → Sign-in method.',
  unavailable: 'Mất kết nối, tiến độ vẫn được lưu trên máy và sẽ lưu lên tài khoản khi có mạng.',
  'permission-denied': 'Không có quyền lưu vào tài khoản. Kiểm tra Firestore rules (file firestore.rules).',
};

function messageOf(err: unknown): string {
  const code = (err as { code?: string } | null)?.code ?? '';
  return messages[code] ?? `Có lỗi khi đăng nhập hoặc đồng bộ${code ? ` (${code})` : ''}. Tiến độ vẫn được lưu trên máy.`;
}

export const IN_APP_MESSAGE =
  'Google không cho đăng nhập trong trình duyệt của Zalo, Facebook, Messenger… Bấm ⋯ ở góc màn hình, chọn "Mở bằng trình duyệt" (Chrome hoặc Safari) rồi đăng nhập.';

async function popup(f: Fb) {
  const { GoogleAuthProvider, signInWithPopup } = f.authMod;
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  await signInWithPopup(f.auth, provider);
}

export async function signIn() {
  if (!cloudEnabled) return;
  if (inAppBrowser()) {
    setAccount({ error: IN_APP_MESSAGE });
    return;
  }
  setAccount({ error: undefined });
  try {
    // Đã sẵn sàng thì mở cửa sổ ngay trong lúc bấm (Safari, điện thoại chặn cửa sổ mở sau khi chờ tải).
    await popup(account.canSignIn && fb ? fb : await prepareSignIn());
  } catch (err) {
    const code = (err as { code?: string }).code;
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request' || code === 'auth/user-cancelled') return;
    setAccount({ error: messageOf(err) });
  }
}

/** Chờ lưu nốt thay đổi, tối đa vài giây (mất mạng thì setDoc chờ mãi). */
async function flush() {
  if (!timer && inflight === 0) return;
  await Promise.race([upload(), new Promise((r) => setTimeout(r, 4000))]);
}

export async function signOut() {
  if (!fb) return;
  await flush();
  if (
    storageGet(DIRTY_KEY) === '1' &&
    !window.confirm('Một số thay đổi chưa kịp lưu lên tài khoản (có thể do mất mạng). Đăng xuất bây giờ sẽ mất các thay đổi đó. Vẫn đăng xuất?')
  )
    return;
  session++;
  stopSync();
  // Xoá trước khi gọi Firebase: lúc Firebase báo "đã đăng xuất" thì không nhầm là phiên bị mất.
  storageSet(USER_KEY, null);
  await fb.authMod.signOut(fb.auth);
  storageSet(LINK_KEY, null);
  storageSet(DIRTY_KEY, null);
  // Xoá tiến độ, sổ tay, lộ trình trên máy: đã nằm trong tài khoản, người dùng sau trên máy này không thấy.
  apply(emptyProgress(), [], {});
  setAccount({ status: 'guest', user: undefined, saving: false, error: undefined });
}

/** Gọi một lần khi mở web. */
export function initCloud() {
  if (!cloudEnabled || typeof window === 'undefined') return;
  onProgressChange(localChanged);
  onNotesChange(localChanged);
  onPlansChange(localChanged);
  // Lưu nốt khi đóng tab hoặc chuyển sang app khác.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && timer) void upload();
  });
  const user = savedUser();
  if (user || storageGet(LINK_KEY)) {
    // Máy đã đăng nhập trước đó: khôi phục phiên (Firebase lưu phiên trên máy), hiện sẵn ảnh đại diện trong lúc chờ.
    setAccount({ status: 'loading', user: user ?? undefined });
    loadFirebase().catch((err: unknown) => setAccount({ status: 'guest', user: undefined, error: messageOf(err) }));
  } else setAccount({ status: 'guest' });
}
