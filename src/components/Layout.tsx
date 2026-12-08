import type { ReactNode } from 'react';
import { findSet } from '../data/vocab';
import { hubRoute, tabOf, type HubTab, type Route } from '../lib/router';
import { Link } from './Link';

const nav: { tab: HubTab; label: string }[] = [
  { tab: 'co-ban', label: 'Cơ bản' },
  { tab: 'chu-han', label: 'Chữ Hán' },
  { tab: 'tu-vung', label: 'Từ vựng' },
  { tab: 'ngu-phap', label: 'Ngữ pháp' },
  { tab: 'phan-tich', label: 'Phân tích' },
];

function activeTab(route: Route): HubTab {
  // Câu chào hỏi, chữ cái Latinh là bộ từ nhưng thuộc mục Kiến thức cơ bản.
  if (route.page === 'vocab' && findSet(route.slug)?.part === 'co-ban') return 'co-ban';
  return tabOf(route);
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
          <Link to={hubRoute('tu-vung')} className="brand">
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
                to={hubRoute(n.tab)}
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
            <strong>JP-T</strong> · Ôn tập tiếng Nhật N5. Nội dung theo sách “Tổng ôn sơ cấp N5”. Tiến độ được lưu trên trình duyệt của bạn.
          </p>
          <p className="muted small">Phát âm dùng giọng đọc có sẵn của trình duyệt (Web Speech API).</p>
        </div>
      </footer>
    </>
  );
}
