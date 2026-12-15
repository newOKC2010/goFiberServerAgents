'use client';

import { useCallback } from 'react';
import { Report } from '@/app/dashboard/handler/TYPE';
import { pickField, timeAgo } from '@/app/dashboard/handler/handlerData';
import { useAutoLoad } from '@/app/dashboard/handler/useAutoLoad';
import { fetchResults } from '@/app/dashboard/service/serviceDashboard';
import { NumberView, TableView } from '@/app/dashboard/component/ReportValues';

interface ReportCardProps {
  report:    Report;
  onHistory: (report: Report) => void;
}

// การ์ดของ report หนึ่งตัว — โหลดผลล่าสุดของทุก รพ. เอง แล้วแสดงตาม display_type
export default function ReportCard({ report, onHistory }: ReportCardProps) {
  const loader = useCallback(() => fetchResults(report.id), [report.id]);
  const { data: results, error, loadedAt, loading } = useAutoLoad(loader);

  const latest = results?.map(r => r.updated_at).filter(Boolean).sort().at(-1) ?? null;

  return (
    <article className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5">
      <header className="flex items-start justify-between gap-3 mb-4">
        <div className="min-w-0">
          <h3 className="text-base font-medium text-slate-900">{report.name || `Report ${report.id}`}</h3>
          {report.description && <p className="text-xs font-light text-slate-500 mt-0.5">{report.description}</p>}
        </div>
        <button
          onClick={() => onHistory(report)}
          className="shrink-0 flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-emerald-700 cursor-pointer transition-colors hover:bg-emerald-50"
        >
          <span className="material-symbols-outlined text-base">show_chart</span>
          ย้อนหลัง
        </button>
      </header>

      <div className="flex-1">
        {loading && <div className="h-32 rounded-xl bg-slate-100 animate-pulse" />}
        {error && !results && <p className="text-sm text-red-600">{error}</p>}
        {results && (report.display_type === 'table'
          ? <TableView results={results} />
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
