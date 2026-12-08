import type { ReactNode } from 'react';
import { levelTabs } from '../data/level';
import type { Level } from '../data/types';
import { hubRoute, tabInfo, type HubTab } from '../lib/router';
import { Link } from './Link';

/** Trang chủ › N5 › Mục › Trang hiện tại */
export function Breadcrumb({ level, tab, children }: { level: Level; tab: HubTab; children: ReactNode }) {
  return (
    <nav className="breadcrumb" aria-label="Vị trí">
      <Link to={{ page: 'home' }}>Trang chủ</Link>
      <span aria-hidden="true">›</span>
      <Link to={hubRoute(level.id, tab)}>{levelTabs(level).length > 1 ? `${level.label} · ${tabInfo[tab].label}` : tabInfo[tab].label}</Link>
      <span aria-hidden="true">›</span>
      <span aria-current="page">{children}</span>
    </nav>
  );
}
