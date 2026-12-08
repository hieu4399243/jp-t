import { useState } from 'react';
import { ChoiceQuiz } from '../components/ChoiceQuiz';
import { Link } from '../components/Link';
import { allKana, kanaTables, type KanaTable, type Script } from '../data/kana';
import { useProgress, recordScore } from '../lib/progress';
import { buildKanaQuestions, type ChoiceQuestion } from '../lib/quiz';
import { speak } from '../lib/speech';

const scriptInfo: Record<Script, { label: string; jp: string; desc: string }> = {
  hiragana: { label: 'Hiragana', jp: 'ひらがな', desc: 'Dùng cho từ thuần Nhật, trợ từ và đuôi động từ. Nên học đầu tiên.' },
  katakana: { label: 'Katakana', jp: 'カタカナ', desc: 'Dùng cho từ mượn nước ngoài, tên riêng nước ngoài và từ tượng thanh.' },
};

const tableLabels: Record<KanaTable['id'], string> = { basic: 'Âm cơ bản', dakuten: 'Âm đục', youon: 'Âm ghép' };

/** Bảng chữ cái nằm trong mục Kiến thức cơ bản của một cấp (`level`); điểm luyện tập không thuộc cấp nào. */
export function KanaPanel({ level, script }: { level: string; script: Script }) {
  const progress = useProgress();
  const [active, setActive] = useState<string | null>(null);
  const [picked, setPicked] = useState<KanaTable['id'][]>(['basic']);
  const [quiz, setQuiz] = useState<{ run: number; questions: ChoiceQuestion[]; full: boolean } | null>(null);

  const tables = kanaTables(script);
  const best = progress.best[`kana:${script}`];

  function start(keys: string[] | null = null) {
    const pool = allKana(script, picked);
    const questions = keys
      ? buildKanaQuestions(pool, pool.length).filter((q) => keys.some((k) => k.split('-')[0] === q.prompt))
      : buildKanaQuestions(pool, Math.min(20, pool.length));
    setQuiz((prev) => ({ run: (prev?.run ?? 0) + 1, questions, full: keys === null }));
  }

  return (
    <section aria-labelledby="kana-title">
      <div className="section-head">
        <div>
          <h2 id="kana-title">
            Bảng chữ cái <span className="jp muted">{scriptInfo[script].jp}</span>
          </h2>
          <p className="muted">{scriptInfo[script].desc} Bấm vào từng chữ để nghe phát âm.</p>
        </div>
        <div className="segmented" role="group" aria-label="Chọn bảng chữ">
          {(['hiragana', 'katakana'] as Script[]).map((s) => (
            <Link
              key={s}
              to={{ page: 'hub', level, tab: 'co-ban', script: s }}
              className={s === script ? 'active' : ''}
              aria-current={s === script ? 'page' : undefined}
              replace
              keepScroll
            >
              {scriptInfo[s].label}
            </Link>
          ))}
        </div>
      </div>

      <div className="kana-tables">
        {tables.map((t) => (
          <div key={t.id} className="kana-block">
            <h3>
              {t.title} <span className="muted small">{t.description}</span>
            </h3>
            <div className="kana-grid" style={{ gridTemplateColumns: `repeat(${t.columns}, minmax(0, 1fr))` }}>
              {t.rows.flatMap((row, r) =>
                row.map((k, c) =>
                  k ? (
                    <button
                      key={`${r}-${c}`}
                      type="button"
                      className={`kana-cell ${active === k.char ? 'active' : ''}`}
                      onClick={() => {
                        setActive(k.char);
                        speak(k.char);
                      }}
                      aria-label={`${k.char}, đọc là ${k.romaji}`}
                    >
                      <span className="jp kana-char">{k.char}</span>
                      <span className="kana-romaji">{k.romaji}</span>
                    </button>
                  ) : (
                    <span key={`${r}-${c}`} className="kana-cell empty" aria-hidden="true" />
                  ),
                ),
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="card practice">
        <div className="section-head">
          <div>
            <h3>Luyện nhận mặt chữ {scriptInfo[script].label}</h3>
            <p className="muted small">Nhìn chữ, chọn cách đọc đúng. Mỗi lượt 20 câu ngẫu nhiên.</p>
          </div>
          {best !== undefined && <span className="tag">Điểm cao nhất {best}%</span>}
        </div>

        {quiz ? (
          <>
            <ChoiceQuiz
              key={quiz.run}
              questions={quiz.questions}
              onComplete={(c, n) => quiz.full && recordScore(`kana:${script}`, (c / n) * 100)}
              onRestart={(keys) => start(keys)}
            />
            <button type="button" className="link-btn" onClick={() => setQuiz(null)}>
              ← Đổi phạm vi luyện tập
            </button>
          </>
        ) : (
          <div className="setup">
            <fieldset>
              <legend>Phạm vi</legend>
              {tables.map((t) => (
                <label key={t.id} className="check">
                  <input
                    type="checkbox"
                    checked={picked.includes(t.id)}
                    onChange={(e) => setPicked((p) => (e.target.checked ? [...p, t.id] : p.filter((x) => x !== t.id)))}
                  />{' '}
                  {tableLabels[t.id]}
                </label>
              ))}
            </fieldset>
            <button type="button" className="btn btn-primary" disabled={picked.length === 0} onClick={() => start()}>
              Bắt đầu luyện tập
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
