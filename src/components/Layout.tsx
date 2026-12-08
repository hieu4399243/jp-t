import type { ReactNode } from 'react';
import { defaultTab } from '../data/level';
import type { Level } from '../data/types';
import { useNotebook } from '../lib/notebook';
import { hubRoute, type Route } from '../lib/router';
import { Link } from './Link';

/** Khung trang: logo (về trang chủ), nhãn cấp độ đang học, nút sổ tay. */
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
          <Link
            to={{ page: 'notebook' }}
            className={`notebook-link ${route.page === 'notebook' ? 'active' : ''}`}
            aria-label={`Sổ tay từ khó (${notes} từ)`}
            aria-current={route.page === 'notebook' ? 'page' : undefined}
          >
            <span aria-hidden="true">📒</span> Sổ tay
            {notes > 0 && (
              <span key={notes} className="notebook-count">
                {notes}
              </span>
            )}
          </Link>
        </div>
      </header>
      <main id="main" className="container">
        {children}
      </main>
      <footer className="site-footer">
        <div className="container">
          <p>
            <strong>JP-T</strong> · Góc học tiếng Nhật cho người Việt.{' '}
            {level && (
              <>
                Nội dung {level.label} theo sách “{level.book}”.{' '}
              </>
            )}
            Tiến độ được lưu trên trình duyệt của bạn.
          </p>
          <p className="muted small">Phát âm dùng giọng đọc có sẵn của trình duyệt (Web Speech API).</p>
        </div>
      </footer>
    </>
  );
}
