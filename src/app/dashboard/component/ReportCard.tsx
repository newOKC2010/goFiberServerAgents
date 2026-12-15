'use client';

import { useCallback } from 'react';
import { Report } from '@/app/dashboard/handler/TYPE';
import { pickField, timeAgo } from '@/app/dashboard/handler/handlerData';
import { useAutoLoad } from '@/app/dashboard/handler/useAutoLoad';
import { downloadCsv, resultsToCsv } from '@/app/dashboard/handler/handlerCsv';
import { fetchResults } from '@/app/dashboard/service/serviceDashboard';
import { NumberView, BarView, TableView, PivotView } from '@/app/dashboard/component/ReportValues';
import LineView from '@/app/dashboard/component/LineCardView';

interface ReportCardProps {
  report:    Report;
  onHistory: (report: Report) => void;
  onExpand?: (report: Report) => void; // ถ้าส่งมา — คลิกที่การ์ดเพื่อขยายเป็น modal
  bare?:     boolean;                  // ใช้ตอน render ใน modal — ไม่มีกรอบ/เงาซ้ำ
}

// การ์ดของ report หนึ่งตัว — โหลดผลล่าสุดของทุก รพ. เอง แล้วแสดงตาม display_type
export default function ReportCard({ report, onHistory, onExpand, bare }: ReportCardProps) {
  const loader = useCallback(() => fetchResults(report.id), [report.id]);
  const { data: results, error, loadedAt, loading } = useAutoLoad(loader);

  const latest = results?.map(r => r.updated_at).filter(Boolean).sort().at(-1) ?? null;

  return (
    <article
      onClick={() => onExpand?.(report)}
      className={`flex flex-col ${bare ? '' : 'rounded-2xl border border-slate-200 bg-white p-5'} ${onExpand ? 'cursor-zoom-in transition-shadow hover:shadow-md' : ''}`}
    >
      <header className="flex items-start justify-between gap-3 mb-4">
        <div className="min-w-0">
          {!bare && <h3 className="text-base font-medium text-slate-900 break-words">{report.name || `Report ${report.id}`}</h3>}
          {report.description && <p className="text-xs font-light text-slate-500 mt-0.5 break-words">{report.description}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            onClick={e => { e.stopPropagation(); if (results) downloadCsv(`report-${report.id}-${new Date().toISOString().slice(0, 10)}.csv`, resultsToCsv(results)); }}
            disabled={!results}
            title="ส่งออก CSV"
            className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-slate-500 cursor-pointer transition-colors hover:bg-slate-100 disabled:opacity-40 disabled:cursor-default"
          >
            <span className="material-symbols-outlined text-base">download</span>
            CSV
          </button>
          <button
            onClick={e => { e.stopPropagation(); onHistory(report); }}
            className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-emerald-700 cursor-pointer transition-colors hover:bg-emerald-50"
          >
            <span className="material-symbols-outlined text-base">show_chart</span>
            ย้อนหลัง
          </button>
        </div>
      </header>

      <div className="flex-1">
        {loading && <div className="h-32 rounded-xl bg-slate-100 animate-pulse" />}
        {error && !results && <p className="text-sm text-red-600">{error}</p>}
        {results && (report.display_type === 'table'
          ? (report.config.pivot
              ? <PivotView results={results} config={report.config} />
              : <TableView results={results} columns={report.config.columns} />)
          : report.display_type === 'bar'
            ? <BarView results={results} field={pickField(report.config, results.map(r => r.data))} unit={report.config.unit ?? ''} />
            : report.display_type === 'line'
              ? <LineView report={report} results={results} />
              : <NumberView
                  results={results}
                  field={pickField(report.config, results.map(r => r.data))}
                  unit={report.config.unit ?? ''}
                />)}
      </div>

      {results && (
        <footer className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-1.5 text-xs font-light text-slate-400">
          <span className="material-symbols-outlined text-sm">schedule</span>
          ข้อมูลล่าสุด {timeAgo(latest, loadedAt)}
        </footer>
      )}
    </article>
  );
}
