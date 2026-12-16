'use client';
import { useCallback, useMemo } from 'react';
import LineChart from '@/app/dashboard/component/LineChart';
import { useAutoLoad } from '@/app/dashboard/handler/useAutoLoad';
import { formatNumber, historyToPoints, pickField, rowsValue } from '@/app/dashboard/handler/handlerData';
import { fetchHistory } from '@/app/dashboard/service/serviceDashboard';
import { Report, Result } from '@/app/dashboard/handler/TYPE';

// แบบกราฟเส้น: แนวโน้มรวมทุก รพ. ย้อนหลัง 30 วัน + ค่าล่าสุด
export default function LineView({ report, results }: { report: Report; results: Result[] | null }) {
  const loader = useCallback(() => fetchHistory(report.id, 30), [report.id]);
  const { data: history, loading, error } = useAutoLoad(loader);
  const points = useMemo(() => (history ? historyToPoints(history, report) : []), [history, report]);

  const field = pickField(report.config, (results ?? []).map(r => r.data));
  const latest = points.at(-1);
  const prev = points.at(-2);
  const diff = latest && prev ? latest.value - prev.value : null;

  return (
    <div>
      <div className="mb-2 flex items-end justify-between">
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-light text-slate-900">{latest ? formatNumber(latest.value) : '—'}</span>
          {report.config.unit && <span className="text-sm font-light text-slate-500">{report.config.unit}</span>}
        </div>
        {diff !== null && (
          <span className={`text-xs ${diff > 0 ? 'text-emerald-600' : diff < 0 ? 'text-rose-500' : 'text-slate-400'}`}>
            {diff > 0 ? `+${formatNumber(diff)}` : diff < 0 ? formatNumber(diff) : 'เท่าเดิม'} จากเมื่อวาน
          </span>
        )}
      </div>

      {loading && !history ? (
        <div className="h-[180px] animate-pulse rounded-lg bg-slate-100" />
      ) : error ? (
        <p className="py-6 text-center text-sm font-light text-slate-400">{error}</p>
      ) : points.length === 0 ? (
        <p className="py-6 text-center text-sm font-light text-slate-400">ยังไม่มีข้อมูลย้อนหลัง</p>
      ) : (
        <LineChart points={points} unit={report.config.unit ?? ''} height={180} />
      )}

      {/* รวมทุก รพ. จากข้อมูลย้อนหลัง — ด้านล่างโชว์ค่าล่าสุดราย รพ. แบบย่อ */}
      {results && (
        <ul className="mt-3 space-y-1 border-t border-slate-100 pt-3">
          {results.map(r => {
            const v = rowsValue(r.data, field);
            return (
              <li key={r.hosp_code} className="flex justify-between text-sm">
                <span className="truncate font-light text-slate-600">{r.hosp_name || r.hosp_code}</span>
                {v === null
                  ? <span className="text-xs font-light text-slate-400">ยังไม่ส่งข้อมูล</span>
                  : <span className="font-light text-slate-900">{formatNumber(v)}</span>}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
