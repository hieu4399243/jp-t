import { useMemo, useState } from 'react';
import { Link } from '../components/Link';
import { PlanCallout } from '../components/PlanCallout';
import { ProgressBar } from '../components/ProgressBar';
import { RichText } from '../components/RichText';
import { TabBar } from '../components/TabBar';
import { VoiceNotice } from '../components/VoiceNotice';
import { WordList } from '../components/WordList';
import type { Script } from '../data/kana';
import { titleHanviet } from '../data/kanji-info';
import { defaultTab, levelTabs, patternCount, sectionsOf, setOfWord, setsOf } from '../data/level';
import type { GrammarSection, KanjiSet, Level, VocabPart, VocabSet } from '../data/types';
import { normalizeRomaji } from '../lib/answer';
import { kaiwaId } from '../lib/kaiwa';
import { planAvailable } from '../lib/plan';
import { countKnown, countUnknown, hasLevelProgress, resetLevelProgress, scoreKey, useProgress, type Progress } from '../lib/progress';
import { tabInfo, UNKNOWN_SLUG, type HubTab } from '../lib/router';
import { fold } from '../lib/text';
import { KanaPanel } from './KanaPanel';
import { KanjiList } from './KanjiSetPage';

/** Số liệu của một cấp, bỏ mục trống. */
export function levelStats(level: Level): { value: number; label: string }[] {
  if (level.stats) return level.stats;
  return [
    { value: level.words.length, label: 'từ vựng' },
    { value: level.kanji.length, label: 'chữ Hán' },
    { value: patternCount(level), label: 'mẫu ngữ pháp' },
    { value: level.analyses.length, label: 'bài phân tích' },
  ].filter((s) => s.value > 0);
}

/** Trang riêng của một cấp độ: các mục học của cấp đó. */
export function HubPage({ level, tab: requested, script }: { level: Level; tab: HubTab; script: Script }) {
  const tabs = levelTabs(level);
  const tab = tabs.includes(requested) ? requested : defaultTab(level);
  return (
    <>
      <nav className="breadcrumb" aria-label="Vị trí">
        <Link to={{ page: 'home' }}>Trang chủ</Link>
        <span aria-hidden="true">›</span>
        <span aria-current="page">{level.label}</span>
      </nav>

      <h1 className="sr-only">
        {level.label} · {level.book}
      </h1>

      {tabs.length > 1 && (
        <TabBar active={tab} label="Mục học" className="hub-tabs">
          {tabs.map((t) => (
            <Link
              key={t}
              to={{ page: 'hub', level: level.id, tab: t, script }}
              className={tab === t ? 'tab active' : 'tab'}
              aria-current={tab === t ? 'page' : undefined}
              replace
              keepScroll
            >
              {tabInfo[t].label} <span className="jp tab-jp">{tabInfo[t].jp}</span>
            </Link>
          ))}
        </TabBar>
      )}

      {planAvailable(level) && <PlanCallout level={level} />}

      <VoiceNotice />

      {tab === 'co-ban' && <BasicHub level={level} script={script} />}
      {tab === 'chu-han' && <KanjiHub level={level} />}
      {tab === 'tu-vung' && <VocabHub level={level} />}
      {tab === 'ngu-phap' && <GrammarHub level={level} />}
      {tab === 'doc-hieu' && <ReadingHub level={level} />}
      {tab === 'hoi-thoai' && <KaiwaHub level={level} />}
      {tab === 'phan-tich' && <AnalysisHub level={level} />}
    </>
  );
}

// ─── Kiến thức cơ bản ───────────────────────────────────────────────────────

function BasicHub({ level, script }: { level: Level; script: Script }) {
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
          {setsOf(level, 'co-ban').map((s) => (
            <SetCard key={s.slug} level={level} set={s} progress={progress} />
          ))}
        </div>
      </section>
      <KanaPanel key={script} level={level.id} script={script} />
    </>
  );
}

// ─── Chữ Hán ────────────────────────────────────────────────────────────────

function kanjiMatches(level: Level, query: string) {
  const raw = query.trim();
  const q = fold(raw);
  return level.kanji.filter(
    (k) =>
      k.char === raw ||
      fold(k.hanviet) === q ||
      (q.length > 1 && fold(k.hanviet).startsWith(q)) ||
      [...k.on, ...k.kun].some((r) => r.replace('・', '') === raw) ||
      k.words.some((w) => w.word.includes(raw) || w.kana.includes(raw)),
  );
}

function KanjiHub({ level }: { level: Level }) {
  const progress = useProgress();
  const [query, setQuery] = useState('');
  const results = useMemo(() => (query.trim() ? kanjiMatches(level, query) : []), [level, query]);
  const { kanji, kanjiSets, radicals } = level;
  const known = countKnown(
    progress,
    kanji.map((k) => k.id),
  );

  return (
    <section aria-labelledby="kanji-title">
      <div className="section-head">
        <div>
          <h2 id="kanji-title">Chữ Hán</h2>
          <p className="muted">
            {radicals.length > 0 ? 'Bắt đầu với bộ thủ, rồi học' : 'Học'} {kanji.length} chữ Hán {level.label} theo thứ tự trong sách.
          </p>
        </div>
        <div className="overall">
          <span>
            Đã nhớ <strong>{known}</strong>/{kanji.length} chữ
          </span>
          <ProgressBar value={known} max={kanji.length} label="Tổng số chữ Hán đã nhớ" />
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
          <p className="muted">
            {results.length ? `Tìm thấy ${results.length} chữ cho “${query.trim()}”` : `Không tìm thấy chữ nào cho “${query.trim()}”.`}
          </p>
          <KanjiList level={level} kanji={results.slice(0, 30)} />
        </div>
      ) : (
        <>
          {radicals.length > 0 && (
            <>
              <h3 className="group-title">Bộ thủ</h3>
              <div className="grid">
                <Link to={{ page: 'radicals', level: level.id, filter: 'tat-ca' }} className="card set-card">
                  <div className="set-top">
                    <span className="set-icon jp" aria-hidden="true">
                      部
                    </span>
                    <span className="set-count">{radicals.length} bộ</span>
                  </div>
                  <h4>Bảng bộ thủ</h4>
                  <p className="small muted">Âm Hán Việt, tên gọi tiếng Nhật và ý nghĩa của từng bộ. Có trắc nghiệm.</p>
                </Link>
                <Link to={{ page: 'radicals', level: level.id, filter: 'thuong-gap' }} className="card set-card">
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
            </>
          )}

          {kanjiSets.length > 0 && <KanjiGroupCard level={level} progress={progress} />}

          <h3 className="group-title">
            Tất cả {kanjiSets.length} nhóm · {kanji.length} chữ Hán {level.label}
          </h3>
          <div className="grid">
            {kanjiSets.map((s) => (
              <KanjiSetCard key={s.slug} level={level} set={s} progress={progress} />
            ))}
          </div>
        </>
      )}
    </section>
  );
}

/** Thẻ học theo nhóm: mở sẵn nhóm đầu tiên còn chữ chưa nhớ; học từng chữ, gõ để nhớ, kiểm tra, ghép thành phần. */
function KanjiGroupCard({ level, progress }: { level: Level; progress: Progress }) {
  const sets = level.kanjiSets;
  const [index, setIndex] = useState(() => {
    const i = sets.findIndex((s) => s.kanji.some((k) => !progress.known[k.id]));
    return i < 0 ? 0 : i;
  });
  const set = sets[Math.min(index, sets.length - 1)];
  const known = set.kanji.filter((k) => progress.known[k.id]).length;
  const first = set.kanji.find((k) => !progress.known[k.id]) ?? set.kanji[0];
  const best = progress.best[scoreKey(level.id, 'kj', set.slug)];
  const base = { page: 'kanji', level: level.id, slug: set.slug } as const;

  return (
    <section className="card kanji-group" aria-labelledby="kanji-group-title">
      <div className="kanji-group-head">
        <div>
          <span className="eyebrow">Học theo nhóm</span>
          <h3 id="kanji-group-title">
            Nhóm {index + 1}/{sets.length}
            <span className="muted small"> · {set.title}</span>
          </h3>
        </div>
        <div className="kanji-group-nav">
          <button type="button" className="icon-btn" onClick={() => setIndex(index - 1)} disabled={index === 0} aria-label="Nhóm trước">
            ‹
          </button>
          <button type="button" className="icon-btn" onClick={() => setIndex(index + 1)} disabled={index >= sets.length - 1} aria-label="Nhóm sau">
            ›
          </button>
        </div>
      </div>
      <div className="kanji-group-progress">
        <ProgressBar value={known} max={set.kanji.length} label={`Đã nhớ ${known}/${set.kanji.length} chữ trong nhóm`} />
        <span className="small">
          <strong>{known}</strong>/{set.kanji.length} chữ đã nhớ
          {best !== undefined && <span className="tag">Kiểm tra cao nhất {best}%</span>}
        </span>
      </div>
      <ul className="kanji-group-grid">
        {set.kanji.map((k) => (
          <li key={k.id}>
            <Link to={{ ...base, mode: 'danh-sach', char: k.char }} className={`kanji-tile ${progress.known[k.id] ? 'is-known' : ''}`}>
              <span className="jp kanji-tile-char">{k.char}</span>
              <span className="kanji-tile-hv">{titleHanviet(k.hanviet) || '—'}</span>
              {k.meaning && <span className="kanji-tile-meaning">{k.meaning}</span>}
            </Link>
          </li>
        ))}
      </ul>
      <div className="kanji-group-actions">
        <Link to={{ ...base, mode: 'danh-sach', char: first.char }} className="btn btn-primary">
          Học nhóm này
        </Link>
        <Link to={{ ...base, mode: 'go-de-nho' }} className="btn">
          ✍️ Gõ để nhớ
        </Link>
        <Link to={{ ...base, mode: 'trac-nghiem', test: 'tong-hop' }} className="btn">
          Kiểm tra · {Math.min(20, set.kanji.length * 5)} câu
        </Link>
        <Link to={{ ...base, mode: 'trac-nghiem', test: 'ghep' }} className="btn">
          🧩 Ghép thành phần
        </Link>
      </div>
    </section>
  );
}

function KanjiSetCard({ level, set, progress }: { level: Level; set: KanjiSet; progress: Progress }) {
  const known = countKnown(
    progress,
    set.kanji.map((k) => k.id),
  );
  const best = progress.best[scoreKey(level.id, 'kj', set.slug)];
  return (
    <Link to={{ page: 'kanji', level: level.id, slug: set.slug, mode: 'danh-sach' }} className="card set-card">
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

function matches(level: Level, query: string) {
  const raw = query.trim();
  const q = fold(raw);
  const qRomaji = normalizeRomaji(query);
  return level.words.filter(
    (w) =>
      w.word.includes(raw) ||
      w.kana.includes(raw) ||
      (qRomaji.length > 1 && normalizeRomaji(w.romaji).includes(qRomaji)) ||
      fold(w.meaning).includes(q) ||
      (w.hanviet ? fold(w.hanviet).includes(q) : false),
  );
}

function VocabHub({ level }: { level: Level }) {
  const progress = useProgress();
  const [query, setQuery] = useState('');
  const results = useMemo(() => (query.trim() ? matches(level, query) : []), [level, query]);
  const words = level.words;
  // Cấp chia từ theo bài (N4, N3, N2): các bộ theo chủ đề, loại từ là bộ gom lại từ các bài.
  const byLesson = setsOf(level, 'bai-hoc').length > 0;
  const totalKnown = countKnown(
    progress,
    words.map((w) => w.id),
  );
  const totalUnknown = countUnknown(
    progress,
    words.map((w) => w.id),
  );

  return (
    <section aria-labelledby="vocab-title">
      <div className="section-head">
        <div>
          <h2 id="vocab-title">Từ vựng</h2>
        </div>
        <div className="overall">
          <span>
            Đã thuộc <strong>{totalKnown}</strong>/{words.length} từ
          </span>
          <ProgressBar value={totalKnown} max={words.length} label="Tổng số từ đã thuộc" />
          {totalUnknown > 0 ? (
            <Link to={{ page: 'vocab', level: level.id, slug: UNKNOWN_SLUG, mode: 'danh-sach' }} className="btn btn-primary btn-sm">
              📝 Ôn {totalUnknown} từ chưa thuộc
            </Link>
          ) : (
            words.length > 0 && totalKnown === words.length && <span className="tag tag-ok">🎉 Đã thuộc hết</span>
          )}
          {hasLevelProgress(progress, level.id) && (
            <button
              type="button"
              className="link-btn"
              onClick={() => {
                if (window.confirm(`Xoá toàn bộ tiến độ học ${level.label} (từ, chữ Hán đã nhớ và điểm trắc nghiệm)?`)) resetLevelProgress(level.id);
              }}
            >
              Đặt lại tiến độ {level.label}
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
              const s = setOfWord(level, w.id);
              return s ? (
                <Link to={{ page: 'vocab', level: level.id, slug: s.slug, mode: 'danh-sach' }} className="small">
                  {s.icon} {s.title}
                </Link>
              ) : null;
            }}
          />
        </div>
      ) : (
        <>
          {setsOf(level, 'bai-hoc').length > 0 && (
            <>
              <h3 className="group-title">Từ vựng theo bài</h3>
              <div className="grid">
                {setsOf(level, 'bai-hoc').map((s) => (
                  <SetCard key={s.slug} level={level} set={s} progress={progress} />
                ))}
              </div>
            </>
          )}
          {setsOf(level, 'trong-tam').length > 0 && (
            <>
              <h3 className="group-title">Từ trọng tâm JLPT {level.label}</h3>
              <p className="muted small group-note">
                Từ hay gặp trong đề thi, chia theo loại từ; nguồn: tài liệu của Phương Dung (Học từ Gốc). Từ nào đã có trong bài, hoặc ở cấp dưới, thì
                dùng chung tiến độ với từ đó.
              </p>
              <div className="grid">
                {setsOf(level, 'trong-tam').map((s) => (
                  <SetCard key={s.slug} level={level} set={s} progress={progress} />
                ))}
              </div>
            </>
          )}
          {['chu-de', 'so-dem', 'thoi-gian'].some((p) => setsOf(level, p as VocabPart).length > 0) && (
            <>
              <h3 className="group-title">{byLesson ? 'Từ vựng theo chủ đề' : 'Phần 1: Từ vựng theo chủ đề'}</h3>
              {byLesson && (
                <p className="muted small group-note">
                  Cùng các từ trong bài, gom lại theo chủ đề và theo loại từ để ôn. Đánh dấu thuộc ở bộ nào cũng tính chung một từ.
                </p>
              )}
              <div className="grid">
                <TableGroupCard
                  title="Số đếm và lượng từ"
                  titleJp="数と助数詞"
                  icon="🔢"
                  desc="Số đếm và cách đếm đồ vật, con vật, người… (個・つ・枚・台・本・歳・匹・頭・杯・人)."
                  level={level}
                  sets={setsOf(level, 'so-dem')}
                  progress={progress}
                />
                <TableGroupCard
                  title="Thứ, ngày, tháng, giờ, phút"
                  titleJp="曜日・日付・時間"
                  icon="📅"
                  desc="Cách đọc thứ trong tuần, ngày, tháng, giờ và phút."
                  level={level}
                  sets={setsOf(level, 'thoi-gian')}
                  progress={progress}
                />
                {setsOf(level, 'chu-de').map((s) => (
                  <SetCard key={s.slug} level={level} set={s} progress={progress} />
                ))}
              </div>
            </>
          )}
          {setsOf(level, 'tu-loai').length > 0 && (
            <>
              <h3 className="group-title">{byLesson ? 'Từ vựng theo loại từ' : 'Phần 2: Từ vựng theo từ loại'}</h3>
              <div className="grid">
                {setsOf(level, 'tu-loai').map((s) => (
                  <SetCard key={s.slug} level={level} set={s} progress={progress} />
                ))}
              </div>
            </>
          )}
        </>
      )}
    </section>
  );
}

function SetCard({ level, set, progress }: { level: Level; set: VocabSet; progress: Progress }) {
  const known = countKnown(
    progress,
    set.words.map((w) => w.id),
  );
  const best = progress.best[scoreKey(level.id, 'tv', set.slug)];
  return (
    <Link to={{ page: 'vocab', level: level.id, slug: set.slug, mode: 'danh-sach' }} className="card set-card" title={set.description || undefined}>
      <div className="set-top">
        <span className="set-icon" aria-hidden="true">
          {set.icon}
        </span>
        <span className="set-count">{set.words.length} từ</span>
      </div>
      <h4>{set.title}</h4>
      <div className="jp muted">{set.titleJp}</div>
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

/** Chữ trên ô của một bảng: lượng từ trong ngoặc ("Đếm tờ, mảnh, tấm (枚)" → 枚); bảng số đếm thì 123. */
function tileLabel(set: VocabSet): string {
  const m = set.title.match(/\(([^)]+)\)/);
  return m ? m[1].replace(/^[〜~]/, '') : '123';
}

/** Thẻ gom nhiều bảng nhỏ (số đếm, thời gian): mỗi bảng là một ô chữ Hán, bấm để mở bảng. */
function TableGroupCard(props: { title: string; titleJp: string; icon: string; desc: string; level: Level; sets: VocabSet[]; progress: Progress }) {
  const { title, titleJp, icon, desc, level, sets, progress } = props;
  if (sets.length === 0) return null;
  const ids = sets.flatMap((s) => s.words.map((w) => w.id));
  const known = countKnown(progress, ids);
  return (
    <div className="card set-card group-card" title={desc}>
      <div className="set-top">
        <span className="set-icon" aria-hidden="true">
          {icon}
        </span>
        <span className="set-count">{sets.length} bảng</span>
      </div>
      <h4>{title}</h4>
      <div className="jp muted">{titleJp}</div>
      <div className="counter-tiles">
        {sets.map((s) => {
          const done =
            s.words.length > 0 &&
            countKnown(
              progress,
              s.words.map((w) => w.id),
            ) === s.words.length;
          return (
            <Link
              key={s.slug}
              to={{ page: 'vocab', level: level.id, slug: s.slug, mode: 'danh-sach' }}
              className={`counter-tile jp ${done ? 'done' : ''}`}
              title={s.title}
              aria-label={s.title}
            >
              {tileLabel(s)}
            </Link>
          );
        })}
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

function GrammarHub({ level }: { level: Level }) {
  const progress = useProgress();
  return (
    <section aria-labelledby="grammar-title">
      <div className="section-head">
        <div>
          <h2 id="grammar-title">Ngữ pháp {level.label}</h2>
          <p className="muted">Mỗi bài gồm bảng chia, các mẫu câu kèm ví dụ có phát âm và bài luyện tập.</p>
        </div>
      </div>
      {level.grammarParts.map((part) => (
        <div key={part.id} className="grammar-part">
          <h3 className="group-title">{part.title}</h3>
          <p className="muted small">{part.description}</p>
          <SectionList level={level} sections={sectionsOf(level, part.id)} progress={progress} />
        </div>
      ))}
      {level.grammarReview && (
        <div className="grammar-part">
          <h3 className="group-title">{level.grammarReview.title}</h3>
          <p className="muted small">{level.grammarReview.description}</p>
          <SectionList level={level} sections={level.grammarReview.sections} progress={progress} />
        </div>
      )}
    </section>
  );
}

/** Danh sách bài của một phần ngữ pháp. */
function SectionList({ level, sections, progress }: { level: Level; sections: GrammarSection[]; progress: Progress }) {
  return (
    <ol className="lesson-list">
      {sections.map((s) => {
        const best = progress.best[scoreKey(level.id, 'np', s.id)];
        return (
          <li key={s.id}>
            <Link to={{ page: 'grammar', level: level.id, id: s.id }} className="card lesson-card">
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
  );
}

// ─── Đọc hiểu ───────────────────────────────────────────────────────────────

function ReadingHub({ level }: { level: Level }) {
  const progress = useProgress();
  return (
    <section aria-labelledby="reading-title">
      <div className="section-head">
        <div>
          <h2 id="reading-title">Đọc hiểu {level.label}</h2>
          <p className="muted">Mỗi chương học một kỹ năng đọc rồi luyện trên bài đọc có furigana; bài có câu hỏi trắc nghiệm được chấm ngay.</p>
        </div>
      </div>
      <ol className="lesson-list">
        {(level.reading ?? []).map((c) => {
          const quizzes = c.practices.filter((p) => p.questions.length > 0);
          const done = quizzes.filter((p) => progress.best[scoreKey(level.id, 'dh', p.id)] !== undefined).length;
          return (
            <li key={c.id}>
              <Link to={{ page: 'reading', level: level.id, id: c.id }} className="card lesson-card">
                <span className="lesson-no">{c.id.replace(/^c/, '')}</span>
                <div className="lesson-info">
                  <strong>{c.subtitle || c.title}</strong>
                  <div className="muted small">
                    {c.title} · {c.practices.length} bài luyện
                  </div>
                </div>
                {quizzes.length > 0 && (
                  <span className={`tag ${done === quizzes.length ? 'tag-ok' : ''}`}>
                    {done}/{quizzes.length} bài
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

// ─── Hội thoại ──────────────────────────────────────────────────────────────

function KaiwaHub({ level }: { level: Level }) {
  const progress = useProgress();
  const lessons = level.kaiwa ?? [];
  const count = lessons.reduce((n, l) => n + l.items.length, 0);
  return (
    <section aria-labelledby="kaiwa-title">
      <div className="section-head">
        <div>
          <h2 id="kaiwa-title">Hội thoại {level.label}</h2>
          <p className="muted">
            {count} câu hỏi giao tiếp theo từng bài Minna no Nihongo, mỗi câu có câu trả lời mẫu, bản dịch và nút nghe. Mỗi bài học được theo ba cách:
            xem cả bài, tự gõ câu trả lời rồi so với câu mẫu, hoặc flashcard.
          </p>
        </div>
      </div>
      <ol className="lesson-list">
        {lessons.map((l) => {
          const known = l.items.filter((_, i) => progress.known[kaiwaId(level.id, l.id, i)]).length;
          return (
            <li key={l.id}>
              <Link to={{ page: 'kaiwa', level: level.id, id: l.id, mode: 'danh-sach' }} className="card lesson-card">
                <span className="lesson-no">Bài {l.id}</span>
                <div className="lesson-info">
                  <strong>{l.title}</strong>
                  <div className="muted small">
                    {l.items.length} câu
                    {l.media.some((m) => m.kind === 'video') && ' · 🎬 video'}
                    {l.media.some((m) => m.kind === 'audio') && ' · 🎧 bài nghe'}
                    {(l.listening?.length ?? 0) > 0 && ' · 🔊 luyện nghe'}
                  </div>
                </div>
                {known > 0 && (
                  <span className={`tag ${known === l.items.length ? 'tag-ok' : ''}`}>
                    Nhớ {known}/{l.items.length}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

// ─── Phân tích chuyên sâu ───────────────────────────────────────────────────

function AnalysisHub({ level }: { level: Level }) {
  return (
    <section aria-labelledby="analysis-title">
      <div className="section-head">
        <div>
          <h2 id="analysis-title">Phân tích chuyên sâu</h2>
          <p className="muted">Hiểu sâu nhờ phân tích các biểu hiện ngữ pháp dễ nhầm lẫn, đặt cạnh nhau để so sánh.</p>
        </div>
      </div>
      <ol className="lesson-list">
        {level.analyses.map((a) => (
          <li key={a.id}>
            <Link to={{ page: 'analysis', level: level.id, id: a.id }} className="card lesson-card">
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
