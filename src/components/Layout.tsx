import type { ReactNode } from 'react';
import { defaultTab } from '../data/level';
import type { Level } from '../data/types';
import { useNotebook } from '../lib/notebook';
import { hubRoute, type Route } from '../lib/router';
import { AccountMenu } from './AccountMenu';
import { Link } from './Link';

/** Khung trang: logo (về trang chủ), nhãn cấp độ đang học, nút tra cứu, nút tài liệu, nút sổ tay, nút tài khoản. */
export function Layout({ route, level, children }: { route: Route; level?: Level; children: ReactNode }) {
  const notes = useNotebook().length;
  return (
    <>
      <a className="skip" href="#main">
        Bỏ qua, đến nội dung chính
      </a>
      <header className="site-header">
        <div className="container header-inner">
          <div className="header-brand">
            <Link to={{ page: 'home' }} className="brand">
              <span className="brand-mark jp" aria-hidden="true">
                日
              </span>
              <span className="brand-text">
                <strong>JP-T</strong>
                <small>Góc học tiếng Nhật</small>
              </span>
            </Link>
            {level && (
              <Link to={hubRoute(level.id, defaultTab(level))} className="level-pill" aria-label={`Trang ${level.label}: ${level.book}`}>
                {level.label}
              </Link>
            )}
          </div>
          <div className="header-actions">
            <Link
              to={{ page: 'search', level: level?.id, mode: 'tu' }}
              className={`notebook-link ${route.page === 'search' ? 'active' : ''}`}
              aria-label="Tra cứu từ và dịch câu"
              aria-current={route.page === 'search' ? 'page' : undefined}
            >
              <span aria-hidden="true">🔍</span> <span className="notebook-label search-label">Tra cứu</span>
            </Link>
            <Link
              to={{ page: 'docs', level: level?.id }}
              className={`notebook-link ${route.page === 'docs' ? 'active' : ''}`}
              aria-label="Tài liệu PDF"
              aria-current={route.page === 'docs' && !route.slug ? 'page' : undefined}
            >
              <span aria-hidden="true">📚</span> <span className="notebook-label docs-label">Tài liệu</span>
            </Link>
            <Link
              to={{ page: 'notebook', level: level?.id }}
              className={`notebook-link ${route.page === 'notebook' ? 'active' : ''}`}
              aria-label={`Sổ tay từ khó (${notes} từ)`}
              aria-current={route.page === 'notebook' ? 'page' : undefined}
            >
              <span aria-hidden="true">📒</span> <span className="notebook-label">Sổ tay</span>
              {notes > 0 && (
                <span key={notes} className="notebook-count">
                  {notes}
                </span>
              )}
            </Link>
            <AccountMenu />
          </div>
        </div>
      </header>
      <main id="main" className="container">
        {children}
      </main>
    </>
  );
}
