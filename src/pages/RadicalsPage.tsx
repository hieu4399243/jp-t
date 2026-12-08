import { useMemo, useState } from 'react';
import { ChoiceQuiz } from '../components/ChoiceQuiz';
import { Link } from '../components/Link';
import { SpeakButton } from '../components/SpeakButton';
import { radicals } from '../data/kanji';
import { recordScore, useProgress } from '../lib/progress';
import { buildRadicalQuestions, type ChoiceQuestion } from '../lib/quiz';
import { hubRoute, type RadicalFilter } from '../lib/router';
import { fold } from '../lib/text';

const filters: { id: RadicalFilter; label: string }[] = [
  { id: 'tat-ca', label: `Tất cả (${radicals.length})` },
  { id: 'thuong-gap', label: `★ Thường gặp (${radicals.filter((r) => r.common).length})` },
];

export function RadicalsPage({ filter }: { filter: RadicalFilter }) {
  const progress = useProgress();
  const [query, setQuery] = useState('');
  const [quiz, setQuiz] = useState<{ id: number; questions: ChoiceQuestion[]; full: boolean } | null>(null);

  const list = useMemo(() => (filter === 'thuong-gap' ? radicals.filter((r) => r.common) : radicals), [filter]);
  const shown = useMemo(() => {
    const q = fold(query.trim());
    if (!q) return list;
    return list.filter((r) => r.chars.includes(query.trim()) || r.names.includes(query.trim()) || fold(r.hanviet).includes(q) || fold(r.meaning).includes(q));
  }, [list, query]);
  const best = progress.best[`bt:${filter}`];

  function start(keys: string[] | null) {
    const source = keys ? list.filter((r) => keys.includes(`bt-${r.chars}`)) : list;
    setQuiz((prev) => ({ id: (prev?.id ?? 0) + 1, full: !keys, questions: buildRadicalQuestions(source, radicals, keys ? source.length : 20) }));
  }

  return (
    <>
      <nav className="breadcrumb" aria-label="Vị trí">
        <Link to={hubRoute('tu-vung')}>Góc học tập</Link>
        <span aria-hidden="true">›</span>
        <Link to={hubRoute('chu-han')}>Chữ Hán</Link>
        <span aria-hidden="true">›</span>
        <span aria-current="page">Bộ thủ</span>
      </nav>

      <header className="page-head">
        <span className="set-icon big jp" aria-hidden="true">
          部
        </span>
        <div className="page-head-text">
          <h1>
            Bộ thủ <span className="jp muted">部首</span>
          </h1>
          <p className="muted">
            Bộ thủ là thành phần cấu tạo nên chữ Hán và thường gợi ý nghĩa của chữ. Nhớ các bộ thường gặp (★) giúp đoán nghĩa và nhớ chữ nhanh hơn.
          </p>
          {best !== undefined && <span className="tag">Trắc nghiệm cao nhất {best}%</span>}
        </div>
      </header>

      <div className="toolbar">
        <nav className="segmented" aria-label="Lọc bộ thủ">
          {filters.map((f) => (
            <Link key={f.id} to={{ page: 'radicals', filter: f.id }} className={filter === f.id ? 'active' : ''} replace keepScroll>
              {f.label}
            </Link>
          ))}
        </nav>
        <button type="button" className="btn btn-primary" onClick={() => start(null)}>
          ✅ Trắc nghiệm 20 bộ
        </button>
      </div>

      {quiz ? (
        <div className="card">
          <div className="quiz-head">
            <strong>Trắc nghiệm: Bộ thủ → Hán Việt và ý nghĩa</strong>
            <button type="button" className="link-btn" onClick={() => setQuiz(null)}>
              ← Về bảng bộ thủ
            </button>
          </div>
          <ChoiceQuiz
            key={quiz.id}
            questions={quiz.questions}
            onComplete={(c, n) => quiz.full && recordScore(`bt:${filter}`, (c / n) * 100)}
            onRestart={start}
          />
        </div>
      ) : (
        <>
          <div className="search">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm bộ: chữ, âm Hán Việt hoặc ý nghĩa (có/không dấu)…"
              aria-label="Tìm bộ thủ"
            />
          </div>
          {shown.length === 0 && <p className="empty">Không tìm thấy bộ thủ nào.</p>}
          <ul className="radical-grid">
            {shown.map((r) => (
              <li key={r.chars} className={`radical ${r.common ? 'is-common' : ''}`}>
                {r.common && (
                  <span className="radical-star" title="Bộ thường gặp">
                    ★
                  </span>
                )}
                <span className="jp radical-chars">{r.chars}</span>
                <strong className="radical-hv">{r.hanviet}</strong>
                <span className="jp radical-names">
                  {r.names}
                  <SpeakButton text={r.names.split('・')[0]} size="sm" label={`Nghe tên bộ ${r.hanviet}`} />
                </span>
                <span className="radical-meaning small">{r.meaning}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
