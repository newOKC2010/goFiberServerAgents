'use client';

import { useEffect, useRef, useState } from 'react';
import { formatDay, formatNumber } from '@/app/dashboard/handler/handlerData';

export interface Point {
  date:  string; // YYYY-MM-DD
  value: number;
}

const STEP = 64, AXIS_W = 52, TICKS = 4, PAD = { top: 12, bottom: 40, side: 32 };

// ปัดค่าสูงสุดขึ้นเป็นเลขกลม ๆ ที่แบ่ง 4 ช่องลงตัว เช่น 810 → 1000
const niceMax = (v: number) => {
  if (v <= 0) return 1;
  const unit = 10 ** Math.floor(Math.log10(v / TICKS));
  return ([1, 2, 2.5, 5, 10].find(m => m * unit * TICKS >= v) ?? 10) * unit * TICKS;
};

// กราฟเส้นรายวันแบบ SVG — แกน Y ตรึงซ้าย, แกน X มีวันที่ทุกจุด, จุดเยอะเกินกว้าง = เลื่อนแนวนอน
export default function LineChart({ points, unit, height = 220 }: { points: Point[]; unit: string; height?: number }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [boxW, setBoxW] = useState(0);
  const [hover, setHover] = useState<number | null>(null);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setBoxW(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const W = Math.max(boxW, points.length * STEP);

  // เปิดมาให้เห็นวันล่าสุด (ขวาสุด) ก่อน
  useEffect(() => {
    const el = boxRef.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, [W, points]);

  const lo = Math.min(0, ...points.map(p => p.value));
  const hi = niceMax(Math.max(...points.map(p => p.value)));
  const ticks = Array.from({ length: TICKS + 1 }, (_, i) => lo + ((hi - lo) * i) / TICKS);
  const bottom = height - PAD.bottom;
  const x = (i: number) => PAD.side + (points.length === 1 ? 0.5 : i / (points.length - 1)) * (W - PAD.side * 2);
  const y = (v: number) => PAD.top + (1 - (v - lo) / (hi - lo)) * (bottom - PAD.top);

  const line = points.map((p, i) => `${x(i)},${y(p.value)}`).join(' ');
  const area = `${x(0)},${bottom} ${line} ${x(points.length - 1)},${bottom}`;

  return (
    <div className="flex" role="img"
      aria-label={`กราฟรายวัน ${points.length} วัน สูงสุด ${formatNumber(Math.max(...points.map(p => p.value)))} ${unit}`}>
      <svg width={AXIS_W} height={height} className="shrink-0">
        {ticks.map(t => (
          <text key={t} x={AXIS_W - 8} y={y(t) + 4} textAnchor="end" className="fill-slate-400 text-[11px]">
            {formatNumber(t)}
          </text>
        ))}
      </svg>

      <div ref={boxRef} className="min-w-0 flex-1 overflow-x-auto">
        <div className="relative" style={{ width: W, height }}>
          <svg ref={svgRef} width={W} height={height} className="block"
            onMouseMove={e => {
              const rect = svgRef.current!.getBoundingClientRect();
              const step = (W - PAD.side * 2) / Math.max(points.length - 1, 1);
              const i = Math.round((e.clientX - rect.left - PAD.side) / step);
              setHover(Math.max(0, Math.min(points.length - 1, i)));
            }}
            onMouseLeave={() => setHover(null)}>
            {ticks.map(t => (
              <line key={t} x1={0} x2={W} y1={y(t)} y2={y(t)} className={t === lo ? 'stroke-slate-300' : 'stroke-slate-100'} />
            ))}

            {points.length > 1 && <polygon points={area} className="fill-emerald-500/10" />}
            {points.length > 1 && <polyline points={line} fill="none" strokeWidth={2} strokeLinejoin="round" className="stroke-emerald-600" />}

            {hover !== null && (
              <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={bottom} className="stroke-emerald-300" strokeDasharray="4 3" />
            )}

            {points.map((p, i) => (
              <g key={p.date}>
                <circle cx={x(i)} cy={y(p.value)} r={hover === i ? 5 : 3.5}
                  className={hover === i ? 'fill-emerald-600 stroke-white' : 'fill-white stroke-emerald-600'}
                  strokeWidth={2} />
                <text x={x(i)} y={bottom + 16} textAnchor={i === 0 ? 'start' : i === points.length - 1 ? 'end' : 'middle'} className="fill-slate-600 text-[11px] font-medium">
                  {formatDay(p.date)}
                </text>
                <text x={x(i)} y={bottom + 30} textAnchor={i === 0 ? 'start' : i === points.length - 1 ? 'end' : 'middle'} className="fill-slate-400 text-[10px]">
                  {Number(p.date.slice(0, 4)) + 543}
                </text>
              </g>
            ))}
          </svg>

          {hover !== null && (() => {
            const p = points[hover], px = x(hover);
            const atEdge = px < 70 ? 'left' : px > W - 70 ? 'right' : 'center';
            const below = y(p.value) < 64; // จุดชิดขอบบน → โชว์ใต้จุดแทน ไม่งั้นโดนตัด
            return (
              <div
                className={`pointer-events-none absolute rounded-lg border border-slate-200 bg-white px-3 py-1.5 shadow-md ${below ? '' : '-translate-y-full'} ${
                  atEdge === 'left' ? 'translate-x-0' : atEdge === 'right' ? '-translate-x-full' : '-translate-x-1/2'}`}
                style={{ left: px, top: below ? y(p.value) + 14 : y(p.value) - 10 }}
              >
                <p className="text-xs font-light text-slate-500 whitespace-nowrap">{formatDay(p.date)} {Number(p.date.slice(0, 4)) + 543}</p>
                <p className="text-sm font-medium text-slate-900 whitespace-nowrap">{formatNumber(p.value)}{unit && ` ${unit}`}</p>
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
}
