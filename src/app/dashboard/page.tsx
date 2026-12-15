'use client';

import { useState } from 'react';
import { Report } from '@/app/dashboard/handler/TYPE';
import { isOnline } from '@/app/dashboard/handler/handlerData';
import { useAutoLoad } from '@/app/dashboard/handler/useAutoLoad';
import { fetchHospitals, fetchReports } from '@/app/dashboard/service/serviceDashboard';
import PageHeader, { EmptyState, ErrorBanner } from '@/app/dashboard/component/PageHeader';
import StatTiles from '@/app/dashboard/component/StatTiles';
import ReportCard from '@/app/dashboard/component/ReportCard';
import HistoryModal from '@/app/dashboard/component/HistoryModal';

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

  const hospitals = data?.hospitals.filter(h => h.active) ?? [];
  const online    = hospitals.filter(h => isOnline(h.last_seen, loadedAt)).length;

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

          {data.reports.length === 0 && <EmptyState icon="monitoring" text="ยังไม่มีรายงานที่เปิดใช้" />}

          {groupByCategory(data.reports).map(([category, reports]) => (
            <section key={category} className="mb-8">
              <h2 className="text-sm font-medium text-slate-500 mb-3">{category}</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {reports.map(r => <ReportCard key={r.id} report={r} onHistory={setHistoryOf} />)}
              </div>
            </section>
          ))}
        </>
      )}

      <HistoryModal report={historyOf} hospitals={hospitals} onClose={() => setHistoryOf(null)} />
    </>
  );
}
