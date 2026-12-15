'use client';

import { useEffect, useState } from 'react';
import { Modal } from '@/components/modal/mainModal';
import Dropdown from '@/components/dropdown/mainDropdown';
import { History, Hospital, Report } from '@/app/dashboard/handler/TYPE';
import { formatDay, formatNumber, pickField, rowsValue } from '@/app/dashboard/handler/handlerData';
import { fetchHistory } from '@/app/dashboard/service/serviceDashboard';
import LineChart, { Point } from '@/app/dashboard/component/LineChart';

const DAY_OPTIONS = [7, 30, 90];
const ALL = 'all';

interface HistoryModalProps {
  report:    Report | null; // null = ปิด
  hospitals: Hospital[];
  onClose:   () => void;
}

// รวมค่าของทุก รพ. ที่เลือกเป็นจุดรายวัน
const toPoints = (history: History[], report: Report): Point[] => {
  const field = pickField(report.config, history.map(h => h.data));
  const byDate = new Map<string, number>();
  history.forEach(h => byDate.set(h.snap_date, (byDate.get(h.snap_date) ?? 0) + (rowsValue(h.data, field) ?? 0)));
  return [...byDate].sort(([a], [b]) => a.localeCompare(b)).map(([date, value]) => ({ date, value }));
};

// ดูข้อมูลย้อนหลังรายวันของ report — เลือกช่วงวันและ รพ. ได้
export default function HistoryModal({ report, hospitals, onClose }: HistoryModalProps) {
  const [days, setDays]       = useState(30);
  const [hosp, setHosp]       = useState(ALL);
  const [loaded, setLoaded]   = useState<{ key: string; points: Point[]; error: string } | null>(null);

  const key = report ? `${report.id}:${days}:${hosp}` : '';

  useEffect(() => {
    if (!report) return;
    let cancelled = false;
    fetchHistory(report.id, days, hosp === ALL ? '' : hosp)
      .then(history => { if (!cancelled && history) setLoaded({ key, points: toPoints(history, report), error: '' }); })
      .catch(e => { if (!cancelled) setLoaded({ key, points: [], error: e instanceof Error ? e.message : 'โหลดข้อมูลไม่สำเร็จ' }); });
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
          <Dropdown options={options} value={hosp} onChange={setHosp} inModal className="w-56" />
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
