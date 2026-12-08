import { useMemo, useState } from 'react';
import { Link } from '../components/Link';
import { ProgressBar } from '../components/ProgressBar';
import { RichText } from '../components/RichText';
import { VoiceNotice } from '../components/VoiceNotice';
import { WordList } from '../components/WordList';
import { analyses } from '../data/analysis';
import { grammarParts, grammarSections, sectionsOf } from '../data/grammar';
import type { Script } from '../data/kana';
import { kanjiList, kanjiSets, radicals } from '../data/kanji';
import type { KanjiSet, VocabSet } from '../data/types';
import { allWords, setOfWord, setsOf } from '../data/vocab';
import { normalizeRomaji } from '../lib/answer';
import { countKnown, resetProgress, useProgress, type Progress } from '../lib/progress';
import type { HubTab } from '../lib/router';
import { fold } from '../lib/text';
import { KanaPanel } from './KanaPanel';
import { KanjiList } from './KanjiSetPage';

export const tabInfo: Record<HubTab, { label: string; jp: string }> = {
  'co-ban': { label: 'Kiến thức cơ bản', jp: '基本' },
  'chu-han': { label: 'Chữ Hán', jp: '漢字' },
  'tu-vung': { label: 'Từ vựng', jp: '単語' },
  'ngu-phap': { label: 'Ngữ pháp', jp: '文法' },
  'phan-tich': { label: 'Phân tích chuyên sâu', jp: '比較' },
};

const tabs = Object.keys(tabInfo) as HubTab[];
const patternCount = grammarSections.reduce((n, s) => n + s.patterns.length, 0);

export function HubPage({ tab, script }: { tab: HubTab; script: Script }) {
  return (
    <>
      <section className="hero">
        <span className="badge">Tổng ôn sơ cấp N5 · Miễn phí</span>
        <h1>Ôn trọn kiến thức N5: chữ Hán, từ vựng, ngữ pháp</h1>
        <p className="lead">
          Nội dung xếp theo sách “Tổng ôn sơ cấp N5”: kiến thức cơ bản, chữ Hán, từ vựng, ngữ pháp và phân tích các mẫu dễ nhầm. Có flashcard,
          trắc nghiệm và phát âm. Tiến độ tự lưu trên máy bạn.
        </p>
        <ul className="stats">
          <li>
            <strong>{allWords.length}</strong> từ vựng
          </li>
          <li>
            <strong>{kanjiList.length}</strong> chữ Hán
          </li>
          <li>
            <strong>{patternCount}</strong> mẫu ngữ pháp
          </li>
          <li>
            <strong>{analyses.length}</strong> bài phân tích
          </li>
        </ul>
      </section>

      <nav className="tabs hub-tabs" aria-label="Mục học">
        {tabs.map((t) => (
          <Link
            key={t}
            to={{ page: 'hub', tab: t, script }}
            className={tab === t ? 'tab active' : 'tab'}
            aria-current={tab === t ? 'page' : undefined}
            replace
            keepScroll
          >
            {tabInfo[t].label} <span className="jp tab-jp">{tabInfo[t].jp}</span>
          </Link>
        ))}
      </nav>

      <VoiceNotice />

      {tab === 'co-ban' && <BasicHub script={script} />}
      {tab === 'chu-han' && <KanjiHub />}
      {tab === 'tu-vung' && <VocabHub />}
      {tab === 'ngu-phap' && <GrammarHub />}
      {tab === 'phan-tich' && <AnalysisHub />}
    </>
  );
}

// ─── Kiến thức cơ bản ───────────────────────────────────────────────────────

function BasicHub({ script }: { script: Script }) {
  const progress = useProgress();
  return (
    <>
      <section aria-labelledby="basic-title" className="basic-sets">
        <div className="section-head">
          <div>
            <h2 id="basic-title">Kiến thức cơ bản</h2>
            <p className="muted">Câu chào hỏi hằng ngày, cách đọc chữ cái Latinh và bảng chữ cái kana.</p>
          </div>
        </div>
        <div className="grid">
          {setsOf('co-ban').map((s) => (
            <SetCard key={s.slug} set={s} progress={progress} />
          ))}
        </div>
      </section>
      <KanaPanel key={script} script={script} />
    </>
  );
}

// ─── Chữ Hán ────────────────────────────────────────────────────────────────

function kanjiMatches(query: string) {
  const raw = query.trim();
  const q = fold(raw);
  return kanjiList.filter(
    (k) =>
      k.char === raw ||
      fold(k.hanviet) === q ||
      (q.length > 1 && fold(k.hanviet).startsWith(q)) ||
      [...k.on, ...k.kun].some((r) => r.replace('・', '') === raw) ||
      k.words.some((w) => w.word.includes(raw) || w.kana.includes(raw)),
  );
}

function KanjiHub() {
  const progress = useProgress();
  const [query, setQuery] = useState('');
  const results = useMemo(() => (query.trim() ? kanjiMatches(query) : []), [query]);
  const known = countKnown(
    progress,
    kanjiList.map((k) => k.id),
  );

  return (
    <section aria-labelledby="kanji-title">
      <div className="section-head">
        <div>
          <h2 id="kanji-title">Chữ Hán</h2>
          <p className="muted">Bắt đầu với bộ thủ, rồi học {kanjiList.length} chữ Hán N5 theo thứ tự trong sách.</p>
        </div>
        <div className="overall">
          <span>
            Đã nhớ <strong>{known}</strong>/{kanjiList.length} chữ
          </span>
          <ProgressBar value={known} max={kanjiList.length} label="Tổng số chữ Hán đã nhớ" />
        </div>
      </div>

      <div className="search">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Tìm chữ Hán: chữ, âm Hán Việt (có/không dấu), âm On/Kun hoặc từ ví dụ…"
          aria-label="Tìm chữ Hán"
        />
      </div>

      {query.trim() ? (
        <div className="search-results">
          <p className="muted">{results.length ? `Tìm thấy ${results.length} chữ cho “${query.trim()}”` : `Không tìm thấy chữ nào cho “${query.trim()}”.`}</p>
          <KanjiList kanji={results.slice(0, 30)} />
        </div>
      ) : (
        <>
          <h3 className="group-title">Bộ thủ</h3>
          <div className="grid">
            <Link to={{ page: 'radicals', filter: 'tat-ca' }} className="card set-card">
              <div className="set-top">
                <span className="set-icon jp" aria-hidden="true">
                  部
                </span>
                <span className="set-count">{radicals.length} bộ</span>
              </div>
              <h4>Bảng bộ thủ</h4>
              <p className="small muted">Âm Hán Việt, tên gọi tiếng Nhật và ý nghĩa của từng bộ. Có trắc nghiệm.</p>
            </Link>
            <Link to={{ page: 'radicals', filter: 'thuong-gap' }} className="card set-card">
              <div className="set-top">
                <span className="set-icon" aria-hidden="true">
                  ★
                </span>
                <span className="set-count">{radicals.filter((r) => r.common).length} bộ</span>
              </div>
              <h4>Bộ thủ thường gặp</h4>
              <p className="small muted">Các bộ được đánh dấu ★ trong sách: nên học trước.</p>
            </Link>
          </div>

          <h3 className="group-title">{kanjiList.length} chữ Hán N5</h3>
          <div className="grid">
            {kanjiSets.map((s) => (
              <KanjiSetCard key={s.slug} set={s} progress={progress} />
            ))}
          </div>
        </>
      )}
    </section>
  );
}

function KanjiSetCard({ set, progress }: { set: KanjiSet; progress: Progress }) {
  const known = countKnown(
    progress,
    set.kanji.map((k) => k.id),
  );
  const best = progress.best[`kj:${set.slug}`];
  return (
    <Link to={{ page: 'kanji', slug: set.slug, mode: 'danh-sach' }} className="card set-card">
      <div className="set-top">
        <span className="jp kanji-preview" aria-hidden="true">
          {set.kanji
            .slice(0, 6)
            .map((k) => k.char)
            .join('')}
        </span>
        <span className="set-count">{set.kanji.length} chữ</span>
      </div>
      <h4>{set.title}</h4>
      <p className="small muted">
        {set.kanji
          .map((k) => k.hanviet)
          .filter(Boolean)
          .slice(0, 6)
          .join(' · ')}
        …
      </p>
      <div className="set-foot">
        <ProgressBar value={known} max={set.kanji.length} label={`Đã nhớ ${known}/${set.kanji.length}`} />
        <span className="small">
          {known}/{set.kanji.length}
          {best !== undefined && <span className="tag">Điểm cao nhất {best}%</span>}
        </span>
      </div>
    </Link>
  );
}

// ─── Từ vựng ────────────────────────────────────────────────────────────────

function matches(query: string) {
  const raw = query.trim();
  const q = fold(raw);
  const qRomaji = normalizeRomaji(query);
  return allWords.filter(
    (w) =>
      w.word.includes(raw) ||
      w.kana.includes(raw) ||
      (qRomaji.length > 1 && normalizeRomaji(w.romaji).includes(qRomaji)) ||
      fold(w.meaning).includes(q) ||
      (w.hanviet ? fold(w.hanviet).includes(q) : false),
  );
}

function VocabHub() {
  const progress = useProgress();
  const [query, setQuery] = useState('');
  const results = useMemo(() => (query.trim() ? matches(query) : []), [query]);
  const totalKnown = countKnown(
    progress,
    allWords.map((w) => w.id),
  );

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
          {(Object.keys(progress.known).length > 0 || Object.keys(progress.best).length > 0) && (
            <button
              type="button"
              className="link-btn"
              onClick={() => {
                if (window.confirm('Xoá toàn bộ tiến độ học (từ, chữ Hán đã nhớ và điểm trắc nghiệm)?')) resetProgress();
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
              const s = setOfWord(w.id);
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
          <h3 className="group-title">Phần 1: Từ vựng theo chủ đề</h3>
          <div className="grid">
            <TableGroupCard
              title="Số đếm và lượng từ"
              icon="🔢"
              desc="Số đếm và cách đếm đồ vật, con vật, người… (個・つ・枚・台・本・歳・匹・頭・杯・人)."
              sets={setsOf('so-dem')}
              progress={progress}
            />
            <TableGroupCard
              title="Thứ, ngày, tháng, giờ, phút"
              icon="📅"
              desc="Cách đọc thứ trong tuần, ngày, tháng, giờ và phút."
              sets={setsOf('thoi-gian')}
              progress={progress}
            />
            {setsOf('chu-de').map((s) => (
              <SetCard key={s.slug} set={s} progress={progress} />
            ))}
          </div>
          <h3 className="group-title">Phần 2: Từ vựng theo từ loại</h3>
          <div className="grid">
            {setsOf('tu-loai').map((s) => (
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
      {set.description && <p className="small muted">{set.description}</p>}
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

/** Thẻ gom nhiều bảng nhỏ (số đếm, thời gian): mỗi bảng là một liên kết. */
function TableGroupCard(props: { title: string; icon: string; desc: string; sets: VocabSet[]; progress: Progress }) {
  const { title, icon, desc, sets, progress } = props;
  const ids = sets.flatMap((s) => s.words.map((w) => w.id));
  const known = countKnown(progress, ids);
  return (
    <div className="card set-card group-card">
      <div className="set-top">
        <span className="set-icon" aria-hidden="true">
          {icon}
        </span>
        <span className="set-count">{sets.length} bảng</span>
      </div>
      <h4>{title}</h4>
      <p className="small muted">{desc}</p>
      <div className="chips">
        {sets.map((s) => (
          <Link key={s.slug} to={{ page: 'vocab', slug: s.slug, mode: 'danh-sach' }} className="chip">
            {s.title.replace(/^Đếm /, '')}
          </Link>
        ))}
      </div>
      <div className="set-foot">
        <ProgressBar value={known} max={ids.length} label={`Đã thuộc ${known}/${ids.length}`} />
        <span className="small">
          {known}/{ids.length}
        </span>
      </div>
    </div>
  );
}

// ─── Ngữ pháp ───────────────────────────────────────────────────────────────

function GrammarHub() {
  const progress = useProgress();
  return (
    <section aria-labelledby="grammar-title">
      <div className="section-head">
        <div>
          <h2 id="grammar-title">Ngữ pháp N5</h2>
          <p className="muted">Mỗi bài gồm bảng chia, các mẫu câu kèm ví dụ có phát âm và bài luyện tập.</p>
        </div>
      </div>
      {grammarParts.map((part) => (
        <div key={part.id} className="grammar-part">
          <h3 className="group-title">{part.title}</h3>
          <p className="muted small">{part.description}</p>
          <ol className="lesson-list">
            {sectionsOf(part.id).map((s) => {
              const best = progress.best[`np:${s.id}`];
              return (
                <li key={s.id}>
                  <Link to={{ page: 'grammar', id: s.id }} className="card lesson-card">
                    <span className="lesson-no jp">{s.tag}</span>
                    <div className="lesson-info">
                      <strong>{s.title}</strong>
                      <div className="muted small">
                        {s.patterns.length > 0 ? `${s.patterns.length} mẫu` : 'Lý thuyết'}
                        {s.tables.length > 0 && ` · ${s.tables.length} bảng chia`}
                      </div>
                    </div>
                    {best !== undefined ? (
                      <span className={`tag ${best === 100 ? 'tag-ok' : ''}`}>{best}%</span>
                    ) : (
                      s.patterns.length > 0 && <span className="tag">Chưa làm</span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ol>
        </div>
      ))}
    </section>
  );
}

// ─── Phân tích chuyên sâu ───────────────────────────────────────────────────

function AnalysisHub() {
  return (
    <section aria-labelledby="analysis-title">
      <div className="section-head">
        <div>
          <h2 id="analysis-title">Phân tích chuyên sâu</h2>
          <p className="muted">Hiểu sâu nhờ phân tích các biểu hiện ngữ pháp dễ nhầm lẫn, đặt cạnh nhau để so sánh.</p>
        </div>
      </div>
      <ol className="lesson-list">
        {analyses.map((a) => (
          <li key={a.id}>
            <Link to={{ page: 'analysis', id: a.id }} className="card lesson-card">
              <span className="lesson-no">{a.no}</span>
              <div className="lesson-info">
                <strong className="jp-mixed">
                  <RichText text={a.title} />
                </strong>
                <div className="jp muted small">
                  {a.columns[0].title} ⇄ {a.columns[1].title}
                </div>
              </div>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
