'use client';

import { useState } from 'react';
import { Report } from '@/app/dashboard/handler/TYPE';
import { isOnline } from '@/app/dashboard/handler/handlerData';
import { useAutoLoad } from '@/app/dashboard/handler/useAutoLoad';
import { fetchHospitals, fetchReports } from '@/app/dashboard/service/serviceDashboard';
import PageHeader, { EmptyState, ErrorBanner } from '@/app/dashboard/component/PageHeader';
import StatTiles from '@/app/dashboard/component/StatTiles';
import ReportCard from '@/app/dashboard/component/ReportCard';
import HistoryModal, { daysAgo } from '@/app/dashboard/component/HistoryModal';
import { Modal } from '@/components/modal/mainModal';

const NO_CATEGORY = 'ทั่วไป';

const loadOverview = async () => {
  const [reports, hospitals] = await Promise.all([fetchReports(), fetchHospitals()]);
  return reports && hospitals ? { reports, hospitals } : null;
};

// จัดกลุ่ม report ตาม category (คงลำดับ sort_order จาก backend)
const groupByCategory = (reports: Report[]) => {
  const groups = new Map<string, Report[]>();
  reports.forEach(r => groups.set(r.category || NO_CATEGORY, [...(groups.get(r.category || NO_CATEGORY) ?? []), r]));
  return [...groups];
};

export default function DashboardPage() {
  const { data, error, loadedAt, loading, reload } = useAutoLoad(loadOverview);
  const [historyOf, setHistoryOf] = useState<Report | null>(null);
  const [histRange, setHistRange] = useState({ from: '', to: '' });
  const [expanded, setExpanded]   = useState<Report | null>(null);

  // ค่าเริ่มต้น = 30 วันล่าสุด — คำนวณตอนกดปุ่มเท่านั้น (Date.now ห้ามอยู่ในทาง render)
  const openHistory = (r: Report) => {
    setExpanded(null);
    setHistRange({ from: daysAgo(29), to: daysAgo(0) });
    setHistoryOf(r);
  };
  const [query, setQuery]         = useState('');
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(new Set());

  const hospitals = data?.hospitals.filter(h => h.active) ?? [];
  const online    = hospitals.filter(h => isOnline(h.last_seen, loadedAt)).length;

  const q        = query.trim().toLowerCase();
  const filtered = (data?.reports ?? []).filter(r =>
    !q || (r.name ?? '').toLowerCase().includes(q) || (r.category ?? '').toLowerCase().includes(q));

  const toggle = (cat: string) =>
    setCollapsed(prev => { const n = new Set(prev); if (n.has(cat)) n.delete(cat); else n.add(cat); return n; });

  return (
    <>
      <PageHeader
        title="ภาพรวมรายงาน"
        subtitle="ผลล่าสุดที่แต่ละโรงพยาบาลส่งเข้ามา"
        loadedAt={loadedAt}
        onReload={reload}
      />
      <ErrorBanner message={error} />

      {loading && <div className="h-24 rounded-2xl bg-slate-100 animate-pulse" />}

      {data && (
        <>
          <StatTiles stats={[
            { icon: 'monitoring',     label: 'รายงานที่เปิดใช้', value: `${data.reports.length}` },
            { icon: 'local_hospital', label: 'โรงพยาบาล',       value: `${hospitals.length}` },
            { icon: 'sensors',        label: 'กำลังเชื่อมต่อ',    value: `${online} / ${hospitals.length}`, note: 'ติดต่อเข้ามาภายใน 10 นาที' },
          ]} />

          {data.reports.length > 0 && (
            <div className="mt-4 mb-2 flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 md:w-80">
              <span className="material-symbols-outlined text-lg text-slate-400">search</span>
              <input
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="ค้นหารายงาน / หมวด"
                className="w-full bg-transparent text-sm font-light text-slate-900 outline-none placeholder:text-slate-400"
              />
              {query && (
                <button onClick={() => setQuery('')} className="cursor-pointer text-slate-400 hover:text-slate-600">
                  <span className="material-symbols-outlined text-lg">close</span>
                </button>
              )}
            </div>
          )}

          {data.reports.length === 0 && <EmptyState icon="monitoring" text="ยังไม่มีรายงานที่เปิดใช้" />}
          {data.reports.length > 0 && filtered.length === 0 && <EmptyState icon="search_off" text={`ไม่พบรายงานที่ตรงกับ "${query}"`} />}

          {groupByCategory(filtered).map(([category, reports]) => (
            <section key={category} className="mb-8">
              <button
                onClick={() => toggle(category)}
                aria-expanded={!collapsed.has(category)}
                className="mb-3 flex cursor-pointer items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-700"
              >
                <span className={`material-symbols-outlined text-base transition-transform ${collapsed.has(category) ? '' : 'rotate-90'}`}>
                  chevron_right
                </span>
                {category}
                <span className="font-light text-slate-400">({reports.length})</span>
              </button>
              {!collapsed.has(category) && (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {reports.map(r => <ReportCard key={r.id} report={r} onHistory={openHistory} onExpand={setExpanded} />)}
                </div>
              )}
            </section>
          ))}
        </>
      )}

      {/* คลิกที่การ์ด → ขยายดูใหญ่ใน modal (กด "ย้อนหลัง" ในนี้จะปิดตัวขยายแล้วเปิด modal ย้อนหลังแทน) */}
      <Modal
        isOpen={!!expanded}
        onClose={() => setExpanded(null)}
        title={expanded?.name || 'รายงาน'}
        wrapperClassName="max-w-5xl"
      >
        {expanded && (
          <ReportCard
            report={expanded}
            onHistory={openHistory}
            bare
          />
        )}
      </Modal>

      <HistoryModal key={historyOf?.id} report={historyOf} hospitals={hospitals} defaultRange={histRange} onClose={() => setHistoryOf(null)} />
    </>
  );
}
