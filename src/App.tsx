import { useEffect } from 'react';
import { Layout } from './components/Layout';
import { findLesson } from './data/grammar';
import { findSet } from './data/vocab';
import { useRoute, type Route } from './lib/router';
import { GrammarPage } from './pages/GrammarPage';
import { HubPage } from './pages/HubPage';
import { VocabSetPage } from './pages/VocabSetPage';

const tabTitles = { 'tu-vung': 'Từ vựng', 'ngu-phap': 'Ngữ pháp', 'bang-chu-cai': 'Bảng chữ cái' } as const;

function titleFor(route: Route): string {
  switch (route.page) {
    case 'hub':
      return tabTitles[route.tab];
    case 'vocab':
      return findSet(route.slug)?.title ?? 'Không tìm thấy';
    case 'grammar': {
      const l = findLesson(route.id);
      return l ? `Ngữ pháp bài ${l.id}: ${l.title}` : 'Không tìm thấy';
    }
  }
}

export function App() {
  const route = useRoute();

  useEffect(() => {
    document.title = `${titleFor(route)} · JP-T Góc học tiếng Nhật`;
  }, [route]);

  return (
    <Layout route={route}>
      {route.page === 'hub' && <HubPage tab={route.tab} script={route.script} />}
      {route.page === 'vocab' && <VocabSetPage slug={route.slug} mode={route.mode} />}
      {route.page === 'grammar' && <GrammarPage id={route.id} />}
    </Layout>
  );
}
