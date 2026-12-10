import { useMemo } from 'react';
import type { Level } from '../data/types';
import { buildPlan, dayItems, nextDay, usePlan } from '../lib/plan';
import { Link } from './Link';

/** Lối vào lộ trình học ở trang cấp độ: chưa lập thì mời tư vấn, đã lập thì dẫn tới ngày cần học. */
export function PlanCallout({ level }: { level: Level }) {
  const plan = usePlan(level.id);
  const total = plan?.days;
  const days = useMemo(() => (total ? buildPlan(level, total) : null), [level, total]);

  if (!plan || !days) {
    return (
      <Link to={{ page: 'plan', level: level.id }} className="plan-callout">
        <span className="plan-callout-icon" aria-hidden="true">
          🗓️
        </span>
        <span className="plan-callout-text">
          <strong>Tư vấn lộ trình {level.label}</strong>
          <span>Chọn học xong trong 30, 60 hay 90 ngày, xem mỗi ngày cần học bao nhiêu</span>
        </span>
        <span className="plan-callout-go" aria-hidden="true">
          →
        </span>
      </Link>
    );
  }

  const next = nextDay(plan);
  if (next === undefined) {
    return (
      <Link to={{ page: 'plan', level: level.id }} className="plan-callout is-active">
        <span className="plan-callout-icon" aria-hidden="true">
          🎉
        </span>
        <span className="plan-callout-text">
          <strong>Đã xong lộ trình {level.label}</strong>
          <span>Ôn lại từ chưa thuộc trước kỳ thi</span>
        </span>
        <span className="plan-callout-go" aria-hidden="true">
          →
        </span>
      </Link>
    );
  }

  return (
    <Link to={{ page: 'plan', level: level.id, day: next }} className="plan-callout is-active">
      <span className="plan-callout-icon" aria-hidden="true">
        📅
      </span>
      <span className="plan-callout-text">
        <strong>
          Lộ trình {level.label} · Ngày {next}/{plan.days}
        </strong>
        <span>{dayItems(days[next - 1]).join(' · ')}</span>
      </span>
      <span className="plan-callout-go">Học →</span>
    </Link>
  );
}
