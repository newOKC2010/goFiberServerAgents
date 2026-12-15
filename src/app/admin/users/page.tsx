'use client';

import { useState, useSyncExternalStore } from 'react';
import Dropdown from '@/components/dropdown/mainDropdown';
import PageHeader, { EmptyState, ErrorBanner } from '@/app/dashboard/component/PageHeader';
import CreateUserModal from '@/app/admin/users/component/CreateUserModal';
import { AdminUser } from '@/app/admin/users/handler/TYPE';
import { fetchUsers, updateUser } from '@/app/admin/users/service/serviceUsers';
import { fetchHospitals } from '@/app/dashboard/service/serviceDashboard';
import { formatDateTime } from '@/app/dashboard/handler/handlerData';
import { useAutoLoad } from '@/app/dashboard/handler/useAutoLoad';
import { AuthUser } from '@/global/globalAuth';
import { showConfirm, showToast } from '@/global/globalSwal';

const loadAll = async () => {
  const [users, hospitals] = await Promise.all([fetchUsers(), fetchHospitals()]);
  return users && hospitals ? { users, hospitals: hospitals.filter(h => h.active) } : null;
};

// หน้าจัดการผู้ใช้ (admin) — ดูรายชื่อ / สร้าง / เปลี่ยนสิทธิ์ / ผูก รพ. / ระงับบัญชี
export default function UsersPage() {
  const { data, error, loadedAt, loading, reload } = useAutoLoad(loadAll);
  const users = data?.users ?? null;
  const [showCreate, setShowCreate] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);

  // cookie อ่านได้เฉพาะฝั่ง client — ตอน SSR คืน '' ไปก่อน
  const selfEmail = useSyncExternalStore(
    () => () => {},
    () => AuthUser.getEmail(),
    () => '');

  const isSelf = (u: AdminUser) => !!u.email && u.email === selfEmail;

  const patch = async (u: AdminUser, body: { role?: string; is_active?: boolean; hosp_code?: string }) => {
    setBusyId(u.id);
    const err = await updateUser(u.id, body);
    setBusyId(null);
    if (err) { showToast(err, 'error'); return; }
    showToast('อัปเดตสำเร็จ', 'success');
    reload();
  };

  const changeRole = (u: AdminUser, role: string) => {
    if (role === u.role) return;
    patch(u, { role });
  };

  const changeHosp = (u: AdminUser, hospCode: string) => {
    if (hospCode === (u.hosp_code ?? '')) return;
    patch(u, { hosp_code: hospCode });
  };

  // user ห้าม hosp ว่าง — ตัวเลือก 'ทุกโรงพยาบาล' มีเฉพาะแถว admin
  const hospOptions = (u: AdminUser) => [
    ...(u.role === 'admin' ? [{ value: '', label: 'ทุกโรงพยาบาล' }] : []),
    ...(data?.hospitals ?? []).map(h => ({ value: h.code, label: `${h.code} ${h.name || ''}` })),
  ];

  const toggleActive = async (u: AdminUser) => {
    if (u.is_active) {
      const ok = await showConfirm(`ระงับบัญชี ${u.first_name} ${u.last_name}? เขาจะถูกเตะออกจากระบบทันที`, {}, { confirm: '#dc2626' }, { confirm: 'ระงับบัญชี' });
      if (!ok) return;
    }
    patch(u, { is_active: !u.is_active });
  };

  return (
    <>
      <PageHeader title="จัดการผู้ใช้" subtitle="เพิ่มบัญชีใหม่ เปลี่ยนสิทธิ์ หรือระงับการใช้งาน" loadedAt={loadedAt} onReload={reload} />
      <ErrorBanner message={error} />

      <div className="mb-4 flex justify-end">
        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white cursor-pointer transition-colors hover:bg-emerald-700"
        >
          <span className="material-symbols-outlined text-lg">person_add</span>
          เพิ่มผู้ใช้
        </button>
      </div>

      {loading && <div className="h-48 animate-pulse rounded-2xl bg-slate-100" />}
      {!loading && users?.length === 0 && <EmptyState icon="group" text="ยังไม่มีผู้ใช้" />}

      {users && users.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">ชื่อ-นามสกุล</th>
                <th className="px-4 py-3 font-medium">เลขบัตร</th>
                <th className="px-4 py-3 font-medium">อีเมล</th>
                <th className="px-4 py-3 font-medium">สิทธิ์</th>
                <th className="px-4 py-3 font-medium">โรงพยาบาล</th>
                <th className="px-4 py-3 font-medium">สถานะ</th>
                <th className="px-4 py-3 font-medium">สร้างเมื่อ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map(u => (
                <tr key={u.id} className={u.is_active ? '' : 'bg-slate-50/60'}>
                  <td className="px-4 py-3 text-slate-900">
                    {u.first_name} {u.last_name}
                    {isSelf(u) && <span className="ml-1.5 text-xs font-light text-slate-400">(คุณ)</span>}
                  </td>
                  <td className="px-4 py-3 font-light text-slate-500 tabular-nums">{u.cid}</td>
                  <td className="px-4 py-3 font-light text-slate-600">{u.email ?? '-'}</td>
                  <td className="px-4 py-3">
                    {isSelf(u) || busyId === u.id ? (
                      <span className={`text-xs font-medium ${u.role === 'admin' ? 'text-emerald-700' : 'text-slate-500'}`}>{u.role}</span>
                    ) : (
                      <Dropdown
                        options={[{ value: 'user', label: 'user' }, { value: 'admin', label: 'admin' }]}
                        value={u.role}
                        onChange={v => changeRole(u, v)}
                        className="w-28"
                      />
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {isSelf(u) || busyId === u.id ? (
                      <span className="text-xs font-light text-slate-600">{u.hosp_code ? `${u.hosp_code} ${u.hosp_name || ''}` : 'ทุกโรงพยาบาล'}</span>
                    ) : (
                      <Dropdown
                        options={hospOptions(u)}
                        value={u.hosp_code ?? ''}
                        onChange={v => changeHosp(u, v)}
                        className="w-48"
                      />
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => toggleActive(u)}
                      disabled={isSelf(u) || busyId === u.id}
                      title={isSelf(u) ? 'ไม่สามารถแก้บัญชีตัวเอง' : undefined}
                      className={`rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${
                        u.is_active
                          ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          : 'bg-slate-200 text-slate-500 hover:bg-slate-300'
                      }`}
                    >
                      {u.is_active ? 'ใช้งานอยู่' : 'ระงับแล้ว'}
                    </button>
                  </td>
                  <td className="px-4 py-3 font-light text-slate-500">{formatDateTime(u.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <CreateUserModal
        isOpen={showCreate}
        onClose={() => setShowCreate(false)}
        onCreated={() => { setShowCreate(false); reload(); }}
      />
    </>
  );
}
