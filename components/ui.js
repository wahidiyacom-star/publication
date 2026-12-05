import { STATUS, PAYMENT, DEADLINE, bn } from '@/lib/constants';

export function Badge({ tone = 'gray', children }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

export function StatusBadge({ value }) {
  const s = STATUS[value];
  return s ? <Badge tone={s.tone}>{s.label}</Badge> : null;
}

export function PaymentBadge({ value }) {
  const p = PAYMENT[value];
  return p ? <Badge tone={p.tone}>{p.label}</Badge> : null;
}

export function DeadlineBadge({ value }) {
  const d = DEADLINE[value];
  return d ? <Badge tone={d.tone}>{d.label}</Badge> : <span className="muted">—</span>;
}

export function Progress({ done, total }) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <div className="progress" title={`${done}/${total}`}>
      <div className="progress-bar" style={{ width: `${pct}%` }} />
      <span>{bn(pct)}%</span>
    </div>
  );
}

export function Stat({ label, value, tone }) {
  return (
    <div className={`stat ${tone ? 'stat-' + tone : ''}`}>
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
    </div>
  );
}

export function Empty({ children }) {
  return <p className="empty">{children}</p>;
}
