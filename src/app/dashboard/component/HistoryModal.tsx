'use client';

import { useEffect, useState } from 'react';
import { Modal } from '@/components/modal/mainModal';
import Dropdown from '@/components/dropdown/mainDropdown';
import { History, Hospital, Report } from '@/app/dashboard/handler/TYPE';
import { formatDay, formatNumber, historyToPoints } from '@/app/dashboard/handler/handlerData';
import { downloadCsv, historyToCsv } from '@/app/dashboard/handler/handlerCsv';
import { fetchHistory } from '@/app/dashboard/service/serviceDashboard';
import LineChart, { Point } from '@/app/dashboard/component/LineChart';

const DAY_OPTIONS = [7, 30, 90];
const ALL = 'all';

interface HistoryModalProps {
  report:    Report | null; // null = ปิด
  hospitals: Hospital[];
  onClose:   () => void;
}

// ดูข้อมูลย้อนหลังรายวันของ report — เลือกช่วงวันและ รพ. ได้
export default function HistoryModal({ report, hospitals, onClose }: HistoryModalProps) {
  const [days, setDays]       = useState(30);
  const [hosp, setHosp]       = useState(ALL);
  const [loaded, setLoaded]   = useState<{ key: string; history: History[]; points: Point[]; error: string } | null>(null);

  const key = report ? `${report.id}:${days}:${hosp}` : '';

  useEffect(() => {
    if (!report) return;
    let cancelled = false;
    fetchHistory(report.id, days, hosp === ALL ? '' : hosp)
      .then(history => { if (!cancelled && history) setLoaded({ key, history, points: historyToPoints(history, report), error: '' }); })
      .catch(e => { if (!cancelled) setLoaded({ key, history: [], points: [], error: e instanceof Error ? e.message : 'โหลดข้อมูลไม่สำเร็จ' }); });
    return () => { cancelled = true; };
  }, [report, days, hosp, key]);

  const current = loaded?.key === key ? loaded : null; // ผลของตัวเลือกปัจจุบันเท่านั้น
  const unit    = report?.config.unit ?? '';
  const options = [
    { value: ALL, label: 'ทุกโรงพยาบาล' },
    ...hospitals.map(h => ({ value: h.code, label: h.name || h.code })),
  ];

  return (
    <Modal
      isOpen={!!report}
      onClose={onClose}
      title={report?.name || 'ข้อมูลย้อนหลัง'}
      wrapperClassName="max-w-2xl"
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex rounded-lg border border-slate-200 overflow-hidden" role="group" aria-label="ช่วงเวลา">
            {DAY_OPTIONS.map(d => (
              <button
                key={d}
                onClick={() => setDays(d)}
                aria-pressed={days === d}
                className={`px-3 py-1.5 text-sm cursor-pointer transition-colors ${
                  days === d ? 'bg-emerald-600 text-white' : 'bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {d} วัน
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1">
            {/* user ที่ผูก รพ. เห็น รพ. เดียว — ไม่ต้องมีตัวเลือก */}
            {hospitals.length <= 1 ? (
              <span className="px-3 py-1.5 text-sm font-light text-slate-600">
                {hospitals[0]?.name || hospitals[0]?.code || 'ทุกโรงพยาบาล'}
              </span>
            ) : (
              <Dropdown options={options} value={hosp} onChange={setHosp} inModal className="w-56" />
            )}
            <button
              onClick={() => current && downloadCsv(`report-${report?.id}-history-${days}d.csv`, historyToCsv(current.history))}
              disabled={!current?.points.length}
              title="ส่งออก CSV"
              className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs text-slate-500 cursor-pointer transition-colors hover:bg-slate-100 disabled:opacity-40 disabled:cursor-default"
            >
              <span className="material-symbols-outlined text-base">download</span>
              CSV
            </button>
          </div>
        </div>

        {!current && <div className="h-48 rounded-xl bg-slate-100 animate-pulse" />}
        {current?.error && <p className="text-sm text-red-600">{current.error}</p>}
        {current && !current.error && current.points.length === 0 && (
          <p className="py-12 text-center text-sm font-light text-slate-500">ยังไม่มีข้อมูลย้อนหลังในช่วงนี้</p>
        )}

        {current && current.points.length > 0 && (
          <>
            <LineChart points={current.points} unit={unit} />
            <div className="max-h-48 overflow-auto rounded-xl border border-slate-200">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-slate-50 text-xs text-slate-500">
                  <tr>
                    <th className="px-3 py-2 font-medium text-left">วันที่</th>
                    <th className="px-3 py-2 font-medium text-right">ค่า{unit && ` (${unit})`}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {[...current.points].reverse().map(p => (
                    <tr key={p.date}>
                      <td className="px-3 py-2 text-slate-600">{formatDay(p.date)}</td>
                      <td className="px-3 py-2 text-right text-slate-900">{formatNumber(p.value)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
