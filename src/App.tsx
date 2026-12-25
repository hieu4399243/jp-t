import { useEffect } from 'react';
import { Layout } from './components/Layout';
import { plainText } from './components/RichText';
import { defaultTab, findAnalysis, findKaiwa, findKanjiSet, findReading, findSection, findSet, levelTabs } from './data/level';
import { findLevel, roadmap } from './data/levels';
import type { Level } from './data/types';
import { tabInfo, UNKNOWN_SLUG, useRoute, type LevelRoute, type Route } from './lib/router';
import { findDoc } from './data/documents';
import { AnalysisPage } from './pages/AnalysisPage';
import { DocsPage } from './pages/DocsPage';
import { GrammarPage } from './pages/GrammarPage';
import { HomePage } from './pages/HomePage';
import { HubPage } from './pages/HubPage';
import { KaiwaPage } from './pages/KaiwaPage';
import { KanjiSetPage } from './pages/KanjiSetPage';
import { NotebookPage } from './pages/NotebookPage';
import { NotFound } from './pages/NotFound';
import { PlanPage } from './pages/PlanPage';
import { RadicalsPage } from './pages/RadicalsPage';
import { ReadingPage } from './pages/ReadingPage';
import { UnknownWordsPage } from './pages/UnknownWordsPage';
import { SearchPage } from './pages/SearchPage';
import { VocabSetPage } from './pages/VocabSetPage';

const SITE = 'JP-T Góc học tiếng Nhật';

function pageTitle(route: LevelRoute, level: Level): string {
  switch (route.page) {
    case 'hub':
      return levelTabs(level).length > 1 ? `${tabInfo[route.tab].label} ${level.label}` : tabInfo[defaultTab(level)].label;
    case 'vocab':
      if (route.slug === UNKNOWN_SLUG) return 'Từ chưa thuộc';
      return findSet(level, route.slug)?.title ?? 'Không tìm thấy';
    case 'kanji': {
      const set = findKanjiSet(level, route.slug);
      if (!set) return 'Không tìm thấy';
      return route.char ? `${route.char} · ${set.title}` : set.title;
    }
    case 'radicals':
      return 'Bộ thủ';
    case 'grammar': {
      const s = findSection(level, route.id);
      return s ? `Ngữ pháp: ${s.title}` : 'Không tìm thấy';
    }
    case 'analysis': {
      const a = findAnalysis(level, route.id);
      return a ? plainText(a.title) : 'Không tìm thấy';
    }
    case 'reading': {
      const c = findReading(level, route.id);
      return c ? `Đọc hiểu: ${c.subtitle || c.title}` : 'Không tìm thấy';
    }
    case 'kaiwa': {
      const l = findKaiwa(level, route.id);
      return l ? `Hội thoại bài ${l.id}: ${l.title}` : 'Không tìm thấy';
    }
    case 'plan':
      return route.day ? `Ngày ${route.day} · Lộ trình học` : 'Lộ trình học';
  }
}

function titleFor(route: Route, level: Level | undefined): string {
  if (route.page === 'home') return SITE;
  if (route.page === 'notebook') return `Sổ tay từ khó · ${SITE}`;
  if (route.page === 'docs') {
    const doc = route.slug ? findDoc(route.slug) : undefined;
    if (route.slug) return `${doc?.title ?? 'Không tìm thấy'} · Tài liệu · ${SITE}`;
    return `Tài liệu · ${SITE}`;
  }
  if (route.page === 'search') return `${route.query ? `${route.query} · ` : ''}Tra cứu · ${SITE}`;
  if (!level) return `Không tìm thấy · ${SITE}`;
  const title = pageTitle(route, level);
  return route.page === 'hub' ? `${title} · ${SITE}` : `${title} · ${level.label} · ${SITE}`;
}

function LevelPage({ route, level }: { route: LevelRoute; level: Level }) {
  switch (route.page) {
    case 'hub':
      return <HubPage level={level} tab={route.tab} script={route.script} />;
    case 'vocab':
      if (route.slug === UNKNOWN_SLUG) return <UnknownWordsPage key={level.id} level={level} mode={route.mode} />;
      return <VocabSetPage level={level} slug={route.slug} mode={route.mode} />;
    case 'kanji':
      return <KanjiSetPage level={level} slug={route.slug} mode={route.mode} char={route.char} test={route.test} />;
    case 'radicals':
      return <RadicalsPage level={level} filter={route.filter} />;
    case 'grammar':
      return <GrammarPage level={level} id={route.id} />;
    case 'analysis':
      return <AnalysisPage level={level} id={route.id} />;
    case 'reading':
      return <ReadingPage key={route.id} level={level} id={route.id} />;
    case 'kaiwa':
      return <KaiwaPage key={route.id} level={level} id={route.id} mode={route.mode} />;
    case 'plan':
      // key: chuyển giữa bảng các ngày và từng ngày thì làm mới trang (đóng khung đổi số ngày nếu đang mở).
      return <PlanPage key={route.day ?? 0} level={level} day={route.day} part={route.part} mode={route.mode} />;
  }
}

/** Cấp chưa có nội dung (N2...) hoặc mã cấp sai. */
function MissingLevel({ id }: { id: string }) {
  const soon = roadmap.find((s) => s.id === id);
  if (!soon) return <NotFound what="cấp độ" />;
  return (
    <NotFound
      title={`${soon.label} đang được soạn`}
      message={`Nội dung ${soon.label} sẽ được thêm sau. Trong lúc chờ, bạn có thể ôn các cấp đã có.`}
    />
  );
}

export function App() {
  const route = useRoute();
  const level =
    route.page === 'home'
      ? undefined
      : route.page === 'notebook' || route.page === 'docs' || route.page === 'search'
        ? route.level
          ? findLevel(route.level)
          : undefined
        : findLevel(route.level);

  useEffect(() => {
    document.title = titleFor(route, level);
  }, [route, level]);

  return (
    <Layout route={route} level={level}>
      {route.page === 'home' ? (
        <HomePage />
      ) : route.page === 'notebook' ? (
        <NotebookPage level={level} />
      ) : route.page === 'docs' ? (
        <DocsPage level={level} slug={route.slug} />
      ) : route.page === 'search' ? (
        <SearchPage level={level} mode={route.mode} query={route.query ?? ''} />
      ) : level ? (
        <LevelPage route={route} level={level} />
      ) : (
        <MissingLevel id={route.level} />
      )}
    </Layout>
  );
}
