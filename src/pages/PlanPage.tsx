import { useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { ChoiceQuiz } from '../components/ChoiceQuiz';
import { Link } from '../components/Link';
import { ProgressBar } from '../components/ProgressBar';
import { RichText } from '../components/RichText';
import { TabBar } from '../components/TabBar';
import { VoiceNotice } from '../components/VoiceNotice';
import { WordList } from '../components/WordList';
import { defaultTab } from '../data/level';
import { findLevel } from '../data/levels';
import type { KanjiSet, Level, VocabSet } from '../data/types';
import { BASIC_LEVEL } from '../lib/migrate';
import { noteIfAuto } from '../lib/notebook';
import {
  addDays,
  buildEntryTest,
  buildPlan,
  calendarDay,
  clampDays,
  createPlan,
  dateOf,
  dayChecklist,
  dayItems,
  dayUnlocked,
  deletePlan,
  formatDate,
  intensityOf,
  needsEntryTest,
  nextDay,
  PLAN_MAX_DAYS,
  PLAN_MIN_DAYS,
  planAvailable,
  planPresets,
  rangeLabel,
  recordDayTest,
  removeSavedPlan,
  reschedule,
  setDayDone,
  summarize,
  switchPlan,
  todayISO,
  usePlan,
  type DayPlan,
  type Plan,
  type PlanRun,
} from '../lib/plan';
import { countKnown, countUnknown, scoreKey, setMark, useProgress } from '../lib/progress';
import { hubRoute, UNKNOWN_SLUG, type PlanPart, type VocabMode } from '../lib/router';
import { KanjiFlashcards, KanjiList, KanjiQuiz } from './KanjiSetPage';
import { NotFound } from './NotFound';
import { SetFlashcards, VocabQuiz, vocabModes } from './VocabSetPage';

/** Lộ trình học: chưa lập thì là trang tư vấn chọn số ngày; đã lập thì là bảng các ngày, hoặc nội dung một ngày. */
export function PlanPage({ level, day, part, mode }: { level: Level; day?: number; part?: PlanPart; mode?: VocabMode }) {
  const plan = usePlan(level.id);
  const [editing, setEditing] = useState(false);
  if (!planAvailable(level)) return <NotFound what="lộ trình" />;
  if (!plan || editing) return <PlanSetup level={level} current={plan} onDone={() => setEditing(false)} />;
  if (day !== undefined) {
    if (day > plan.days) return <NotFound what="ngày học" message={`Lộ trình của bạn chỉ có ${plan.days} ngày.`} />;
    if (!dayUnlocked(plan, day)) return <PlanLocked level={level} plan={plan} day={day} />;
    return <PlanDay key={day} level={level} plan={plan} day={day} part={part} mode={mode ?? 'danh-sach'} />;
  }
  return <PlanOverview level={level} plan={plan} onEdit={() => setEditing(true)} />;
}

function PlanCrumb({ level, plan, children }: { level: Level; plan?: Plan; children: ReactNode }) {
  return (
    <nav className="breadcrumb" aria-label="Vị trí">
      <Link to={{ page: 'home' }}>Trang chủ</Link>
      <span aria-hidden="true">›</span>
      <Link to={hubRoute(level.id, defaultTab(level))}>{level.label}</Link>
      <span aria-hidden="true">›</span>
      {plan && (
        <>
          <Link to={{ page: 'plan', level: level.id }}>Lộ trình {plan.days} ngày</Link>
          <span aria-hidden="true">›</span>
        </>
      )}
      <span aria-current="page">{children}</span>
    </nav>
  );
}

// ─── Tư vấn: chọn số ngày ──────────────────────────────────────────────────

function PlanSetup({ level, current, onDone }: { level: Level; current?: Plan; onDone: () => void }) {
  const [days, setDays] = useState(current?.days ?? 30);
  const [custom, setCustom] = useState('');
  const [start, setStart] = useState(todayISO);
  // Lộ trình đã lập của cấp (đang học và đã lưu): chọn lại đúng số ngày là học tiếp chỗ cũ.
  const runs: PlanRun[] = useMemo(() => (current ? [current, ...current.saved] : []), [current]);
  const choices = useMemo(() => {
    const earlier = runs
      .filter((r) => !planPresets.some((p) => p.days === r.days))
      .map((r) => ({ days: r.days, label: 'Đã lập trước đây', recommended: false }));
    return [...planPresets, ...earlier]
      .sort((a, b) => a.days - b.days)
      .map((p) => ({ ...p, minutes: summarize(buildPlan(level, p.days)).minutes, run: runs.find((r) => r.days === p.days) }));
  }, [level, runs]);
  const plan = useMemo(() => buildPlan(level, days), [level, days]);
  const summary = summarize(plan);
  const intensity = intensityOf(summary.minutes);
  const isCustom = !choices.some((p) => p.days === days);
  const existing = runs.find((r) => r.days === days);
  const isCurrent = !!current && current.days === days;
  const basic = level.id === BASIC_LEVEL ? undefined : findLevel(BASIC_LEVEL);

  function pickCustom(value: string) {
    setCustom(value);
    const n = Number(value);
    if (value && Number.isFinite(n)) setDays(clampDays(n));
  }

  function finish() {
    onDone();
    window.scrollTo({ top: 0 });
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!existing) createPlan(level.id, days, start);
    else if (!isCurrent) switchPlan(level.id, existing.createdAt);
    finish();
  }

  function restart() {
    if (!existing) return;
    const msg = `Làm lại lộ trình ${days} ngày từ đầu, bắt đầu từ hôm nay? Tiến độ ${existing.done.length}/${days} ngày đã xong của lộ trình này sẽ mất (các từ, chữ Hán đã thuộc vẫn giữ nguyên).`;
    if (!window.confirm(msg)) return;
    createPlan(level.id, days);
    finish();
  }

  return (
    <>
      <PlanCrumb level={level} plan={current}>
        {current ? 'Chọn lại lộ trình' : 'Lộ trình học'}
      </PlanCrumb>

      <header className="page-head">
        <span className="set-icon big" aria-hidden="true">
          🗓️
        </span>
        <div className="page-head-text">
          <h1>
            {current ? 'Chọn lại lộ trình' : 'Lộ trình học'} {level.label}
          </h1>
          <p className="muted">
            Chọn thời gian muốn học xong, JP-T chia đều {level.words.length} từ vựng
            {level.kanji.length > 0 && `, ${level.kanji.length} chữ Hán`}, {level.grammarSections.length} bài ngữ pháp ra từng ngày. Cứ 7 ngày có 1
            ngày ôn. Học lần lượt từng ngày, đầu mỗi ngày có bài kiểm tra ngắn ôn lại ngày hôm trước.
          </p>
        </div>
      </header>

      {current && (
        <p className="notice">
          Lộ trình {current.days} ngày đang học (đã xong {current.done.length} ngày) được lưu lại cùng tiến độ khi bạn chọn lộ trình khác. Lộ trình
          nào đã lập thì chọn lại đúng số ngày đó để học tiếp chỗ cũ.
        </p>
      )}

      <form className="plan-setup" onSubmit={submit}>
        <fieldset>
          <legend>Bạn muốn học xong {level.label} trong bao lâu?</legend>
          <div className="plan-presets">
            {choices.map((p) => (
              <button
                key={p.days}
                type="button"
                className={`plan-preset ${days === p.days ? 'active' : ''}`}
                aria-pressed={days === p.days}
                onClick={() => {
                  setDays(p.days);
                  setCustom('');
                }}
              >
                {p.recommended && <span className="plan-preset-badge">Khuyên dùng</span>}
                <strong>{p.days} ngày</strong>
                <span className="plan-preset-label">{p.label}</span>
                <span className="small muted">~{p.minutes} phút/ngày</span>
                {p.run && (
                  <span className="plan-preset-saved">
                    {p.run === current ? 'Đang học' : 'Đã lưu'} · xong {p.run.done.length}/{p.days} ngày
                  </span>
                )}
              </button>
            ))}
            <label className={`plan-preset plan-custom ${isCustom ? 'active' : ''}`}>
              <span className="plan-custom-field">
                <input
                  type="number"
                  inputMode="numeric"
                  min={PLAN_MIN_DAYS}
                  max={PLAN_MAX_DAYS}
                  placeholder="45"
                  value={custom}
                  onChange={(e) => pickCustom(e.target.value)}
                  aria-label={`Số ngày tự chọn, từ ${PLAN_MIN_DAYS} đến ${PLAN_MAX_DAYS}`}
                />
                <strong>ngày</strong>
              </span>
              <span className="plan-preset-label">Tự chọn</span>
              <span className="small muted">
                {PLAN_MIN_DAYS}–{PLAN_MAX_DAYS} ngày
              </span>
            </label>
          </div>
        </fieldset>

        <section className="card plan-advice" aria-live="polite" aria-labelledby="plan-advice-title">
          <div className="plan-advice-head">
            <h2 id="plan-advice-title">{days} ngày: mỗi ngày học khoảng</h2>
            <span className={`tag plan-tone-${intensity.tone}`}>{intensity.label}</span>
          </div>
          <ul className="plan-daily">
            <li>
              <strong>{summary.words}</strong>
              <span>từ vựng</span>
            </li>
            {summary.kanji > 0 && (
              <li>
                <strong>{summary.kanji}</strong>
                <span>chữ Hán</span>
              </li>
            )}
            <li>
              <strong>~{summary.minutes}</strong>
              <span>phút</span>
            </li>
          </ul>
          <p className="plan-advice-text">{intensity.advice}</p>

          <h3 className="plan-preview-title">Tuần đầu tiên</h3>
          <ol className="plan-preview">
            {plan.slice(0, 7).map((d) => (
              <li key={d.day} className={d.kind === 'study' ? '' : 'is-review'}>
                <span className="plan-preview-day">Ngày {d.day}</span>
                <span>{dayItems(d).join(' · ')}</span>
              </li>
            ))}
          </ol>
        </section>

        {basic && (
          <p className="notice">
            Chưa thuộc hiragana, katakana? Học <Link to={hubRoute(basic.id, 'co-ban')}>chặng Cơ bản</Link> trước, khoảng 1–2 tuần.
          </p>
        )}

        <div className="plan-start">
          {existing ? (
            <span className="small muted">
              {isCurrent ? 'Đang học' : 'Đã lưu'}: xong {existing.done.length}/{existing.days} ngày · {formatDate(existing.start)} →{' '}
              {formatDate(addDays(existing.start, existing.days - 1))}
            </span>
          ) : (
            <>
              <label className="plan-date">
                <span>Bắt đầu từ</span>
                <input type="date" value={start} onChange={(e) => setStart(e.target.value || todayISO())} required />
              </label>
              <span className="small muted">Xong vào {formatDate(addDays(start, days - 1))}</span>
            </>
          )}
          <div className="plan-start-actions">
            {current && (
              <button type="button" className="btn" onClick={onDone}>
                Huỷ
              </button>
            )}
            {existing && (
              <button type="button" className="btn" onClick={restart}>
                Làm lại từ đầu
              </button>
            )}
            <button type="submit" className="btn btn-primary btn-3d">
              {!existing ? `Bắt đầu lộ trình ${days} ngày →` : isCurrent ? 'Học tiếp lộ trình đang học →' : `Học tiếp lộ trình ${days} ngày →`}
            </button>
          </div>
        </div>
      </form>
    </>
  );
}

// ─── Bảng các ngày ─────────────────────────────────────────────────────────

function PlanOverview({ level, plan, onEdit }: { level: Level; plan: Plan; onEdit: () => void }) {
  const days = useMemo(() => buildPlan(level, plan.days), [level, plan.days]);
  const summary = summarize(days);
  const today = calendarDay(plan);
  const next = nextDay(plan);
  const weeks = Array.from({ length: Math.ceil(days.length / 7) }, (_, i) => days.slice(i * 7, i * 7 + 7));

  function remove() {
    const next = plan.saved[0];
    const msg = next
      ? `Xoá lộ trình ${plan.days} ngày này? Lộ trình ${next.days} ngày đã lưu sẽ thành lộ trình đang học. Các từ, chữ Hán đã thuộc vẫn giữ nguyên.`
      : 'Xoá lộ trình này? Các từ, chữ Hán đã thuộc vẫn giữ nguyên.';
    if (window.confirm(msg)) deletePlan(level.id);
  }

  return (
    <>
      <PlanCrumb level={level}>Lộ trình {plan.days} ngày</PlanCrumb>

      <header className="page-head">
        <span className="set-icon big" aria-hidden="true">
          🗓️
        </span>
        <div className="page-head-text">
          <h1>
            Lộ trình {level.label} · {plan.days} ngày
          </h1>
          <p className="muted">
            {formatDate(plan.start)} → {formatDate(dateOf(plan, plan.days))} · ~{summary.minutes} phút mỗi ngày
          </p>
          <div className="page-head-stats">
            <span>
              Đã xong {plan.done.length}/{plan.days} ngày
            </span>
            <ProgressBar value={plan.done.length} max={plan.days} label="Số ngày đã xong" />
          </div>
        </div>
      </header>

      <TodayCard level={level} plan={plan} days={days} today={today} next={next} />

      <section aria-labelledby="plan-days-title" className="plan-calendar">
        <div className="plan-calendar-head">
          <h2 id="plan-days-title" className="group-title">
            Các ngày
          </h2>
          <span className="plan-legend small muted">✓ đã xong · 🔁 ôn tập · 🏁 tổng ôn · 🔒 chưa mở</span>
        </div>
        {weeks.map((week, i) => (
          <div key={i} className="plan-week">
            <span className="plan-week-label">Tuần {i + 1}</span>
            <ol className="plan-days">
              {week.map((d) => (
                <DayTile
                  key={d.day}
                  level={level}
                  plan={plan}
                  d={d}
                  today={d.day === today}
                  next={d.day === next}
                  locked={!dayUnlocked(plan, d.day)}
                />
              ))}
            </ol>
          </div>
        ))}
      </section>

      {plan.saved.length > 0 && <SavedPlans level={level} plan={plan} />}

      <div className="plan-actions">
        <button type="button" className="btn" onClick={onEdit}>
          Chọn lại lộ trình
        </button>
        <button type="button" className="link-btn" onClick={remove}>
          Xoá lộ trình
        </button>
      </div>
    </>
  );
}

/** Các lộ trình đã lập trước đó của cấp: tiến độ giữ nguyên, chuyển sang để học tiếp. */
function SavedPlans({ level, plan }: { level: Level; plan: Plan }) {
  function remove(r: PlanRun) {
    if (window.confirm(`Xoá lộ trình ${r.days} ngày đã lưu (đã xong ${r.done.length}/${r.days} ngày)? Các từ, chữ Hán đã thuộc vẫn giữ nguyên.`))
      removeSavedPlan(level.id, r.createdAt);
  }

  return (
    <section className="plan-saved" aria-labelledby="plan-saved-title">
      <h2 id="plan-saved-title" className="group-title">
        Lộ trình đã lưu
      </h2>
      <p className="small muted">Tiến độ của các lộ trình bạn lập trước đó vẫn giữ nguyên. Chuyển sang để học tiếp đúng chỗ đã dừng.</p>
      <ul className="plan-saved-list">
        {plan.saved.map((r) => (
          <li key={r.createdAt} className="card plan-saved-item">
            <div className="plan-saved-text">
              <strong>Lộ trình {r.days} ngày</strong>
              <span className="small muted">
                Đã xong {r.done.length}/{r.days} ngày · {formatDate(r.start)} → {formatDate(addDays(r.start, r.days - 1))}
              </span>
              <ProgressBar value={r.done.length} max={r.days} label={`Số ngày đã xong của lộ trình ${r.days} ngày`} />
            </div>
            <div className="plan-saved-actions">
              <button type="button" className="btn" onClick={() => switchPlan(level.id, r.createdAt)}>
                Học tiếp
              </button>
              <button type="button" className="link-btn" onClick={() => remove(r)}>
                Xoá
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function TodayCard({ level, plan, days, today, next }: { level: Level; plan: Plan; days: DayPlan[]; today: number; next?: number }) {
  if (next === undefined) {
    return (
      <section className="card plan-today is-finished">
        <div className="plan-today-main">
          <span className="stop-step">Hoàn thành</span>
          <h2>🎉 Bạn đã học xong lộ trình {level.label}!</h2>
          <p className="muted">Trước kỳ thi, hãy ôn lại các từ còn chưa thuộc và làm lại trắc nghiệm ngữ pháp.</p>
        </div>
        <Link to={{ page: 'vocab', level: level.id, slug: UNKNOWN_SLUG, mode: 'danh-sach' }} className="btn btn-primary">
          📝 Ôn từ chưa thuộc
        </Link>
      </section>
    );
  }

  const d = days[next - 1];
  const scheduled = Math.min(today, plan.days);
  const behind = scheduled - next;

  function catchUp() {
    const end = formatDate(addDays(todayISO(), plan.days - next!));
    if (window.confirm(`Dời lịch để ngày ${next} là hôm nay? Lộ trình sẽ xong vào ${end}.`)) reschedule(level.id, next!);
  }

  let status: ReactNode = `Hôm nay, ${formatDate(todayISO())}`;
  if (today < 1) status = `Lộ trình bắt đầu ${formatDate(plan.start)}, bạn có thể học trước.`;
  else if (behind > 0)
    status = (
      <>
        Theo lịch hôm nay là ngày {scheduled}, bạn đang chậm {behind} ngày.{' '}
        <button type="button" className="link-btn" onClick={catchUp}>
          Dời lịch
        </button>
      </>
    );
  else if (behind < 0) status = `Bạn đang đi trước lịch ${-behind} ngày 👏`;

  return (
    <section className="card plan-today" aria-labelledby="plan-today-title">
      <div className="plan-today-main">
        <span className="stop-step">{behind === 0 && today >= 1 ? 'Hôm nay' : 'Học tiếp'}</span>
        <h2 id="plan-today-title">
          Ngày {next} <span className="muted">/ {plan.days}</span>
          {d.kind !== 'study' && <span className="tag">{d.kind === 'final' ? 'Tổng ôn' : 'Ôn tập'}</span>}
        </h2>
        <ul className="plan-items">
          {needsEntryTest(plan, days, next) && <li>Kiểm tra ôn ngày {next - 1}</li>}
          {dayItems(d).map((x, i) => (
            <li key={i}>{x}</li>
          ))}
          <li>~{d.minutes} phút</li>
        </ul>
        <p className={`small ${behind > 0 ? 'plan-behind' : 'muted'}`}>{status}</p>
      </div>
      <Link to={{ page: 'plan', level: level.id, day: next }} className="btn btn-primary btn-3d">
        Học ngày {next} →
      </Link>
    </section>
  );
}

function DayTile({ level, plan, d, today, next, locked }: { level: Level; plan: Plan; d: DayPlan; today: boolean; next: boolean; locked: boolean }) {
  const done = plan.done.includes(d.day);
  const date = dateOf(plan, d.day);
  const cls = [
    'plan-day',
    d.kind === 'study' ? '' : `is-${d.kind}`,
    done ? 'is-done' : '',
    today ? 'is-today' : '',
    next ? 'is-next' : '',
    locked ? 'is-locked' : '',
  ]
    .filter(Boolean)
    .join(' ');
  const info = `Ngày ${d.day}, ${formatDate(date)}: ${dayItems(d).join(', ')}${done ? ' (đã xong)' : ''}${today ? ' (hôm nay)' : ''}${
    locked ? ' (chưa mở: học xong các ngày trước)' : ''
  }`;
  const content = (
    <>
      <span className="plan-day-no">{d.day}</span>
      <span className="plan-day-date">{formatDate(date, false)}</span>
      <span className="plan-day-mark" aria-hidden="true">
        {done ? '✓' : locked ? '🔒' : d.kind === 'final' ? '🏁' : d.kind === 'review' ? '🔁' : ''}
      </span>
    </>
  );
  return (
    <li>
      {locked ? (
        <span className={cls} title={info} aria-label={info} aria-disabled="true">
          {content}
        </span>
      ) : (
        <Link to={{ page: 'plan', level: level.id, day: d.day }} className={cls} title={info} aria-label={info}>
          {content}
        </Link>
      )}
    </li>
  );
}

/** Ngày chưa mở (mở thẳng bằng đường dẫn): chỉ đường về ngày đang học. */
function PlanLocked({ level, plan, day }: { level: Level; plan: Plan; day: number }) {
  const next = nextDay(plan) ?? 1;
  return (
    <>
      <PlanCrumb level={level} plan={plan}>
        Ngày {day}
      </PlanCrumb>
      <section className="empty plan-locked">
        <p className="big-symbol" aria-hidden="true">
          🔒
        </p>
        <h1>Ngày {day} chưa mở</h1>
        <p>
          Lộ trình học lần lượt từng ngày: hoàn thành ngày {next} trước, các ngày sau sẽ lần lượt mở. Đầu mỗi ngày có bài kiểm tra ngắn ôn lại ngày
          hôm trước.
        </p>
        <Link to={{ page: 'plan', level: level.id, day: next }} className="btn btn-primary btn-3d">
          Học ngày {next} →
        </Link>
      </section>
    </>
  );
}

// ─── Một ngày ───────────────────────────────────────────────────────────────

const partLabels: Record<PlanPart, string> = { 'tu-vung': 'Từ vựng', 'chu-han': 'Chữ Hán', 'ngu-phap': 'Ngữ pháp' };

function PlanDay({ level, plan, day, part, mode }: { level: Level; plan: Plan; day: number; part?: PlanPart; mode: VocabMode }) {
  const progress = useProgress();
  const all = useMemo(() => buildPlan(level, plan.days), [level, plan.days]);
  const d = all[day - 1];
  const review = d.kind !== 'study';
  // Vào ngày mới: làm bài kiểm tra ôn ngày hôm trước rồi mới mở nội dung. Làm xong vẫn xem kết quả tới khi bấm vào học.
  const needTest = needsEntryTest(plan, all, day);
  const [viewingResult, setViewingResult] = useState(false);
  const testing = needTest || viewingResult;
  const next = nextDay(plan);
  // Ngày ôn chỉ gồm những gì chưa thuộc, chốt lúc mở trang để từ vừa thuộc không biến mất giữa lúc học.
  const [words] = useState(() => (review ? d.words.filter((w) => !progress.known[w.id]) : d.words));
  const [kanji] = useState(() => (review ? d.kanji.filter((k) => !progress.known[k.id]) : d.kanji));
  const setOfWord = useMemo(() => new Map(level.vocabSets.flatMap((s) => s.words.map((w) => [w.id, s] as const))), [level]);
  const vocabSet = useMemo<VocabSet>(
    () => ({
      slug: `lo-trinh-${day}`,
      title: `Ngày ${day}`,
      titleJp: '',
      description: '',
      icon: '🗓️',
      part: 'tu-loai',
      // Chỉ toàn bảng số đếm, thời gian thì chỉ luyện cách đọc, như ở trang của bảng.
      readingOnly: words.length > 0 && words.every((w) => setOfWord.get(w.id)?.readingOnly),
      words,
    }),
    [day, words, setOfWord],
  );
  const kanjiSet = useMemo<KanjiSet>(() => ({ slug: `lo-trinh-${day}`, title: `Ngày ${day}`, kanji }), [day, kanji]);

  const counts: Record<PlanPart, number> = { 'tu-vung': words.length, 'chu-han': kanji.length, 'ngu-phap': d.grammar.length + d.analyses.length };
  const parts = (Object.keys(counts) as PlanPart[]).filter((p) => counts[p] > 0);
  const active = part && parts.includes(part) ? part : parts[0];
  const done = plan.done.includes(day);
  const knownWords = countKnown(
    progress,
    words.map((w) => w.id),
  );
  const knownKanji = countKnown(
    progress,
    kanji.map((k) => k.id),
  );
  const title = d.kind === 'final' ? 'Tổng ôn' : review ? `Ôn tập ${rangeLabel(d.covers)}` : `Ngày ${day}`;
  const ids = [...words.map((w) => w.id), ...kanji.map((k) => k.id)];
  const stillUnknown = countUnknown(progress, ids);
  // Chỉ hoàn thành được khi đã học qua hết: mọi từ, chữ Hán đã đánh dấu, mọi bài ngữ pháp đã làm trắc nghiệm.
  const check = dayChecklist(level.id, words, kanji, d.grammar, progress);

  return (
    <>
      <PlanCrumb level={level} plan={plan}>
        Ngày {day}
      </PlanCrumb>

      <header className="page-head">
        <span className={`plan-day-badge ${review ? 'is-review' : ''}`} aria-hidden="true">
          <small>Ngày</small>
          <strong>{day}</strong>
        </span>
        <div className="page-head-text">
          <h1>
            {title} <span className="muted plan-of">/ {plan.days}</span>
          </h1>
          <p className="muted">
            {formatDate(dateOf(plan, day))} · ~{d.minutes} phút
            {review && ' · chỉ gồm từ và chữ Hán bạn chưa thuộc'}
          </p>
          {words.length + kanji.length > 0 && (
            <div className="page-head-stats">
              <span>
                Đã thuộc {knownWords}/{words.length} từ
                {kanji.length > 0 && ` · ${knownKanji}/${kanji.length} chữ Hán`}
              </span>
              <ProgressBar value={knownWords + knownKanji} max={words.length + kanji.length} label="Đã thuộc" />
            </div>
          )}
        </div>
      </header>

      {testing && (
        <EntryTestCard
          level={level}
          prev={all[day - 2]}
          day={day}
          onComplete={() => setViewingResult(true)}
          onContinue={() => setViewingResult(false)}
        />
      )}

      {!testing && parts.length > 0 && (
        <TabBar active={active ?? ''} label="Phần học">
          {parts.map((p, i) => (
            <Link
              key={p}
              to={{ page: 'plan', level: level.id, day, part: p }}
              className={active === p ? 'tab active' : 'tab'}
              aria-current={active === p ? 'page' : undefined}
              replace
              keepScroll
            >
              {i + 1}. {partLabels[p]} <span className="tab-count">{counts[p]}</span>
            </Link>
          ))}
        </TabBar>
      )}

      {!testing && active === undefined && (
        <div className="empty">
          <p className="big-symbol">🎉</p>
          <p>Bạn đã thuộc hết từ và chữ Hán của {d.kind === 'final' ? 'lộ trình' : rangeLabel(d.covers)}. Đánh dấu xong ngày này để đi tiếp.</p>
        </div>
      )}

      {!testing && (active === 'tu-vung' || active === 'chu-han') && (
        <>
          <div className="segmented plan-modes" role="group" aria-label="Cách học">
            {vocabModes.map((m) => (
              <Link
                key={m.id}
                to={{ page: 'plan', level: level.id, day, part: active, mode: m.id }}
                className={mode === m.id ? 'active' : ''}
                aria-current={mode === m.id ? 'page' : undefined}
                replace
                keepScroll
              >
                {m.label}
              </Link>
            ))}
          </div>
          <VoiceNotice />
        </>
      )}

      {!testing && active === 'tu-vung' && mode === 'danh-sach' && (
        <WordList
          words={words}
          sessionKey={`${level.id}-lo-trinh-${plan.days}-${day}`}
          extra={(w) => {
            const s = setOfWord.get(w.id);
            return s ? (
              <Link to={{ page: 'vocab', level: level.id, slug: s.slug, mode: 'danh-sach' }} className="small">
                {s.icon} {s.title}
              </Link>
            ) : null;
          }}
        />
      )}
      {!testing && active === 'tu-vung' && mode === 'flashcard' && <SetFlashcards set={vocabSet} />}
      {!testing && active === 'tu-vung' && mode === 'trac-nghiem' && <VocabQuiz level={level} set={vocabSet} saveScore={false} />}

      {!testing && active === 'chu-han' && mode === 'danh-sach' && (
        <KanjiList level={level} kanji={kanji} sessionKey={`${level.id}-lo-trinh-${plan.days}-${day}-kj`} />
      )}
      {!testing && active === 'chu-han' && mode === 'flashcard' && <KanjiFlashcards set={kanjiSet} />}
      {!testing && active === 'chu-han' && mode === 'trac-nghiem' && <KanjiQuiz level={level} set={kanjiSet} saveScore={false} />}

      {!testing && active === 'ngu-phap' && <DayLessons level={level} d={d} />}

      {!testing && (
        <section className={`card plan-done ${done ? 'is-done' : ''}`} aria-live="polite">
          {done ? (
            <>
              <div>
                <strong>✓ Đã xong ngày {day}</strong>{' '}
                <button type="button" className="link-btn" onClick={() => setDayDone(level.id, day, false)}>
                  Bỏ đánh dấu
                </button>
                {stillUnknown > 0 && <p className="small muted">Còn {stillUnknown} mục chưa thuộc, sẽ có trong ngày ôn.</p>}
              </div>
              {day < plan.days && dayUnlocked(plan, day + 1) ? (
                <Link to={{ page: 'plan', level: level.id, day: day + 1 }} className="btn btn-primary">
                  Sang ngày {day + 1} →
                </Link>
              ) : next !== undefined ? (
                // Còn ngày trước chưa xong: phải học ngày đó trước.
                <Link to={{ page: 'plan', level: level.id, day: next }} className="btn btn-primary">
                  Học ngày {next} còn dở →
                </Link>
              ) : (
                <Link to={{ page: 'plan', level: level.id }} className="btn btn-primary">
                  🎉 Xem lộ trình
                </Link>
              )}
            </>
          ) : (
            <>
              <div className="plan-done-main">
                <strong>{check.ready ? `Đã học qua hết ngày ${day}` : `Học xong ngày ${day} mới chuyển được sang ngày sau`}</strong>
                <ul className="plan-checklist">
                  {words.length > 0 && (
                    <ChecklistItem ok={check.wordsLeft === 0}>
                      <Link to={{ page: 'plan', level: level.id, day, part: 'tu-vung' }} replace>
                        Từ vựng
                      </Link>
                      : đã học {words.length - check.wordsLeft}/{words.length} từ
                    </ChecklistItem>
                  )}
                  {kanji.length > 0 && (
                    <ChecklistItem ok={check.kanjiLeft === 0}>
                      <Link to={{ page: 'plan', level: level.id, day, part: 'chu-han' }} replace>
                        Chữ Hán
                      </Link>
                      : đã học {kanji.length - check.kanjiLeft}/{kanji.length} chữ
                    </ChecklistItem>
                  )}
                  {check.grammar.map(({ section, done: quizDone }) => (
                    <ChecklistItem key={section.id} ok={quizDone}>
                      Trắc nghiệm ngữ pháp <Link to={{ page: 'grammar', level: level.id, id: section.id }}>{section.title}</Link>
                    </ChecklistItem>
                  ))}
                </ul>
                <p className="small muted">
                  {check.wordsLeft + check.kanjiLeft > 0
                    ? 'Một từ, chữ Hán tính là đã học khi bạn tự đánh giá nó: bấm Đã thuộc / Chưa thuộc ở Danh sách, chọn Đã nhớ / Chưa nhớ ở Flashcard, hoặc tự điền. Mục chưa thuộc sẽ được ôn lại ở ngày ôn.'
                    : stillUnknown > 0
                      ? `Còn ${stillUnknown} mục chưa thuộc, sẽ được ôn lại ở ngày ôn.`
                      : 'Đánh dấu để lộ trình chuyển sang ngày tiếp theo.'}
                </p>
              </div>
              <button type="button" className="btn btn-primary" onClick={() => setDayDone(level.id, day, true)} disabled={!check.ready}>
                ✓ Hoàn thành ngày {day}
              </button>
            </>
          )}
        </section>
      )}

      <nav className="pager" aria-label="Chuyển ngày">
        {day > 1 ? (
          <Link to={{ page: 'plan', level: level.id, day: day - 1 }} className="card pager-link">
            <span className="muted small">← Ngày trước</span>
            <strong>Ngày {day - 1}</strong>
          </Link>
        ) : (
          <span />
        )}
        {day < plan.days && dayUnlocked(plan, day + 1) ? (
          <Link to={{ page: 'plan', level: level.id, day: day + 1 }} className="card pager-link right">
            <span className="muted small">Ngày sau →</span>
            <strong>Ngày {day + 1}</strong>
          </Link>
        ) : day < plan.days ? (
          <span className="card pager-link right is-locked" aria-disabled="true">
            <span className="muted small">🔒 Ngày sau</span>
            <strong>Ngày {day + 1}</strong>
            <span className="small muted">Hoàn thành ngày {next ?? day} để mở</span>
          </span>
        ) : (
          <span />
        )}
      </nav>
    </>
  );
}

function ChecklistItem({ ok, children }: { ok: boolean; children: ReactNode }) {
  return (
    <li className={ok ? 'is-ok' : ''}>
      <span className="plan-check-mark" aria-label={ok ? 'Đã xong' : 'Chưa xong'}>
        {ok ? '✓' : '○'}
      </span>
      <span>{children}</span>
    </li>
  );
}

/** Bài kiểm tra đầu ngày `day`: ôn ngày hôm trước; câu sai thì từ, chữ Hán đó thành Chưa thuộc. */
function EntryTestCard({
  level,
  prev,
  day,
  onComplete,
  onContinue,
}: {
  level: Level;
  prev: DayPlan;
  day: number;
  onComplete: () => void;
  onContinue: () => void;
}) {
  const [run, setRun] = useState(() => ({ id: 1, full: true, ...buildEntryTest(level, prev) }));
  const parts = [prev.words.length > 0 && 'từ vựng', prev.kanji.length > 0 && 'chữ Hán', prev.grammar.length > 0 && 'ngữ pháp'].filter(Boolean);
  const prevLabel = prev.kind === 'study' ? `ngày ${prev.day}` : `ngày ôn ${prev.day} (${rangeLabel(prev.covers)})`;

  function answered(key: string, correct: boolean) {
    const id = run.marks[key];
    if (correct || !id) return;
    setMark(id, 'unknown');
    const w = prev.words.find((x) => x.id === id);
    if (w) noteIfAuto(w);
  }

  function complete(correct: number, total: number) {
    if (!run.full) return;
    recordDayTest(level.id, day, total ? (correct / total) * 100 : 100);
    onComplete();
  }

  function restart(keys: string[] | null) {
    setRun((r) =>
      keys
        ? { ...r, id: r.id + 1, full: false, questions: r.questions.filter((q) => keys.includes(q.key)) }
        : { id: r.id + 1, full: true, ...buildEntryTest(level, prev) },
    );
  }

  return (
    <section className="card plan-test" aria-labelledby="plan-test-title">
      <div className="quiz-head">
        <strong id="plan-test-title">📝 Kiểm tra đầu ngày: ôn lại {prevLabel}</strong>
      </div>
      {run.id === 1 && (
        <p className="small muted plan-test-intro">
          Trước khi học ngày {day}, làm {run.questions.length} câu ôn lại {parts.join(', ')} của {prevLabel}. Làm xong là mở bài ngày {day}; từ nào
          trả lời sai sẽ được đánh dấu <strong>Chưa thuộc</strong> để ôn lại sau.
        </p>
      )}
      <ChoiceQuiz
        key={run.id}
        questions={run.questions}
        onAnswer={answered}
        onComplete={complete}
        onRestart={restart}
        resultAction={
          <button type="button" className="btn btn-primary" onClick={onContinue}>
            Vào học ngày {day} →
          </button>
        }
      />
    </section>
  );
}

/** Bài ngữ pháp, bài phân tích của ngày (ngày ôn: của cả tuần, để làm lại bài tập). */
function DayLessons({ level, d }: { level: Level; d: DayPlan }) {
  const progress = useProgress();
  return (
    <ol className="lesson-list plan-lessons">
      {d.grammar.map((s) => {
        const best = progress.best[scoreKey(level.id, 'np', s.id)];
        return (
          <li key={s.id}>
            <Link to={{ page: 'grammar', level: level.id, id: s.id }} className="card lesson-card">
              <span className="lesson-no jp">{s.tag}</span>
              <div className="lesson-info">
                <strong>{s.title}</strong>
                <div className="muted small">
                  Ngữ pháp · {s.patterns.length > 0 ? `${s.patterns.length} mẫu` : 'Lý thuyết'}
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
      {d.analyses.map((a) => (
        <li key={a.id}>
          <Link to={{ page: 'analysis', level: level.id, id: a.id }} className="card lesson-card">
            <span className="lesson-no">{a.no}</span>
            <div className="lesson-info">
              <strong className="jp-mixed">
                <RichText text={a.title} />
              </strong>
              <div className="muted small">Phân tích chuyên sâu</div>
            </div>
          </Link>
        </li>
      ))}
    </ol>
  );
}
