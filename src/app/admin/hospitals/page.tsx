'use client';

import { useState } from 'react';
import Dropdown from '@/components/dropdown/mainDropdown';
import PageHeader, { EmptyState, ErrorBanner } from '@/app/dashboard/component/PageHeader';
import ApiKeyModal, { IssuedKey } from '@/app/admin/hospitals/component/ApiKeyModal';
import CreateHospitalModal, { DB_OPTIONS } from '@/app/admin/hospitals/component/CreateHospitalModal';
import ParamsModal from '@/app/admin/hospitals/component/ParamsModal';
import AgentUploadModal from '@/app/admin/hospitals/component/AgentUploadModal';
import { DbType, regenerateKey, updateHospital } from '@/app/admin/hospitals/service/serviceHospitals';
import { Hospital } from '@/app/dashboard/handler/TYPE';
import { formatDateTime, timeAgo } from '@/app/dashboard/handler/handlerData';
import { useAutoLoad } from '@/app/dashboard/handler/useAutoLoad';
import { fetchHospitals } from '@/app/dashboard/service/serviceDashboard';
import { showConfirm, showToast } from '@/global/globalSwal';

const RED = { confirm: '#dc2626' };

// หน้าจัดการ รพ. (admin) — เพิ่ม รพ. / สร้าง api key / เปลี่ยนชนิดฐานข้อมูล / ระงับ
export default function AdminHospitalsPage() {
  const { data: hospitals, error, loadedAt, loading, reload } = useAutoLoad(fetchHospitals);
  const [showCreate, setShowCreate] = useState(false);
  const [issued, setIssued]         = useState<IssuedKey | null>(null);
  const [paramsOf, setParamsOf]     = useState<Hospital | null>(null);
  const [showAgent, setShowAgent]   = useState(false);
  const [busyCode, setBusyCode]     = useState<string | null>(null);

  const patch = async (h: Hospital, body: { db_type?: DbType; active?: boolean }) => {
    setBusyCode(h.code);
    const { error: err } = await updateHospital(h.code, body);
    setBusyCode(null);
    if (err) { showToast(err, 'error'); return; }
    showToast('อัปเดตสำเร็จ', 'success');
    reload();
  };

  const changeDb = async (h: Hospital, dbType: string) => {
    if (dbType === h.db_type) return;
    const label = DB_OPTIONS.find(o => o.value === dbType)?.label ?? dbType;
    const ok = await showConfirm(
      `เปลี่ยนฐานข้อมูลของ ${h.name || h.code} เป็น ${label}? agent จะได้รับ query ชุดของ ${label} ในรอบถัดไป`,
      {}, undefined, { confirm: 'เปลี่ยน' });
    if (ok) patch(h, { db_type: dbType as DbType });
  };

  const toggleActive = async (h: Hospital) => {
    if (h.active) {
      const ok = await showConfirm(
        `ระงับ ${h.name || h.code}? agent จะส่งข้อมูลไม่ได้ และโรงพยาบาลนี้จะไม่แสดงในรายงาน`,
        {}, RED, { confirm: 'ระงับ' });
      if (!ok) return;
    }
    patch(h, { active: !h.active });
  };

  const newKey = async (h: Hospital) => {
    const ok = await showConfirm(
      `สร้าง API key ใหม่ให้ ${h.name || h.code}? key เดิมจะใช้ไม่ได้ทันที agent จะส่งข้อมูลไม่ได้จนกว่าจะใส่ key ใหม่`,
      {}, RED, { confirm: 'สร้าง key ใหม่' });
    if (!ok) return;
    setBusyCode(h.code);
    const { error: err, apiKey } = await regenerateKey(h.code);
    setBusyCode(null);
    if (err) { showToast(err, 'error'); return; }
    if (apiKey) setIssued({ code: h.code, name: h.name || '', apiKey });
  };

  return (
    <>
      <PageHeader title="จัดการโรงพยาบาล" subtitle="เพิ่มโรงพยาบาล สร้าง API key สำหรับ agent หรือระงับการส่งข้อมูล" loadedAt={loadedAt} onReload={reload} />
      <ErrorBanner message={error} />

      <div className="mb-4 flex justify-end gap-2">
        <button
          onClick={() => setShowAgent(true)}
          title="อัปโหลด agent.exe เวอร์ชันใหม่ — รพ. จะอัปเดตตัวเองอัตโนมัติ"
          className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 cursor-pointer transition-colors hover:bg-slate-50"
        >
          <span className="material-symbols-outlined text-lg">upload</span>
          อัปโหลด agent
        </button>
        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white cursor-pointer transition-colors hover:bg-emerald-700"
        >
          <span className="material-symbols-outlined text-lg">domain_add</span>
          เพิ่มโรงพยาบาล
        </button>
      </div>

      {loading && <div className="h-48 animate-pulse rounded-2xl bg-slate-100" />}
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
                <th className="px-4 py-3 font-medium text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {hospitals.map(h => {
                const busy = busyCode === h.code;
                return (
                  <tr key={h.code} className={h.active ? '' : 'bg-slate-50/60'}>
                    <td className="px-4 py-3 text-slate-500 tabular-nums">{h.code}</td>
                    <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">{h.name || '-'}</td>
                    <td className="px-4 py-3">
                      {busy
                        ? <span className="text-xs font-light text-slate-500">กำลังบันทึก...</span>
                        : <Dropdown options={DB_OPTIONS} value={h.db_type} onChange={v => changeDb(h, v)} className="w-48" />}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => toggleActive(h)}
                        disabled={busy}
                        className={`rounded-full px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${
                          h.active
                            ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            : 'bg-slate-200 text-slate-500 hover:bg-slate-300'
                        }`}
                      >
                        {h.active ? 'เปิดใช้งาน' : 'ระงับแล้ว'}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{h.agent_version ?? '-'}</td>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap" title={formatDateTime(h.last_seen)}>{timeAgo(h.last_seen, loadedAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1.5">
                        <button
                          onClick={() => setParamsOf(h)}
                          disabled={busy}
                          title="ตั้งค่าตัวแปร {{key}} ที่ report ใช้"
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-600 whitespace-nowrap cursor-pointer transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <span className="material-symbols-outlined text-base">tune</span>
                          ตัวแปร
                        </button>
                        <button
                          onClick={() => newKey(h)}
                          disabled={busy}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-600 whitespace-nowrap cursor-pointer transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <span className="material-symbols-outlined text-base">key</span>
                          สร้าง key ใหม่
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

      <CreateHospitalModal
        isOpen={showCreate}
        onClose={() => setShowCreate(false)}
        onCreated={key => { setShowCreate(false); setIssued(key); reload(); }}
      />
      <ApiKeyModal issued={issued} onClose={() => setIssued(null)} />
      <AgentUploadModal isOpen={showAgent} onClose={() => setShowAgent(false)} />
      <ParamsModal key={paramsOf?.code ?? 'none'} hospital={paramsOf} onClose={() => setParamsOf(null)} />
    </>
  );
}
