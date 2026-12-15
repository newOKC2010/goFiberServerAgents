import { formatDay, formatNumber } from '@/app/dashboard/handler/handlerData';

export interface Point {
  date:  string; // YYYY-MM-DD
  value: number;
}

const W = 600, H = 200, PAD = { top: 16, right: 16, bottom: 28, left: 16 };

// กราฟเส้นรายวันแบบ SVG — ชี้ที่จุดเพื่อดูค่า
export default function LineChart({ points, unit }: { points: Point[]; unit: string }) {
  const max  = Math.max(...points.map(p => p.value));
  const min  = Math.min(0, ...points.map(p => p.value));
  const span = max - min || 1;
  const x = (i: number) => PAD.left + (points.length === 1 ? 0.5 : i / (points.length - 1)) * (W - PAD.left - PAD.right);
  const y = (v: number) => PAD.top + (1 - (v - min) / span) * (H - PAD.top - PAD.bottom);

  const line = points.map((p, i) => `${x(i)},${y(p.value)}`).join(' ');
  const area = `${x(0)},${y(min)} ${line} ${x(points.length - 1)},${y(min)}`;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img"
      aria-label={`กราฟรายวัน ${points.length} วัน สูงสุด ${formatNumber(max)} ${unit}`}>
      <line x1={PAD.left} x2={W - PAD.right} y1={y(min)} y2={y(min)} className="stroke-slate-200" />
      <line x1={PAD.left} x2={W - PAD.right} y1={y(max)} y2={y(max)} className="stroke-slate-100" strokeDasharray="4 4" />
      <text x={W - PAD.right} y={y(max) - 4} textAnchor="end" className="fill-slate-400 text-[11px]">
        สูงสุด {formatNumber(max)} {unit}
      </text>

      {points.length > 1 && <polygon points={area} className="fill-emerald-500/10" />}
      {points.length > 1 && <polyline points={line} fill="none" strokeWidth={2} strokeLinejoin="round" className="stroke-emerald-600" />}
      {points.map((p, i) => (
        <circle key={p.date} cx={x(i)} cy={y(p.value)} r={points.length > 45 ? 2 : 3.5} className="fill-emerald-600 stroke-white" strokeWidth={1.5}>
          <title>{`${formatDay(p.date)}: ${formatNumber(p.value)} ${unit}`}</title>
        </circle>
      ))}

      <text x={x(0)} y={H - 8} textAnchor={points.length === 1 ? 'middle' : 'start'} className="fill-slate-400 text-[11px]">
        {formatDay(points[0].date)}
      </text>
      {points.length > 1 && (
        <text x={W - PAD.right} y={H - 8} textAnchor="end" className="fill-slate-400 text-[11px]">
          {formatDay(points[points.length - 1].date)}
        </text>
      )}
    </svg>
  );
}
