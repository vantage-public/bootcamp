/** A small pie: how much of a list is done. */
export function ProgressPie({ done, total, size = 18 }: { done: number; total: number; size?: number }) {
  const r = 8;
  const frac = total > 0 ? Math.min(1, done / total) : 0;
  const angle = frac * 2 * Math.PI;
  const x = 10 + r * Math.sin(angle);
  const y = 10 - r * Math.cos(angle);
  const large = frac > 0.5 ? 1 : 0;
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" className="shrink-0" role="img" aria-label={`${done} of ${total} done`}>
      <circle cx="10" cy="10" r={r} fill="none" stroke="var(--success)" strokeWidth="1.6" />
      {frac >= 1 ? (
        <circle cx="10" cy="10" r={r} fill="var(--success)" />
      ) : frac > 0 ? (
        <path d={`M10 10 L10 ${10 - r} A${r} ${r} 0 ${large} 1 ${x} ${y} Z`} fill="var(--success)" />
      ) : null}
    </svg>
  );
}
