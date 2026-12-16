import { useEffect, useRef, useState } from 'react';
import { inAppBrowser, preloadCloud, signIn, signOut, useAccount, type AccountUser } from '../lib/cloud';

function GoogleIcon() {
  return (
    <svg className="google-icon" viewBox="0 0 48 48" width="18" height="18" aria-hidden="true">
      <path
        fill="#FFC107"
        d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.7-.4-3.9z"
      />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.7-.4-3.9z" />
    </svg>
  );
}

function Avatar({ user }: { user: AccountUser }) {
  const [broken, setBroken] = useState(false);
  if (user.photo && !broken) return <img className="avatar" src={user.photo} alt="" referrerPolicy="no-referrer" onError={() => setBroken(true)} />;
  return (
    <span className="avatar avatar-letter" aria-hidden="true">
      {user.name.trim().charAt(0).toUpperCase()}
    </span>
  );
}

/** Link mở trang hiện tại bằng Chrome trên Android (thoát khỏi trình duyệt trong app); không có Chrome thì mở lại trang. */
function chromeIntent(url: string): string {
  const u = new URL(url);
  return `intent://${u.host}${u.pathname}${u.search}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(url)};end`;
}

/** Trong Zalo, Messenger…: Google chặn đăng nhập, nên hướng dẫn mở trang bằng trình duyệt thật. */
function InAppHelp() {
  const [copied, setCopied] = useState<'ok' | 'fail' | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const url = window.location.href;
  const android = /Android/i.test(navigator.userAgent);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied('ok');
    } catch {
      // Một số app chặn clipboard: bôi đen link để người dùng tự giữ và chép.
      input.current?.select();
      setCopied('fail');
    }
  }

  return (
    <>
      <strong>Mở bằng trình duyệt để đăng nhập</strong>
      <p className="small muted">
        Bạn đang xem trang trong app (Zalo, Messenger, Facebook…). Google không cho đăng nhập ở đây. Bạn vẫn học bình thường được, tiến độ lưu trên
        máy này.
      </p>
      {android && (
        <a className="btn btn-primary account-google" href={chromeIntent(url)}>
          Mở bằng Chrome
        </a>
      )}
      <div className="copy-link">
        <input ref={input} readOnly value={url} onFocus={(e) => e.currentTarget.select()} aria-label="Link của trang" />
        <button type="button" className="btn btn-sm" onClick={() => void copy()}>
          Sao chép link
        </button>
      </div>
      {copied === 'ok' && (
        <p className="small account-ok">✓ Đã chép. Mở {android ? 'Chrome' : 'Safari hoặc Chrome'}, dán vào thanh địa chỉ rồi đăng nhập.</p>
      )}
      {copied === 'fail' && <p className="small muted">Không chép tự động được: giữ ngón tay lên link ở trên rồi chọn Sao chép.</p>}
      <p className="small muted">
        Hoặc bấm nút <strong>⋯</strong> ở góc màn hình, chọn <strong>Mở bằng trình duyệt</strong> (hoặc &quot;Mở trong {android ? 'Chrome' : 'Safari'}
        &quot;).
      </p>
    </>
  );
}

/** Nút tài khoản trên thanh trên cùng: đăng nhập Google để lưu tiến độ theo tài khoản. Ẩn khi chưa cấu hình Firebase. */
export function AccountMenu() {
  const account = useAccount();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const { user } = account;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  // Có lỗi thì mở bảng để người dùng thấy.
  useEffect(() => {
    if (account.error) setOpen(true);
  }, [account.error]);

  if (account.status === 'off') return null;

  const status =
    account.status === 'loading'
      ? 'Đang khôi phục phiên đăng nhập…'
      : account.status === 'syncing'
        ? 'Đang tải dữ liệu từ tài khoản…'
        : account.saving
          ? 'Đang lưu lên tài khoản…'
          : 'Tiến độ và sổ tay được lưu vào tài khoản này.';
  const busy = account.saving || account.status === 'syncing' || account.status === 'loading';

  return (
    <div className="account" ref={box}>
      <button
        type="button"
        className={`account-btn ${user ? 'signed-in' : ''}`}
        aria-expanded={open}
        aria-label={user ? `Tài khoản: ${user.name}` : 'Đăng nhập để lưu tiến độ'}
        onClick={() => {
          setOpen((o) => !o);
          if (!user) preloadCloud();
        }}
        onPointerEnter={user ? undefined : preloadCloud}
      >
        {user ? (
          <>
            <Avatar user={user} />
            {busy && <span className="account-dot" aria-hidden="true" />}
          </>
        ) : account.status === 'loading' ? (
          <span className="account-label">…</span>
        ) : (
          <>
            <GoogleIcon />
            <span className="account-label">Đăng nhập</span>
          </>
        )}
      </button>

      {open && (
        <div className="account-panel" role="dialog" aria-label="Tài khoản">
          {user ? (
            <>
              <div className="account-who">
                <Avatar user={user} />
                <div>
                  <strong>{user.name}</strong>
                  {user.email && <div className="small muted">{user.email}</div>}
                </div>
              </div>
              <p className={`small ${busy ? 'muted' : 'account-ok'}`}>
                {busy ? '⏳' : '✓'} {status}
              </p>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => void signOut().then(() => setOpen(false))}
                disabled={account.status === 'loading'}
              >
                Đăng xuất
              </button>
            </>
          ) : inAppBrowser() ? (
            <InAppHelp />
          ) : (
            <>
              <strong>Lưu tiến độ theo tài khoản Google</strong>
              <p className="small muted">
                Từ đã thuộc, chưa thuộc, điểm trắc nghiệm và sổ tay được lưu vào tài khoản, mở máy khác vẫn học tiếp được. Tiến độ đang có trên máy
                này sẽ được gộp vào.
              </p>
              {/* Chỉ cho bấm khi Firebase đã sẵn sàng, để cửa sổ Google mở ngay theo cú bấm và không bị trình duyệt chặn.
                  Tải lỗi thì vẫn cho bấm để thử lại. */}
              <button
                type="button"
                className="btn account-google"
                onClick={() => void signIn()}
                disabled={account.status === 'loading' || (!account.canSignIn && !account.error)}
              >
                <GoogleIcon /> {account.canSignIn || account.error ? 'Tiếp tục với Google' : 'Đang chuẩn bị đăng nhập…'}
              </button>
            </>
          )}
          {account.error && (
            <p className="account-error small" role="alert">
              {account.error}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
