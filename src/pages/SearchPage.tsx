import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from '../components/Link';
import { NoteButton } from '../components/NoteButton';
import { plainText, RichText } from '../components/RichText';
import { SpeakButton } from '../components/SpeakButton';
import { TabBar } from '../components/TabBar';
import { defaultTab, setOfWord } from '../data/level';
import { findLevel, levels } from '../data/levels';
import type { GrammarPattern, Level, Word } from '../data/types';
import {
  buildCorpus,
  buildDictionary,
  findGrammar,
  isJapanese,
  loadRules,
  similarSentences,
  tokenize,
  type DictWord,
  type GrammarHit,
  type Token,
} from '../lib/analyze';
import { hubRoute, navigate, type SearchMode } from '../lib/router';
import { buildIndex, suggest, type Suggestion } from '../lib/suggest';
import { fold } from '../lib/text';
import { translatorSupported, translateText, type Lang } from '../lib/translate';

/** Dựng ở lần đầu cần dùng, để không làm chậm lúc mở web. */
function lazy<T>(make: () => T): () => T {
  let value: T | undefined;
  return () => (value ??= make());
}
const getIndex = lazy(() => buildIndex(levels));
const getDictionary = lazy(() => buildDictionary(levels));
const getRules = lazy(() => loadRules(levels));
const getCorpus = lazy(() => buildCorpus(levels));
const getWords = lazy(() => new Map(levels.flatMap((l) => l.words).map((w) => [w.id, w])));

const examples: Record<SearchMode, string[]> = {
  tu: ['食べる', 'benkyou', 'sân bay', '～ばかり'],
  cau: ['日本へ来てから、毎日日本語を勉強しなければなりませんでした。', '薬を飲んだほうがいいですよ。', 'Tôi muốn đi Nhật Bản.'],
};

const looksLikeSentence = (q: string) => (isJapanese(q) ? q.length >= 9 || /[。、？！]/.test(q) : q.trim().split(/\s+/).length >= 5);

export function SearchPage({ level, mode, query }: { level?: Level; mode: SearchMode; query: string }) {
  const [text, setText] = useState(query);
  // Bấm Quay lại hoặc bấm câu mẫu thì ô nhập theo đường dẫn.
  useEffect(() => setText(query), [query]);

  const go = (next: { mode?: SearchMode; query?: string }, replace = false) => {
    const q = (next.query ?? text).trim();
    navigate({ page: 'search', level: level?.id, mode: next.mode ?? mode, ...(q && { query: q }) }, { keepScroll: true, replace });
  };
  function submit(e: FormEvent) {
    e.preventDefault();
    go({});
  }

  return (
    <>
      <nav className="breadcrumb" aria-label="Vị trí">
        <Link to={{ page: 'home' }}>Trang chủ</Link>
        <span aria-hidden="true">›</span>
        {level && (
          <>
            <Link to={hubRoute(level.id, defaultTab(level))}>{level.label}</Link>
            <span aria-hidden="true">›</span>
          </>
        )}
        <span aria-current="page">Tra cứu</span>
      </nav>

      <header className="page-head">
        <span className="set-icon big" aria-hidden="true">
          🔍
        </span>
        <div className="page-head-text">
          <h1>
            Tra cứu <span className="jp muted">辞書</span>
          </h1>
          <p className="muted">Tìm từ và ngữ pháp ở mọi cấp, hoặc dán cả câu để xem nghĩa từng từ và mẫu ngữ pháp N5–N2 có trong câu.</p>
        </div>
      </header>

      <TabBar active={mode} label="Kiểu tra cứu">
        <button type="button" className={mode === 'tu' ? 'tab active' : 'tab'} onClick={() => go({ mode: 'tu' }, true)}>
          🔤 Tìm từ
        </button>
        <button type="button" className={mode === 'cau' ? 'tab active' : 'tab'} onClick={() => go({ mode: 'cau' }, true)}>
          💬 Dịch câu
        </button>
      </TabBar>

      <form className="lookup-form" onSubmit={submit} role="search">
        {mode === 'tu' ? (
          <input
            type="search"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Chữ Hán, kana, romaji hoặc nghĩa tiếng Việt"
            aria-label="Từ cần tìm"
            autoComplete="off"
          />
        ) : (
          <textarea
            rows={3}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              // Enter khi đang chọn chữ trong bộ gõ tiếng Nhật thì chưa gửi.
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) submit(e);
            }}
            placeholder="Nhập một câu tiếng Nhật hoặc tiếng Việt"
            aria-label="Câu cần dịch"
          />
        )}
        <button type="submit" className="btn btn-primary btn-3d">
          {mode === 'tu' ? 'Tìm' : 'Dịch câu'}
        </button>
      </form>

      {!(mode === 'tu' ? text : query).trim() ? (
        <div className="lookup-examples">
          <span className="muted small">Thử với:</span>
          <div className="chips">
            {examples[mode].map((x) => (
              <button key={x} type="button" className="chip" onClick={() => go({ query: x })}>
                {x}
              </button>
            ))}
          </div>
        </div>
      ) : mode === 'tu' ? (
        <WordResults query={text.trim()} onSentence={() => go({ mode: 'cau' })} />
      ) : (
        <SentenceResults key={query} query={query} />
      )}
    </>
  );
}

// ─── Tìm từ ─────────────────────────────────────────────────────────────────

const LIMIT = 30;

function searchWords(q: string): Suggestion[] {
  const index = getIndex();
  const jp = suggest(index, 'jp', q, LIMIT);
  if (isJapanese(q)) return jp;
  // Chữ Latinh có thể là romaji hoặc tiếng Việt. Có dấu hoặc có khoảng trắng thì chắc là tiếng Việt.
  const vi = suggest(index, 'meaning', q, LIMIT);
  const list = /[^\x20-\x7e]|\s/.test(q) ? [...vi, ...jp] : [...jp, ...vi];
  return [...new Map(list.map((s) => [s.key, s])).values()].slice(0, LIMIT);
}

interface PatternRef {
  level: Level;
  section: string;
  title: string;
  pattern: GrammarPattern;
}

function searchPatterns(q: string): PatternRef[] {
  const jp = isJapanese(q);
  const needle = jp ? q.replace(/[～〜\s]/g, '') : fold(q);
  if (needle.length < (jp ? 2 : 3)) return [];
  const out: PatternRef[] = [];
  for (const level of levels)
    for (const s of level.grammarSections)
      for (const pattern of s.patterns) {
        const hay = jp ? plainText(pattern.pattern).replace(/[～〜\s()＋]/g, '') : fold(plainText(pattern.meaning));
        if (hay.includes(needle)) out.push({ level, section: s.id, title: s.title, pattern });
      }
  return out.slice(0, 12);
}

function WordResults({ query, onSentence }: { query: string; onSentence: () => void }) {
  const words = useMemo(() => searchWords(query), [query]);
  const patterns = useMemo(() => searchPatterns(query), [query]);
  return (
    <>
      {looksLikeSentence(query) && (
        <p className="notice lookup-hint">
          Có vẻ đây là một câu.{' '}
          <button type="button" className="link-btn" onClick={onSentence}>
            Dịch và phân tích cả câu
          </button>
        </p>
      )}
      {words.length > 0 && (
        <section>
          <h2 className="group-title">
            Từ vựng ({words.length === LIMIT ? `${LIMIT} từ khớp nhất` : words.length})
          </h2>
          <ul className="words notebook-list">
            {words.map((s) => (
              <WordRow key={s.key} s={s} />
            ))}
          </ul>
        </section>
      )}
      {patterns.length > 0 && (
        <section>
          <h2 className="group-title">Ngữ pháp ({patterns.length})</h2>
          <ul className="grammar-hits">
            {patterns.map((p) => (
              <PatternRow key={`${p.level.id}-${p.section}-${p.pattern.no}`} {...p} />
            ))}
          </ul>
        </section>
      )}
      {words.length + patterns.length === 0 && (
        <p className="empty">Không có từ nào khớp “{query}”. Thử cách đọc kana, romaji hoặc một nghĩa ngắn hơn.</p>
      )}
    </>
  );
}

function WordRow({ s }: { s: Suggestion }) {
  const word: Word | undefined = s.id ? getWords().get(s.id) : undefined;
  return (
    <li className="word note-item">
      <div className="word-main">
        <div className="word-head">
          <span className="jp word-text">{s.word}</span>
          <SpeakButton text={s.kana || s.word} size="sm" />
        </div>
        {s.kana && s.kana !== s.word && <div className="jp word-kana">{s.kana}</div>}
      </div>
      <div className="word-body">
        <div className="word-meaning">{s.meaning}</div>
        {word?.example?.jp && (
          <div className="small">
            <span className="jp">
              <RichText text={word.example.jp} />
            </span>{' '}
            <span className="muted">{word.example.vi}</span>
          </div>
        )}
        <WordSource id={s.id} fallback={s.from} />
      </div>
      {word && <NoteButton word={word} />}
    </li>
  );
}

function WordSource({ id, fallback }: { id?: string; fallback: string }) {
  const level = id ? findLevel(id.split(':')[0]) : undefined;
  const set = level && id ? setOfWord(level, id) : undefined;
  return (
    <div className="small muted">
      {level && set ? (
        <Link to={{ page: 'vocab', level: level.id, slug: set.slug, mode: 'danh-sach' }}>
          {level.label} · {set.title}
        </Link>
      ) : (
        fallback
      )}
    </div>
  );
}

function PatternRow({ level, section, title, pattern, found }: PatternRef & { found?: string }) {
  return (
    <li className="card grammar-hit">
      <div className="grammar-hit-head">
        {!found && <span className="tag">{level.label}</span>}
        <strong className="jp">
          <RichText text={pattern.pattern} />
        </strong>
        {found && (
          <span className="small muted">
            trong câu: <mark className="jp">{found}</mark>
          </span>
        )}
      </div>
      <div>
        <RichText text={pattern.meaning} />
      </div>
      <Link className="small" to={{ page: 'grammar', level: level.id, id: section }}>
        Xem bài “{title}”, mẫu {pattern.no}
      </Link>
    </li>
  );
}

// ─── Dịch câu ───────────────────────────────────────────────────────────────

function SentenceResults({ query }: { query: string }) {
  const jp = isJapanese(query);
  const similar = useMemo(() => similarSentences(query, getCorpus()), [query]);
  const exact = similar.find((x) => x.exact)?.sentence;
  const [machine, setMachine] = useState('');
  // Nhập tiếng Việt thì phân tích câu tiếng Nhật tìm được hoặc dịch ra được.
  const sentence = jp ? query : (exact?.jp ?? machine);

  return (
    <>
      <section className="card translation">
        <h2 className="group-title">Bản dịch</h2>
        {exact && (
          <div className="translation-text">
            <p className={jp ? undefined : 'jp'}>{jp ? exact.vi : exact.jp}</p>
            <div className="small muted">
              Câu này có trong bài học: <Link to={exact.route}>{exact.from}</Link>
            </div>
          </div>
        )}
        <MachineTranslation text={query} from={jp ? 'ja' : 'vi'} to={jp ? 'vi' : 'ja'} onDone={setMachine} />
      </section>
      {sentence && <Analysis sentence={sentence} />}
      {similar.some((x) => !x.exact) && (
        <section>
          <h2 className="group-title">Câu gần giống trong bài học</h2>
          <ul className="similar-list">
            {similar
              .filter((x) => !x.exact)
              .map(({ sentence: s }) => (
                <li key={s.jp} className="card">
                  <div className="jp">
                    {s.jp} <SpeakButton text={s.jp} size="sm" />
                  </div>
                  <div>{s.vi}</div>
                  <Link className="small" to={s.route}>
                    {s.from}
                  </Link>
                </li>
              ))}
          </ul>
        </section>
      )}
    </>
  );
}

/** Dịch máy ngay trong trình duyệt nếu có; không thì chỉ mở Google Dịch khi người học bấm. */
function MachineTranslation({ text, from, to, onDone }: { text: string; from: Lang; to: Lang; onDone: (result: string) => void }) {
  const [state, setState] = useState<{ status: 'idle' | 'working' | 'done' | 'failed'; result?: string; percent?: number }>({ status: 'idle' });
  const google = `https://translate.google.com/?sl=${from}&tl=${to}&op=translate&text=${encodeURIComponent(text)}`;

  async function run() {
    setState({ status: 'working' });
    try {
      const result = await translateText(text, from, to, (percent) => setState({ status: 'working', percent }));
      setState({ status: 'done', result });
      onDone(result);
    } catch {
      setState({ status: 'failed' });
    }
  }

  return (
    <div className="machine">
      {state.status === 'done' && (
        <div className="translation-text">
          <p className={to === 'ja' ? 'jp' : undefined}>
            {state.result} {to === 'ja' && <SpeakButton text={state.result!} size="sm" />}
          </p>
          <div className="small muted">Dịch máy trong trình duyệt, có thể chưa sát nghĩa.</div>
        </div>
      )}
      <div className="machine-actions">
        {translatorSupported() && state.status !== 'done' && (
          <button type="button" className="btn" onClick={run} disabled={state.status === 'working'}>
            {state.status === 'working'
              ? state.percent !== undefined && state.percent < 100
                ? `Đang tải bộ dịch ${state.percent}%`
                : 'Đang dịch…'
              : 'Dịch ngay tại đây'}
          </button>
        )}
        <a className="btn" href={google} target="_blank" rel="noreferrer">
          Mở bằng Google Dịch ↗
        </a>
      </div>
      <div role="status" className="small">
        {state.status === 'failed' && 'Trình duyệt chưa dịch được cặp ngôn ngữ này. Bạn mở bằng Google Dịch nhé.'}
      </div>
    </div>
  );
}

function Analysis({ sentence }: { sentence: string }) {
  const tokens = useMemo(() => tokenize(sentence, getDictionary()), [sentence]);
  const hits = useMemo(() => findGrammar(sentence, getRules()), [sentence]);
  return (
    <>
      <section>
        <h2 className="group-title">Từng từ trong câu</h2>
        <div className="sentence-line jp">
          {sentence} <SpeakButton text={sentence} />
        </div>
        <ul className="tokens">
          {tokens.map((t, i) => (
            <TokenItem key={i} token={t} />
          ))}
        </ul>
      </section>
      <GrammarHits hits={hits} />
    </>
  );
}

function TokenItem({ token }: { token: Token }) {
  const [first, ...others]: DictWord[] = token.words;
  if (!first && !token.role && !isJapanese(token.text)) return null;
  const kana = first?.kana && first.kana !== token.text ? first.kana : '';
  return (
    <li className={`token ${token.role ? 'is-role' : ''}`}>
      <span className="jp token-text">{token.text}</span>
      {first && (token.base || kana) && (
        <span className="jp small muted">
          {token.base ? `${first.word}${first.kana !== first.word ? ` (${first.kana})` : ''}` : kana}
        </span>
      )}
      <span className="small">{first?.meaning ?? token.role ?? <span className="muted">chưa có trong từ điển</span>}</span>
      {others.length > 0 && <span className="small muted">hoặc: {others.map((w) => w.meaning).join('; ')}</span>}
    </li>
  );
}

function GrammarHits({ hits }: { hits: GrammarHit[] }) {
  const byLevel = levels
    .map((level) => {
      const rows = new Map<string, PatternRef & { found: string }>();
      for (const h of hits)
        for (const r of h.refs)
          if (r.level === level.id) {
            const key = `${r.section}/${r.pattern.no}`;
            const title = level.grammarSections.find((s) => s.id === r.section)?.title ?? '';
            if (!rows.has(key)) rows.set(key, { level, section: r.section, title, pattern: r.pattern, found: h.text });
          }
      return { level, rows: [...rows.entries()] };
    })
    .filter((x) => x.rows.length > 0);

  return (
    <section>
      <h2 className="group-title">Ngữ pháp trong câu</h2>
      {byLevel.length === 0 ? (
        <p className="muted">Không nhận ra mẫu ngữ pháp nào trong các bài N5–N2 ở câu này.</p>
      ) : (
        <>
          <p className="small muted">Nhận diện theo cách viết, nên có lúc nhầm giữa các mẫu viết giống nhau. Hãy đối chiếu với nghĩa cả câu.</p>
          {byLevel.map(({ level, rows }) => (
            <div key={level.id}>
              <h3 className="grammar-level">
                <span className="tag">{level.label}</span>
              </h3>
              <ul className="grammar-hits">
                {rows.map(([key, row]) => (
                  <PatternRow key={key} {...row} />
                ))}
              </ul>
            </div>
          ))}
        </>
      )}
    </section>
  );
}
