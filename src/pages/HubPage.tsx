import { useMemo, useState } from 'react';
import { Link } from '../components/Link';
import { ProgressBar } from '../components/ProgressBar';
import { VoiceNotice } from '../components/VoiceNotice';
import { WordList } from '../components/WordList';
import { grammarLessons } from '../data/grammar';
import { allKana } from '../data/kana';
import type { VocabSet } from '../data/types';
import { allWords, levelSets, topicSets } from '../data/vocab';
import { normalizeRomaji } from '../lib/answer';
import { countKnown, resetProgress, useProgress, type Progress } from '../lib/progress';
import type { HubTab } from '../lib/router';
import { fold } from '../lib/text';
import type { Script } from '../data/kana';
import { KanaPanel } from './KanaPanel';

const tabs: { tab: HubTab; label: string; jp: string }[] = [
  { tab: 'tu-vung', label: 'Từ vựng', jp: '単語' },
  { tab: 'ngu-phap', label: 'Ngữ pháp', jp: '文法' },
  { tab: 'bang-chu-cai', label: 'Bảng chữ cái', jp: 'かな' },
];

export function HubPage({ tab, script }: { tab: HubTab; script: Script }) {
  return (
    <>
      <section className="hero">
        <span className="badge">Học tiếng Nhật online · Miễn phí</span>
        <h1>Học tiếng Nhật mỗi ngày, từ bảng chữ cái đến N4</h1>
        <p className="lead">
          Từ vựng theo chủ đề và cấp độ JLPT, ngữ pháp có ví dụ, flashcard, trắc nghiệm và phát âm chuẩn. Không cần đăng ký: tiến độ tự lưu
          trên máy bạn.
        </p>
        <ul className="stats">
          <li>
            <strong>{allWords.length}</strong> từ vựng
          </li>
          <li>
            <strong>{grammarLessons.length}</strong> bài ngữ pháp
          </li>
          <li>
            <strong>{allKana('hiragana').length * 2}</strong> chữ kana
          </li>
        </ul>
      </section>

      <nav className="tabs" aria-label="Mục học">
        {tabs.map((t) => (
          <Link
            key={t.tab}
            to={{ page: 'hub', tab: t.tab, script }}
            className={tab === t.tab ? 'tab active' : 'tab'}
            aria-current={tab === t.tab ? 'page' : undefined}
            replace
            keepScroll
          >
            {t.label} <span className="jp tab-jp">{t.jp}</span>
          </Link>
        ))}
      </nav>

      <VoiceNotice />

      {tab === 'tu-vung' && <VocabHub />}
      {tab === 'ngu-phap' && <GrammarHub />}
      {tab === 'bang-chu-cai' && <KanaPanel key={script} script={script} />}
    </>
  );
}

function matches(query: string) {
  const q = fold(query.trim());
  const qRomaji = normalizeRomaji(query);
  return allWords.filter(
    (w) =>
      w.word.includes(query.trim()) ||
      w.kana.includes(query.trim()) ||
      (qRomaji.length > 1 && normalizeRomaji(w.romaji).includes(qRomaji)) ||
      fold(w.meaning).includes(q) ||
      (w.hanviet ? fold(w.hanviet).includes(q) : false),
  );
}

function VocabHub() {
  const progress = useProgress();
  const [query, setQuery] = useState('');
  const results = useMemo(() => (query.trim() ? matches(query) : []), [query]);
  const totalKnown = Object.keys(progress.known).length;
  const setOf = (id: string) => topicSets.find((s) => s.words.some((w) => w.id === id));

  return (
    <section aria-labelledby="vocab-title">
      <div className="section-head">
        <div>
          <h2 id="vocab-title">Từ vựng</h2>
          <p className="muted">Chọn một bộ từ để học bằng danh sách, flashcard hoặc trắc nghiệm.</p>
        </div>
        <div className="overall">
          <span>
            Đã thuộc <strong>{totalKnown}</strong>/{allWords.length} từ
          </span>
          <ProgressBar value={totalKnown} max={allWords.length} label="Tổng số từ đã thuộc" />
          {(totalKnown > 0 || Object.keys(progress.best).length > 0) && (
            <button
              type="button"
              className="link-btn"
              onClick={() => {
                if (window.confirm('Xoá toàn bộ tiến độ học (từ đã thuộc và điểm)?')) resetProgress();
              }}
            >
              Đặt lại tiến độ
            </button>
          )}
        </div>
      </div>

      <div className="search">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Tìm từ: tiếng Việt (có/không dấu), romaji, kana hoặc kanji…"
          aria-label="Tìm từ vựng"
        />
      </div>

      {query.trim() ? (
        <div className="search-results">
          <p className="muted">
            {results.length ? `Tìm thấy ${results.length} từ cho “${query.trim()}”` : `Không tìm thấy từ nào cho “${query.trim()}”.`}
          </p>
          <WordList
            words={results.slice(0, 40)}
            compact
            extra={(w) => {
              const s = setOf(w.id);
              return s ? (
                <Link to={{ page: 'vocab', slug: s.slug, mode: 'danh-sach' }} className="small">
                  {s.icon} {s.title}
                </Link>
              ) : null;
            }}
          />
        </div>
      ) : (
        <>
          <h3 className="group-title">Theo chủ đề</h3>
          <div className="grid">
            {topicSets.map((s) => (
              <SetCard key={s.slug} set={s} progress={progress} />
            ))}
          </div>
          <h3 className="group-title">Theo cấp độ JLPT</h3>
          <div className="grid">
            {levelSets.map((s) => (
              <SetCard key={s.slug} set={s} progress={progress} />
            ))}
          </div>
        </>
      )}
    </section>
  );
}

function SetCard({ set, progress }: { set: VocabSet; progress: Progress }) {
  const known = countKnown(
    progress,
    set.words.map((w) => w.id),
  );
  const best = progress.best[`tv:${set.slug}`];
  return (
    <Link to={{ page: 'vocab', slug: set.slug, mode: 'danh-sach' }} className="card set-card">
      <div className="set-top">
        <span className="set-icon" aria-hidden="true">
          {set.icon}
        </span>
        <span className="set-count">{set.words.length} từ</span>
      </div>
      <h4>{set.title}</h4>
      <div className="jp muted">{set.titleJp}</div>
      <p className="small muted">{set.description}</p>
      <div className="set-foot">
        <ProgressBar value={known} max={set.words.length} label={`Đã thuộc ${known}/${set.words.length}`} />
        <span className="small">
          {known}/{set.words.length}
          {best !== undefined && <span className="tag">Điểm cao nhất {best}%</span>}
        </span>
      </div>
    </Link>
  );
}

function GrammarHub() {
  const progress = useProgress();
  return (
    <section aria-labelledby="grammar-title">
      <div className="section-head">
        <div>
          <h2 id="grammar-title">Ngữ pháp N5</h2>
          <p className="muted">Mỗi bài gồm cấu trúc, giải thích, ví dụ có phát âm và bài luyện tập ngắn.</p>
        </div>
      </div>
      <ol className="lesson-list">
        {grammarLessons.map((l) => {
          const best = progress.best[`np:${l.id}`];
          return (
            <li key={l.id}>
              <Link to={{ page: 'grammar', id: l.id }} className="card lesson-card">
                <span className="lesson-no">Bài {l.id}</span>
                <div className="lesson-info">
                  <div className="jp lesson-pattern">{l.pattern}</div>
                  <div>
                    <strong>{l.title}</strong> <span className="muted">· {l.meaning}</span>
                  </div>
                </div>
                {best !== undefined ? <span className={`tag ${best === 100 ? 'tag-ok' : ''}`}>{best}%</span> : <span className="tag">Chưa làm</span>}
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
