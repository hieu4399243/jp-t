import { useMemo, useState } from 'react';
import { Breadcrumb } from '../components/Breadcrumb';
import { Link } from '../components/Link';
import { ProgressBar } from '../components/ProgressBar';
import { TabBar } from '../components/TabBar';
import { VoiceNotice } from '../components/VoiceNotice';
import { WordList } from '../components/WordList';
import { ownSets } from '../data/level';
import type { Level, VocabPart, VocabSet, Word } from '../data/types';
import { countKnown, useProgress } from '../lib/progress';
import { hubRoute, UNKNOWN_SLUG, type VocabMode } from '../lib/router';
import { SetFlashcards, VocabQuiz, vocabModes } from './VocabSetPage';

/** Nhóm để lọc: mỗi bộ từ là một nhóm, riêng các bảng số đếm và bảng thời gian gom thành một nhóm. */
interface Group {
  id: string;
  label: string;
  sets: VocabSet[];
  words: Word[];
}

const tableGroups: Partial<Record<VocabPart, string>> = { 'so-dem': '🔢 Số đếm', 'thoi-gian': '📅 Thời gian' };
/** Thứ tự như trên trang Từ vựng: Phần 1 (số đếm, thời gian, chủ đề) rồi Phần 2 (từ loại). */
const partOrder: VocabPart[] = ['co-ban', 'bai-hoc', 'trong-tam', 'so-dem', 'thoi-gian', 'chu-de', 'tu-loai'];

function groupsOf(level: Level, ids: Set<string>): Group[] {
  const groups: Group[] = [];
  const sets = [...ownSets(level)].sort((a, b) => partOrder.indexOf(a.part) - partOrder.indexOf(b.part));
  for (const set of sets) {
    const words = set.words.filter((w) => ids.has(w.id));
    if (words.length === 0) continue;
    const table = tableGroups[set.part];
    const id = table ? set.part : set.slug;
    const g = groups.find((x) => x.id === id);
    if (g) {
      g.sets.push(set);
      g.words.push(...words);
    } else groups.push({ id, label: table ?? `${set.icon} ${set.title}`, sets: [set], words });
  }
  return groups;
}

/** Trang gom các từ người học đã đánh dấu "chưa thuộc" trong một cấp, học bằng danh sách, flashcard hoặc trắc nghiệm. */
export function UnknownWordsPage({ level, mode }: { level: Level; mode: VocabMode }) {
  const progress = useProgress();
  // Chốt danh sách lúc mở trang: từ vừa đánh dấu đã thuộc vẫn nằm lại tới lần mở sau, để không biến mất giữa lúc học.
  const [ids] = useState(() => new Set(level.words.filter((w) => progress.unknown[w.id]).map((w) => w.id)));
  const [groupId, setGroupId] = useState('all');
  const groups = useMemo(() => groupsOf(level, ids), [level, ids]);
  const group = groups.find((g) => g.id === groupId);
  const setOfWord = useMemo(() => new Map(ownSets(level).flatMap((s) => s.words.map((w) => [w.id, s] as const))), [level]);

  // Bộ từ ghép tạm để dùng chung danh sách, flashcard, trắc nghiệm với trang bộ từ.
  const set = useMemo<VocabSet>(
    () => ({
      slug: UNKNOWN_SLUG,
      title: 'Từ chưa thuộc',
      titleJp: 'まだ覚えていない単語',
      description: '',
      icon: '📝',
      part: 'tu-loai',
      // Chỉ còn bảng số đếm thì chỉ luyện cách đọc, như ở trang của bảng.
      readingOnly: group ? group.sets.every((s) => s.readingOnly) : false,
      words: group ? group.words : groups.flatMap((g) => g.words),
    }),
    [group, groups],
  );

  const total = ids.size;
  const learned = countKnown(progress, [...ids]);

  return (
    <>
      <Breadcrumb level={level} tab="tu-vung">
        Từ chưa thuộc
      </Breadcrumb>

      <header className="page-head">
        <span className="set-icon big" aria-hidden="true">
          📝
        </span>
        <div className="page-head-text">
          <h1>
            Từ chưa thuộc <span className="jp muted">{set.titleJp}</span>
          </h1>
          <p className="muted">
            Những từ {level.label} bạn đã đánh dấu <strong>Chưa thuộc</strong> (ở danh sách từ) hoặc <strong>Chưa nhớ</strong> (ở flashcard), gom từ
            tất cả các bộ. Từ nào bạn đánh dấu đã thuộc sẽ được bỏ khỏi danh sách ở lần mở sau.
          </p>
          {total > 0 && (
            <div className="page-head-stats">
              <span>
                {total} từ chưa thuộc · Vừa thuộc thêm {learned}
              </span>
              <ProgressBar value={learned} max={total} label="Vừa thuộc thêm" />
            </div>
          )}
        </div>
      </header>

      {total === 0 ? (
        <div className="empty">
          <p className="big-symbol">📝</p>
          <p>
            Chưa có từ nào được đánh dấu chưa thuộc. Khi học một bộ từ, bấm <strong>Chưa thuộc</strong> cạnh từ trong danh sách, hoặc{' '}
            <strong>Chưa nhớ</strong> ở flashcard, từ đó sẽ hiện ở đây.
          </p>
          <Link to={hubRoute(level.id, 'tu-vung')} className="btn">
            ← Về trang Từ vựng
          </Link>
        </div>
      ) : (
        <>
          <TabBar active={mode} label="Chế độ học">
            {vocabModes.map((m) => (
              <Link
                key={m.id}
                to={{ page: 'vocab', level: level.id, slug: UNKNOWN_SLUG, mode: m.id }}
                className={mode === m.id ? 'tab active' : 'tab'}
                aria-current={mode === m.id ? 'page' : undefined}
                replace
                keepScroll
              >
                {m.label}
              </Link>
            ))}
          </TabBar>

          {groups.length > 1 && (
            <div className="chips group-filter" role="group" aria-label="Lọc theo bộ">
              <button type="button" className={`chip ${group ? '' : 'active'}`} onClick={() => setGroupId('all')} aria-pressed={!group}>
                Tất cả <span className="chip-count">{total}</span>
              </button>
              {groups.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  className={`chip ${group === g ? 'active' : ''}`}
                  onClick={() => setGroupId(g.id)}
                  aria-pressed={group === g}
                >
                  {g.label} <span className="chip-count">{g.words.length}</span>
                </button>
              ))}
            </div>
          )}

          <VoiceNotice />

          {mode === 'danh-sach' && (
            <WordList
              words={set.words}
              sessionKey={`${level.id}-chua-thuoc-${groupId}`}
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
          {mode === 'flashcard' && <SetFlashcards set={set} />}
          {mode === 'trac-nghiem' && <VocabQuiz key={groupId} level={level} set={set} saveScore={false} />}
        </>
      )}
    </>
  );
}
