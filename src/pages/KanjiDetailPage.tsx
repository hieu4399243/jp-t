import { useMemo } from 'react';
import { Breadcrumb } from '../components/Breadcrumb';
import { KanjiPiece, StrokeAnimator, StrokeSteps, WritingPad } from '../components/KanjiStrokes';
import { Link } from '../components/Link';
import { RichText } from '../components/RichText';
import { SpeakButton } from '../components/SpeakButton';
import { charInfo } from '../data/kanji-info';
import type { Kanji, KanjiSet, Level, Word } from '../data/types';
import { setKnown, useProgress } from '../lib/progress';
import { partsOf, STROKE_SOURCE, strokeCount, useStrokes } from '../lib/strokes';

const positionLabel: Record<string, string> = {
  left: 'bên trái',
  right: 'bên phải',
  top: 'bên trên',
  bottom: 'bên dưới',
  kamae: 'bao ngoài',
  kamaec: 'bên trong',
  tare: 'bao trên trái',
  tarec: 'bên trong',
  nyo: 'bao dưới trái',
  nyoc: 'bên trong',
  middle: 'ở giữa',
};

/** Từ vựng của cấp có chứa chữ này, bỏ các từ đã có trong từ ví dụ của chữ. */
function relatedWords(level: Level, k: Kanji, max = 8): Word[] {
  const seen = new Set(k.words.map((w) => w.word));
  const out: Word[] = [];
  for (const w of level.words) {
    if (!w.word.includes(k.char) || seen.has(w.word)) continue;
    seen.add(w.word);
    out.push(w);
    if (out.length >= max) break;
  }
  return out;
}

/** Trang một chữ: âm, nghĩa, thành phần, hoạt hình thứ tự nét, ô tập viết, mẹo nhớ, từ vựng đi kèm; học lần lượt từng chữ trong nhóm. */
export function KanjiDetail({ level, set, k }: { level: Level; set: KanjiSet; k: Kanji }) {
  const progress = useProgress();
  const data = useStrokes(k.char);
  const known = Boolean(progress.known[k.id]);
  const idx = set.kanji.indexOf(k);
  const prev = set.kanji[idx - 1];
  const next = set.kanji[idx + 1];
  const parts = partsOf(k.char);
  const radical = parts.find((p) => p.r);
  const strokes = strokeCount(k.char);
  const related = useMemo(() => relatedWords(level, k), [level, k]);
  const radicalInfo = radical ? charInfo(radical.e, radical.o) : undefined;

  return (
    <>
      <Breadcrumb level={level} tab="chu-han">
        <Link to={{ page: 'kanji', level: level.id, slug: set.slug, mode: 'danh-sach' }}>{set.title}</Link> › {k.char}
      </Breadcrumb>

      <div className="kanji-detail-top">
        <span className="muted small">
          Chữ {idx + 1}/{set.kanji.length} · {set.title}
        </span>
        <label className="known-toggle inline">
          <input type="checkbox" checked={known} onChange={(e) => setKnown(k.id, e.target.checked)} />
          <span>{known ? 'Đã nhớ' : 'Chưa nhớ'}</span>
        </label>
      </div>

      <div className="kanji-detail">
        <div className="kanji-detail-main">
          <section className="card kanji-hero" aria-label={`Chữ ${k.char}`}>
            <span className="jp kanji-hero-char">{k.char}</span>
            <div className="kanji-hero-info">
              <h1 className="kanji-hero-hv">{k.hanviet || <span className="muted">Quốc tự</span>}</h1>
              {k.meaning && <p className="kanji-hero-meaning">{k.meaning}</p>}
              <dl className="readings">
                <div>
                  <dt>On</dt>
                  <dd className="jp">{k.on.join('、') || '—'}</dd>
                </div>
                <div>
                  <dt>Kun</dt>
                  <dd className="jp">{k.kun.join('、') || '—'}</dd>
                </div>
              </dl>
              <p className="small muted">
                {strokes !== undefined && `${strokes} nét`}
                {radical && (
                  <>
                    {' · '}Bộ thủ <span className="jp">{radical.e}</span>
                    {radicalInfo && ` ${radicalInfo.hanviet}`}
                  </>
                )}
              </p>
            </div>
          </section>

          {parts.length > 1 && (
            <section className="card kanji-parts" aria-labelledby="kanji-parts-title">
              <h2 id="kanji-parts-title" className="card-title">
                Thành phần
              </h2>
              <p className="kanji-formula jp" aria-hidden="true">
                {parts.map((p, i) => (
                  <span key={i} className={`kv-text-${i % 4}`}>
                    {i > 0 && <span className="muted"> + </span>}
                    {p.e}
                  </span>
                ))}
                <span className="muted"> → </span>
                {k.char}
              </p>
              <ul className="kanji-part-list">
                {parts.map((p, i) => {
                  const info = charInfo(p.e, p.o);
                  return (
                    <li key={i}>
                      <span className="kv-box kv-box-piece">
                        <KanjiPiece char={k.char} part={i} fallback={p.e} colored />
                      </span>
                      <span>
                        <strong className="jp">{p.e}</strong>
                        {p.o && <span className="muted small"> (gốc {p.o})</span>}
                        {info && ` · ${info.hanviet}`}
                        {p.r && <span className="tag">Bộ thủ</span>}
                        <span className="small muted kanji-part-note">
                          {[info?.meaning, p.pos && positionLabel[p.pos]].filter(Boolean).join(' · ')}
                        </span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          <section className="card" aria-labelledby="kanji-order-title">
            <h2 id="kanji-order-title" className="card-title">
              Thứ tự nét
            </h2>
            {data === undefined && <div className="kv-box kv-box-lg kv-loading" aria-label="Đang tải nét chữ" />}
            {data === null && <p className="muted">Chưa có dữ liệu nét cho chữ này.</p>}
            {data && (
              <>
                <StrokeAnimator key={k.char} data={data} char={k.char} />
                <StrokeSteps data={data} />
              </>
            )}
          </section>

          {data && (
            <section className="card" aria-labelledby="kanji-write-title">
              <h2 id="kanji-write-title" className="card-title">
                Luyện viết
              </h2>
              <p className="small muted">Tô theo chữ mờ ở hai ô đầu, rồi tự viết ở hai ô sau. Viết bằng chuột hoặc ngón tay.</p>
              <div className="kv-pads">
                {[true, true, false, false].map((guide, i) => (
                  <WritingPad key={`${k.char}-${i}`} data={data} guide={guide} label={`Ô tập viết ${i + 1} chữ ${k.char}`} />
                ))}
              </div>
            </section>
          )}
        </div>

        <div className="kanji-detail-side">
          {k.story && (
            <section className="card kanji-tip">
              <h2 className="card-title">Mẹo nhớ</h2>
              <p className="kanji-story">
                <RichText text={k.story} />
              </p>
            </section>
          )}

          <section className="card" aria-labelledby="kanji-words-title">
            <h2 id="kanji-words-title" className="card-title">
              Từ ví dụ
            </h2>
            <ul className="kanji-words">
              {k.words.map((w) => (
                <li key={w.word}>
                  <span className="jp kw-word">{w.word}</span>
                  <span className="jp kw-kana">{w.kana}</span>
                  <SpeakButton text={w.kana} size="sm" label={`Nghe ${w.word}`} />
                  <span className="kw-meaning">{w.meaning}</span>
                </li>
              ))}
            </ul>
          </section>

          {related.length > 0 && (
            <section className="card" aria-labelledby="kanji-related-title">
              <h2 id="kanji-related-title" className="card-title">
                Từ vựng {level.label} có chữ {k.char}
              </h2>
              <ul className="kanji-words">
                {related.map((w) => (
                  <li key={w.id}>
                    <span className="jp kw-word">{w.word}</span>
                    <span className="jp kw-kana">{w.kana}</span>
                    <SpeakButton text={w.kana} size="sm" label={`Nghe ${w.word}`} />
                    <span className="kw-meaning">{w.meaning}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>

      <nav className="pager" aria-label="Chuyển chữ">
        {prev ? (
          <Link to={{ page: 'kanji', level: level.id, slug: set.slug, mode: 'danh-sach', char: prev.char }} className="card pager-link">
            <span className="muted small">← Chữ trước</span>
            <strong className="jp">
              {prev.char} {prev.hanviet}
            </strong>
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link to={{ page: 'kanji', level: level.id, slug: set.slug, mode: 'danh-sach', char: next.char }} className="card pager-link right">
            <span className="muted small">Chữ tiếp →</span>
            <strong className="jp">
              {next.char} {next.hanviet}
            </strong>
          </Link>
        ) : (
          <Link to={{ page: 'kanji', level: level.id, slug: set.slug, mode: 'trac-nghiem', test: 'tong-hop' }} className="card pager-link right">
            <span className="muted small">Học xong nhóm →</span>
            <strong>Kiểm tra nhóm · 20 câu</strong>
          </Link>
        )}
      </nav>

      <p className="small muted kv-credit">
        Nét chữ và thành phần:{' '}
        <a href={STROKE_SOURCE.url} target="_blank" rel="noreferrer">
          {STROKE_SOURCE.name}
        </a>{' '}
        ({STROKE_SOURCE.license}).
      </p>
    </>
  );
}
