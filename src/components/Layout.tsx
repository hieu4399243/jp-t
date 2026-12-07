import type { ReactNode } from 'react';
import type { HubTab, Route } from '../lib/router';
import { Link } from './Link';

const nav: { tab: HubTab; label: string }[] = [
  { tab: 'tu-vung', label: 'Từ vựng' },
  { tab: 'ngu-phap', label: 'Ngữ pháp' },
  { tab: 'bang-chu-cai', label: 'Bảng chữ cái' },
];

function activeTab(route: Route): HubTab {
  if (route.page === 'hub') return route.tab;
  if (route.page === 'grammar') return 'ngu-phap';
  return 'tu-vung';
}

export function Layout({ route, children }: { route: Route; children: ReactNode }) {
  const current = activeTab(route);
  return (
    <>
      <a className="skip" href="#main">
        Bỏ qua, đến nội dung chính
      </a>
      <header className="site-header">
        <div className="container header-inner">
          <Link to={{ page: 'hub', tab: 'tu-vung', script: 'hiragana' }} className="brand">
            <span className="brand-mark jp" aria-hidden="true">
              日
            </span>
            <span className="brand-text">
              <strong>JP-T</strong>
              <small>Góc học tiếng Nhật</small>
            </span>
          </Link>
          <nav className="main-nav" aria-label="Chính">
            {nav.map((n) => (
              <Link
                key={n.tab}
                to={{ page: 'hub', tab: n.tab, script: 'hiragana' }}
                className={current === n.tab ? 'active' : ''}
                aria-current={current === n.tab ? 'page' : undefined}
              >
                {n.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <main id="main" className="container">
        {children}
      </main>
      <footer className="site-footer">
        <div className="container">
          <p>
            <strong>JP-T</strong> · Học tiếng Nhật miễn phí. Tiến độ được lưu trên trình duyệt của bạn.
          </p>
          <p className="muted small">Phát âm dùng giọng đọc có sẵn của trình duyệt (Web Speech API).</p>
        </div>
      </footer>
    </>
  );
}
