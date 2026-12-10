/**
 * Мини-тенденция в плочка от „Табло“: само формата на движението през периода —
 * числата по дни са в таблицата „По дни“. Диапазонът е min–max на серията;
 * дни без стойност (процент без знаменател) просто се прескачат.
 */
export function Sparkline({ points }: { points: (number | null)[] }) {
  const W = 100;
  const H = 26;
  const vals = points.filter((v): v is number => v !== null && Number.isFinite(v));
  if (vals.length < 2 || points.length < 2) return null;
  const min = Math.min(...vals);
  const span = Math.max(...vals) - min || 1;
  const pts: [number, number][] = [];
  points.forEach((v, i) => {
    if (v === null || !Number.isFinite(v)) return;
    pts.push([(i / (points.length - 1)) * W, H - 2.5 - ((v - min) / span) * (H - 5)]);
  });
  if (pts.length < 2) return null;
  const line = pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const area = `${line} ${pts[pts.length - 1][0].toFixed(1)},${H} ${pts[0][0].toFixed(1)},${H}`;
  return (
    <svg aria-hidden viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-[26px] w-full">
      <polygon points={area} fill="var(--tb-s1)" opacity={0.07} />
      <polyline points={line} fill="none" stroke="var(--tb-s1)" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
