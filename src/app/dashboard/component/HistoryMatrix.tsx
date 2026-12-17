import { formatDay, formatNumber, HistoryMatrix as Matrix, matrixCell } from '@/app/dashboard/handler/handlerData';

// history แบบเมทริกซ์ หมวด × วันที่ — ใช้กับ report ที่เป็น table/pivot เห็นเทรนด์แยกหมวด
export default function HistoryMatrix({ matrix, unit }: { matrix: Matrix; unit: string }) {
  return (
    <div className="max-h-64 overflow-auto rounded-xl border border-slate-200">
      <table className="w-full text-sm">
        <thead className="sticky top-0 z-10 bg-slate-50 text-xs text-slate-500">
          <tr>
            <th className="sticky left-0 bg-slate-50 px-3 py-2 font-medium text-left shadow-[2px_0_4px_-2px_rgba(0,0,0,0.1)]">
              {matrix.catCol}
            </th>
            {matrix.dates.map(d => (
              <th key={d} className="px-3 py-2 font-medium text-right whitespace-nowrap">{formatDay(d)}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {matrix.cats.map(cat => (
            <tr key={cat}>
              <td title={cat} className="sticky left-0 bg-white px-3 py-2 text-slate-600 max-w-40 truncate whitespace-nowrap shadow-[2px_0_4px_-2px_rgba(0,0,0,0.1)]">
                {cat}
              </td>
              {matrix.dates.map(d => {
                const v = matrixCell(matrix, cat, d);
                return <td key={d} className="px-3 py-2 text-right text-slate-900">{v === undefined ? '-' : formatNumber(v)}</td>;
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="px-3 py-1.5 text-xs font-light text-slate-400 border-t border-slate-100">
        ค่าที่แสดง: {matrix.valueCol ?? 'จำนวนแถว'}{unit && ` (${unit})`} — เลือกทุก รพ. = รวมทุก รพ.
      </p>
    </div>
  );
}
