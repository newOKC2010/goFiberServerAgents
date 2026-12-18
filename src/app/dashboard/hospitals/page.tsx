'use client';

import { formatDateTime, isOnline, timeAgo } from '@/app/dashboard/handler/handlerData';
import { useAutoLoad } from '@/app/dashboard/handler/useAutoLoad';
import { fetchHospitals } from '@/app/dashboard/service/serviceDashboard';
import PageHeader, { EmptyState, ErrorBanner } from '@/app/dashboard/component/PageHeader';

const DB_LABEL: Record<string, string> = { postgres: 'PostgreSQL', mysql: 'MySQL', sqlserver: 'SQL Server' };

function StatusBadge({ active, online }: { active: boolean; online: boolean }) {
  const [text, style, dot] = !active
    ? ['ระงับ', 'bg-slate-100 text-slate-500', 'bg-slate-400']
    : online
      ? ['เชื่อมต่ออยู่', 'bg-emerald-50 text-emerald-700', 'bg-emerald-500']
      : ['ขาดการติดต่อ', 'bg-red-50 text-red-700', 'bg-red-500'];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs whitespace-nowrap ${style}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
      {text}
    </span>
  );
}

export default function HospitalsPage() {
  const { data: hospitals, error, loadedAt, loading, reload } = useAutoLoad(fetchHospitals);

  return (
    <>
      <PageHeader
        title="สถานะโรงพยาบาล"
        subtitle="การเชื่อมต่อของ agent และการส่งข้อมูลล่าสุด"
        loadedAt={loadedAt}
        onReload={reload}
      />
      <ErrorBanner message={error} />

      {loading && <div className="h-48 rounded-2xl bg-slate-100 animate-pulse" />}
      {hospitals?.length === 0 && <EmptyState icon="local_hospital" text="ยังไม่มีโรงพยาบาลในระบบ" />}

      {!!hospitals?.length && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">รหัส</th>
                <th className="px-4 py-3 font-medium">โรงพยาบาล</th>
                <th className="px-4 py-3 font-medium">ฐานข้อมูล</th>
                <th className="px-4 py-3 font-medium">สถานะ</th>
                <th className="px-4 py-3 font-medium">agent</th>
                <th className="px-4 py-3 font-medium">ติดต่อล่าสุด</th>
                <th className="px-4 py-3 font-medium">ส่งผลล่าสุด</th>
                <th className="px-4 py-3 font-medium text-right">รายงานที่ส่ง</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {hospitals.map(h => (
                <tr key={h.code}>
                  <td className="px-4 py-3 text-slate-500">{h.code}</td>
                  <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">{h.name || '-'}</td>
                  <td className="px-4 py-3 text-slate-600">{DB_LABEL[h.db_type] ?? h.db_type}</td>
                  <td className="px-4 py-3"><StatusBadge active={h.active} online={isOnline(h.last_seen, loadedAt)} /></td>
                  <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{h.agent_version ?? '-'}</td>
                  <td className="px-4 py-3 text-slate-600 whitespace-nowrap" title={formatDateTime(h.last_seen)}>{timeAgo(h.last_seen, loadedAt)}</td>
                  <td className="px-4 py-3 text-slate-600 whitespace-nowrap" title={formatDateTime(h.last_result_at)}>{timeAgo(h.last_result_at, loadedAt)}</td>
                  <td className="px-4 py-3 text-right text-slate-900">{h.report_count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
