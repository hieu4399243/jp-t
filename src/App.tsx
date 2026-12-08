import { useEffect } from 'react';
import { Layout } from './components/Layout';
import { findAnalysis } from './data/analysis';
import { findSection } from './data/grammar';
import { findKanjiSet } from './data/kanji';
import { findSet } from './data/vocab';
import { useRoute, type Route } from './lib/router';
import { plainText } from './components/RichText';
import { AnalysisPage } from './pages/AnalysisPage';
import { GrammarPage } from './pages/GrammarPage';
import { HubPage, tabInfo } from './pages/HubPage';
import { KanjiSetPage } from './pages/KanjiSetPage';
import { RadicalsPage } from './pages/RadicalsPage';
import { VocabSetPage } from './pages/VocabSetPage';

function titleFor(route: Route): string {
  switch (route.page) {
    case 'hub':
      return tabInfo[route.tab].label;
    case 'vocab':
      return findSet(route.slug)?.title ?? 'Không tìm thấy';
    case 'kanji':
      return findKanjiSet(route.slug)?.title ?? 'Không tìm thấy';
    case 'radicals':
      return 'Bộ thủ';
    case 'grammar': {
      const s = findSection(route.id);
      return s ? `Ngữ pháp: ${s.title}` : 'Không tìm thấy';
    }
    case 'analysis': {
      const a = findAnalysis(route.id);
      return a ? plainText(a.title) : 'Không tìm thấy';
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
      {route.page === 'kanji' && <KanjiSetPage slug={route.slug} mode={route.mode} />}
      {route.page === 'radicals' && <RadicalsPage filter={route.filter} />}
      {route.page === 'grammar' && <GrammarPage id={route.id} />}
      {route.page === 'analysis' && <AnalysisPage id={route.id} />}
    </Layout>
  );
}
