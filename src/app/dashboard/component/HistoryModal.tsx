'use client';

import { useEffect, useState } from 'react';
import { Modal } from '@/components/modal/mainModal';
import Dropdown from '@/components/dropdown/mainDropdown';
import { History, Hospital, Report } from '@/app/dashboard/handler/TYPE';
import { formatDay, formatNumber, historyToMatrix, historyToPoints } from '@/app/dashboard/handler/handlerData';
import { downloadCsv, historyToCsv } from '@/app/dashboard/handler/handlerCsv';
import { fetchHistoryRange } from '@/app/dashboard/service/serviceDashboard';
import LineChart, { Point } from '@/app/dashboard/component/LineChart';
import HistoryMatrix from '@/app/dashboard/component/HistoryMatrix';
import HeaderFiltersDateRange from '@/components/dataPicker/headerFiltersDateRange';
import { formatAPIDate } from '@/components/dataPicker/handler/datePickerHandlers';

const ALL = 'all';
const MAX_DAYS = 366;
const DAY_MS = 24 * 60 * 60 * 1000;

// เรียกได้เฉพาะใน event handler/effect — Date.now ห้ามอยู่ในทาง render
export const daysAgo = (n: number) => formatAPIDate(new Date(Date.now() - n * DAY_MS));

// ตรวจช่วงวันที่ก่อนค้นหา — คืนข้อความ error ('' = ผ่าน) ฝั่ง server ตรวจซ้ำอีกชั้น
const validateRange = (from: string, to: string): string => {
  if (!from || !to) return 'กรุณาเลือกวันที่เริ่มต้นและสิ้นสุด';
  if (from > to) return 'วันที่เริ่มต้นต้องไม่เกินวันที่สิ้นสุด';
  if (to > daysAgo(0)) return 'วันที่สิ้นสุดต้องไม่เกินวันนี้';
  if ((Date.parse(to) - Date.parse(from)) / DAY_MS > MAX_DAYS) return `เลือกช่วงได้ไม่เกิน ${MAX_DAYS} วัน`;
  return '';
};

interface HistoryModalProps {
  report:       Report | null; // null = ปิด
  hospitals:    Hospital[];
  defaultRange: { from: string; to: string }; // คำนวณตอนกดปุ่ม (Date.now เรียกตอน render ไม่ได้)
  onClose:      () => void;
}

// ดูข้อมูลย้อนหลังรายวันของ report — เลือกช่วงวันที่ + รพ. แล้วกดค้นหา
export default function HistoryModal({ report, hospitals, defaultRange, onClose }: HistoryModalProps) {
  // query = เงื่อนไขที่ค้นหาอยู่ / form = ที่กำลังแก้ ยังไม่มีผลจนกดค้นหา
  const [query, setQuery]       = useState(() => ({ ...defaultRange, hosp: ALL }));
  const [form, setForm]         = useState(query);
  const [rangeError, setError]  = useState('');
  const [loaded, setLoaded]     = useState<{ key: string; history: History[]; points: Point[]; error: string } | null>(null);

  const key = report ? `${report.id}:${query.from}:${query.to}:${query.hosp}` : '';

  const setRange = (patch: Partial<typeof form>) => { setForm(f => ({ ...f, ...patch })); setError(''); };
  const search = () => {
    const err = validateRange(form.from, form.to); // อ่าน Date.now ได้เพราะรันใน event handler
    setError(err);
    if (!err) setQuery(form);
  };

  useEffect(() => {
    if (!report) return;
    let cancelled = false;
    fetchHistoryRange(report.id, query.from, query.to, query.hosp === ALL ? '' : query.hosp)
      .then(history => { if (!cancelled && history) setLoaded({ key, history, points: historyToPoints(history, report), error: '' }); })
      .catch(e => { if (!cancelled) setLoaded({ key, history: [], points: [], error: e instanceof Error ? e.message : 'โหลดข้อมูลไม่สำเร็จ' }); });
    return () => { cancelled = true; };
  }, [report, query, key]);

  const current = loaded?.key === key ? loaded : null; // ผลของเงื่อนไขที่ค้นหาล่าสุดเท่านั้น
  const unit    = report?.config.unit ?? '';
  // report แบบตาราง → เมทริกซ์ หมวด × วันที่ (ถ้าไม่มี column หมวดจริง ๆ จะ null แล้วใช้ตารางวันธรรมดา)
  const matrix  = current && report?.display_type === 'table' ? historyToMatrix(current.history, report) : null;
  const options = [
    { value: ALL, label: 'ทุกโรงพยาบาล' },
    ...hospitals.map(h => ({ value: h.code, label: h.name || h.code })),
  ];

  return (
    <Modal
      isOpen={!!report}
      onClose={onClose}
      title={report?.name || 'ข้อมูลย้อนหลัง'}
      wrapperClassName="max-w-4xl"
    >
      <div className="space-y-5">
        <div className="space-y-3">
          <HeaderFiltersDateRange
            startDate={form.from}
            endDate={form.to}
            onStartDateChange={from => setRange({ from })}
            onEndDateChange={to => setRange({ to })}
          />
          <div className="flex flex-wrap items-center gap-3">
            {/* user ที่ผูก รพ. เห็น รพ. เดียว — ไม่ต้องมีตัวเลือก */}
            {hospitals.length <= 1 ? (
              <span className="flex-1 px-3 py-3 text-sm font-light text-slate-600">
                {hospitals[0]?.name || hospitals[0]?.code || 'ทุกโรงพยาบาล'}
              </span>
            ) : (
              <Dropdown options={options} value={form.hosp} onChange={hosp => setRange({ hosp })} inModal className="w-56" />
            )}
            <button
              onClick={search}
              disabled={!form.from || !form.to}
              className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-3 text-sm font-medium text-white cursor-pointer transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-lg">search</span>
              ค้นหา
            </button>
            <button
              onClick={() => current && downloadCsv(`report-${report?.id}-history-${query.from}_${query.to}.csv`, historyToCsv(current.history))}
              disabled={!current?.points.length}
              title="ส่งออก CSV"
              className="flex items-center gap-1 rounded-lg px-2 py-3 text-xs text-slate-500 cursor-pointer transition-colors hover:bg-slate-100 disabled:opacity-40 disabled:cursor-default"
            >
              <span className="material-symbols-outlined text-base">download</span>
              CSV
            </button>
          </div>
          {rangeError && <p role="alert" className="text-sm text-red-600">{rangeError}</p>}
        </div>

        {!current && <div className="h-48 rounded-xl bg-slate-100 animate-pulse" />}
        {current?.error && <p className="text-sm text-red-600">{current.error}</p>}
        {current && !current.error && current.points.length === 0 && (
          <p className="py-12 text-center text-sm font-light text-slate-500">ยังไม่มีข้อมูลย้อนหลังในช่วงนี้</p>
        )}

        {current && current.points.length > 0 && (
          <>
            <LineChart points={current.points} unit={unit} />
            {matrix && <HistoryMatrix matrix={matrix} unit={unit} />}
            {!matrix && (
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
            )}
          </>
        )}
      </div>
    </Modal>
  );
}
