import type { ReactNode } from 'react';
import { defaultTab, findSet, levelTabs } from '../data/level';
import { levels } from '../data/levels';
import type { Level } from '../data/types';
import { hubRoute, tabInfo, tabOf, type HubTab, type LevelRoute, type Route } from '../lib/router';
import { Link } from './Link';

function activeTab(route: LevelRoute, level: Level): HubTab {
  // Câu chào hỏi, chữ cái Latinh là bộ từ nhưng thuộc mục Kiến thức cơ bản.
  if (route.page === 'vocab' && findSet(level, route.slug)?.part === 'co-ban') return 'co-ban';
  return tabOf(route);
}

/** Khung trang. Khi đang ở một cấp độ (`level`), thanh điều hướng là các mục của cấp đó. */
export function Layout({ route, level, children }: { route: Route; level?: Level; children: ReactNode }) {
  const current = level && route.page !== 'home' ? activeTab(route, level) : undefined;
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
          {level ? (
            <nav className="main-nav" aria-label={`Mục học ${level.label}`}>
              {levelTabs(level).map((tab) => (
                <Link
                  key={tab}
                  to={hubRoute(level.id, tab)}
                  className={current === tab ? 'active' : ''}
                  aria-current={current === tab ? 'page' : undefined}
                >
                  {tabInfo[tab].short}
                </Link>
              ))}
            </nav>
          ) : (
            <nav className="main-nav" aria-label="Cấp độ">
              {levels.map((l) => (
                <Link key={l.id} to={hubRoute(l.id, defaultTab(l))}>
                  {l.label}
                </Link>
              ))}
            </nav>
          )}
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
