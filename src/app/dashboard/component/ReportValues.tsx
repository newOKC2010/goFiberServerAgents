import { ReportConfig, Result, Row } from '@/app/dashboard/handler/TYPE';
import { formatCell, formatNumber, pickField, rowsValue } from '@/app/dashboard/handler/handlerData';

const hospLabel = (r: Result) => r.hosp_name || r.hosp_code;

// แบบตัวเลข (number | bar | line): ยอดรวม + แถบเทียบราย รพ.
export function NumberView({ results, field, unit }: { results: Result[]; field: string | null; unit: string }) {
  const values = results.map(r => rowsValue(r.data, field));
  const total  = values.reduce<number>((sum, v) => sum + (v ?? 0), 0);
  const max    = Math.max(1, ...values.map(v => v ?? 0));

  return (
    <div>
      <p className="text-4xl font-semibold text-slate-900">
        {formatNumber(total)}
        {unit && <span className="ml-2 text-base font-light text-slate-500">{unit}</span>}
      </p>
      <p className="text-xs font-light text-slate-400 mb-4">รวมทุกโรงพยาบาล</p>

      <ul className="space-y-2.5">
        {results.map((r, i) => (
          <li key={r.hosp_code}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="text-slate-600 truncate">{hospLabel(r)}</span>
              {values[i] === null
                ? <span className="shrink-0 text-xs font-light text-slate-400">ยังไม่ส่งข้อมูล</span>
                : <span className="shrink-0 font-medium text-slate-900">{formatNumber(values[i]!)}</span>}
            </div>
            <div className="mt-1 h-1.5 rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-emerald-500" style={{ width: `${((values[i] ?? 0) / max) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

// แบบกราฟแท่ง: เทียบราย รพ. เรียงมาก→น้อย (ไม่มียอดรวมใหญ่ เน้นเปรียบเทียบ)
export function BarView({ results, field, unit }: { results: Result[]; field: string | null; unit: string }) {
  const items = results
    .map(r => ({ name: hospLabel(r), value: rowsValue(r.data, field) }))
    .sort((a, b) => (b.value ?? -1) - (a.value ?? -1));
  const max = Math.max(1, ...items.map(i => i.value ?? 0));

  return (
    <ul className="space-y-3.5">
      {items.map((it, i) => (
        <li key={it.name}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="text-slate-600 truncate">
              {i === 0 && it.value !== null && <span className="mr-1 text-emerald-600">1</span>}
              {it.name}
            </span>
            {it.value === null
              ? <span className="shrink-0 text-xs font-light text-slate-400">ยังไม่ส่งข้อมูล</span>
              : <span className="shrink-0 font-medium text-slate-900">{formatNumber(it.value)}{unit && ` ${unit}`}</span>}
          </div>
          <div className="mt-1.5 h-3 rounded-md bg-slate-100 overflow-hidden">
            <div
              className={`h-full rounded-md ${i === 0 ? 'bg-emerald-600' : 'bg-emerald-400'}`}
              style={{ width: `${((it.value ?? 0) / max) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

const MAX_ROWS = 100;

// แบบตาราง: ทุกแถวที่ รพ. ส่งมา นำหน้าด้วยชื่อ รพ. — columns บังคับลำดับได้ผ่าน config.columns
export function TableView({ results, columns: order }: { results: Result[]; columns?: string[] }) {
  const rows = results.flatMap<{ hosp: string; row: Row | null }>(r =>
    r.data?.length ? r.data.map(row => ({ hosp: hospLabel(r), row })) : [{ hosp: hospLabel(r), row: null }]);
  const found = [...new Set(rows.flatMap(x => (x.row ? Object.keys(x.row) : [])))];
  const columns = order?.length
    ? [...order.filter(c => found.includes(c)), ...found.filter(c => !order.includes(c))]
    : found;

  return (
    <div className="max-h-72 overflow-auto rounded-xl border border-slate-200">
      <table className="w-full text-sm">
        <thead className="sticky top-0 bg-slate-50 text-left text-xs text-slate-500">
          <tr>
            <th className="px-3 py-2 font-medium">โรงพยาบาล</th>
            {columns.map(c => <th key={c} className="px-3 py-2 font-medium text-right">{c}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.slice(0, MAX_ROWS).map((x, i) => (
            <tr key={i}>
              <td className="px-3 py-2 text-slate-600 whitespace-nowrap">{x.hosp}</td>
              {x.row
                ? columns.map(c => <td key={c} className="px-3 py-2 text-right text-slate-900">{formatCell(x.row![c])}</td>)
                : <td colSpan={Math.max(1, columns.length)} className="px-3 py-2 text-right text-xs font-light text-slate-400">ยังไม่ส่งข้อมูล</td>}
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length > MAX_ROWS && (
        <p className="px-3 py-2 text-xs font-light text-slate-400 border-t border-slate-100">
          แสดง {MAX_ROWS} จาก {formatNumber(rows.length)} แถว
        </p>
      )}
    </div>
  );
}

// แบบ pivot: หมุนค่าใน config.pivot ขึ้นเป็นคอลัมน์ (แถว=รพ. cell=config.value) เหมาะเทียบ รพ. ทีละหมวด
export function PivotView({ results, config }: { results: Result[]; config: ReportConfig }) {
  const pivotCol = config.pivot!;
  const allRows  = results.flatMap(r => r.data ?? []);
  const picked   = pickField(config, results.map(r => r.data));
  const valueCol = picked === pivotCol
    ? Object.keys(allRows[0] ?? {}).find(k => k !== pivotCol) ?? picked
    : picked;
  const pivots   = [...new Set(allRows.map(row => String(row[pivotCol] ?? '-')))];
  const cellOf   = (r: Result, pv: string) =>
    r.data?.find(row => String(row[pivotCol] ?? '-') === pv)?.[valueCol ?? ''];

  return (
    <div className="max-h-72 overflow-auto rounded-xl border border-slate-200">
      <table className="w-full text-sm">
        <thead className="sticky top-0 z-10 bg-slate-50 text-left text-xs text-slate-500">
          <tr>
            <th className="sticky left-0 bg-slate-50 px-3 py-2 font-medium shadow-[2px_0_4px_-2px_rgba(0,0,0,0.1)]">โรงพยาบาล</th>
            {pivots.map(pv => <th key={pv} title={pv}
              className="max-w-32 truncate px-3 py-2 font-medium text-right">{pv}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {results.map(r => (
            <tr key={r.hosp_code} className="bg-white">
              <td className="sticky left-0 bg-white px-3 py-2 text-slate-600 whitespace-nowrap shadow-[2px_0_4px_-2px_rgba(0,0,0,0.1)]">{hospLabel(r)}</td>
              {r.data?.length
                ? pivots.map(pv => <td key={pv} className="px-3 py-2 text-right text-slate-900 whitespace-nowrap">{formatCell(cellOf(r, pv))}</td>)
                : <td colSpan={Math.max(1, pivots.length)} className="px-3 py-2 text-right text-xs font-light text-slate-400">ยังไม่ส่งข้อมูล</td>}
            </tr>
          ))}
        </tbody>
      </table>
      {valueCol && <p className="px-3 py-1.5 text-xs font-light text-slate-400 border-t border-slate-100">ค่าที่แสดง: {valueCol}</p>}
    </div>
  );
}
