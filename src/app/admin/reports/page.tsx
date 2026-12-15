'use client';

import { useState } from 'react';
import PageHeader, { EmptyState, ErrorBanner } from '@/app/dashboard/component/PageHeader';
import ReportFormModal, { DISPLAY_OPTIONS } from '@/app/admin/reports/component/ReportFormModal';
import { AdminReport, deleteReport, fetchReports, updateReport } from '@/app/admin/reports/service/serviceReports';
import { useAutoLoad } from '@/app/dashboard/handler/useAutoLoad';
import { showConfirm, showToast } from '@/global/globalSwal';

const RED = { confirm: '#dc2626' };
const displayLabel = (t: string) => DISPLAY_OPTIONS.find(o => o.value === t)?.label ?? t;

// หน้าจัดการ report (admin) — เพิ่ม/แก้ SQL 3 dialect + display_type/config/params ที่ dashboard ใช้
export default function AdminReportsPage() {
  const { data: reports, error, loadedAt, loading, reload } = useAutoLoad(fetchReports);
  const [editing, setEditing] = useState<AdminReport | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);

  const openCreate = () => { setEditing(null); setShowForm(true); };
  const openEdit   = (r: AdminReport) => { setEditing(r); setShowForm(true); };

  const toggleActive = async (r: AdminReport) => {
    if (r.active) {
      const ok = await showConfirm(
        `ปิด report "${r.name ?? r.id}"? agent จะหยุดส่งข้อมูล และหายจาก dashboard ทันที`,
        {}, RED, { confirm: 'ปิด report' });
      if (!ok) return;
    }
    setBusyId(r.id);
    const { error: err } = await updateReport(r.id, {
      name: r.name ?? '', description: r.description ?? '', category: r.category ?? '',
      display_type: r.display_type, value: r.config.value ?? '', unit: r.config.unit ?? '',
      columns_text: (r.config.columns ?? []).join(', '), pivot: r.config.pivot ?? '',
      sort_order: r.sort_order, active: !r.active,
      query: r.query, query_mysql: r.query_mysql ?? '', query_mssql: r.query_mssql ?? '',
    });
    setBusyId(null);
    if (err) { showToast(err, 'error'); return; }
    showToast('อัปเดตสำเร็จ', 'success');
    reload();
  };

  const remove = async (r: AdminReport) => {
    const ok = await showConfirm(
      `ลบ report "${r.name ?? r.id}"? ผลลัพธ์และประวัติย้อนหลังของทุก รพ. จะถูกลบด้วย ไม่สามารถกู้คืนได้`,
      {}, RED, { confirm: 'ลบถาวร' });
    if (!ok) return;
    setBusyId(r.id);
    const { error: err } = await deleteReport(r.id);
    setBusyId(null);
    if (err) { showToast(err, 'error'); return; }
    showToast('ลบ report สำเร็จ', 'success');
    reload();
  };

  return (
    <>
      <PageHeader title="จัดการ report" subtitle="เพิ่ม/แก้ query ที่ส่งให้ agent ของทุก รพ. — SQL ต้องเป็น SELECT เท่านั้น" loadedAt={loadedAt} onReload={reload} />
      <ErrorBanner message={error} />

      <div className="mb-4 flex justify-end">
        <button onClick={openCreate}
          className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white cursor-pointer transition-colors hover:bg-emerald-700">
          <span className="material-symbols-outlined text-lg">add_chart</span>
          เพิ่ม report
        </button>
      </div>

      {loading && <div className="h-48 animate-pulse rounded-2xl bg-slate-100" />}
      {reports?.length === 0 && <EmptyState icon="monitoring" text="ยังไม่มี report ในระบบ" />}

      {!!reports?.length && (
        <div className="rounded-2xl border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">#</th>
                <th className="px-4 py-3 font-medium">ชื่อ</th>
                <th className="px-4 py-3 font-medium">หมวด</th>
                <th className="px-4 py-3 font-medium">รูปแบบ</th>
                <th className="px-4 py-3 font-medium">SQL</th>
                <th className="px-4 py-3 font-medium">ตัวแปร</th>
                <th className="px-4 py-3 font-medium">สถานะ</th>
                <th className="px-4 py-3 font-medium text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {reports.map(r => {
                const busy = busyId === r.id;
                return (
                  <tr key={r.id} className={r.active ? '' : 'bg-slate-50/60'}>
                    <td className="px-4 py-3 text-slate-500 tabular-nums">{r.id}</td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900 break-words">{r.name || '-'}</div>
                      {r.description && <div className="max-w-56 truncate text-xs font-light text-slate-500" title={r.description}>{r.description}</div>}
                    </td>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{r.category || '-'}</td>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{displayLabel(r.display_type)}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1">
                        <DialectChip label="pg" on={true} />
                        <DialectChip label="my" on={!!r.query_mysql} />
                        <DialectChip label="ms" on={!!r.query_mssql} />
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {r.param_keys.length
                        ? <div className="flex max-w-40 flex-wrap gap-1">{r.param_keys.map(k =>
                            <code key={k} className="rounded bg-amber-50 px-1.5 py-0.5 text-xs font-mono text-amber-800">{k}</code>)}</div>
                        : <span className="text-xs text-slate-400">-</span>}
                    </td>
                    <td className="px-4 py-3">
                      <button onClick={() => toggleActive(r)} disabled={busy}
                        className={`rounded-full px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${
                          r.active
                            ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            : 'bg-slate-200 text-slate-500 hover:bg-slate-300'
                        }`}>
                        {r.active ? 'เปิดใช้งาน' : 'ปิดอยู่'}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1.5">
                        <button onClick={() => openEdit(r)} disabled={busy}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-600 whitespace-nowrap cursor-pointer transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50">
                          <span className="material-symbols-outlined text-base">edit</span>
                          แก้ไข
                        </button>
                        <button onClick={() => remove(r)} disabled={busy}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-xs text-red-600 whitespace-nowrap cursor-pointer transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50">
                          <span className="material-symbols-outlined text-base">delete</span>
                          ลบ
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ReportFormModal
        key={editing ? `edit-${editing.id}` : 'new'}
        isOpen={showForm}
        onClose={() => setShowForm(false)}
        onSaved={() => { setShowForm(false); reload(); }}
        initial={editing}
      />
    </>
  );
}

function DialectChip({ label, on }: { label: string; on: boolean }) {
  return (
    <span className={`rounded px-1.5 py-0.5 text-xs font-mono ${on ? 'bg-sky-50 text-sky-700' : 'bg-slate-100 text-slate-300'}`}>
      {label}
    </span>
  );
}
