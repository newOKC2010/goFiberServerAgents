'use client';

import { useEffect, useState } from 'react';
import { Modal } from '@/components/modal/mainModal';
import CidInput from '@/components/input/cid/cidInput';
import { InputText } from '@/components/input/text/mainInputText';
import Dropdown from '@/components/dropdown/mainDropdown';
import { CreateUserForm } from '@/app/admin/users/handler/TYPE';
import { createUser } from '@/app/admin/users/service/serviceUsers';
import { fetchHospitals } from '@/app/dashboard/service/serviceDashboard';
import { Hospital } from '@/app/dashboard/handler/TYPE';
import { showToast } from '@/global/globalSwal';

const EMPTY: CreateUserForm = { cid: '', first_name: '', last_name: '', email: '', role: 'user', hosp_code: '' };

// ฟอร์มสร้างผู้ใช้ใหม่ (admin เท่านั้น) — คืน true ถ้าสร้างสำเร็จ
export default function CreateUserModal({ isOpen, onClose, onCreated }: {
  isOpen: boolean;
  onClose: () => void;
  onCreated: () => void;
}) {
  const [form, setForm] = useState<CreateUserForm>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [hospitals, setHospitals] = useState<Hospital[]>([]);

  // โหลดรายชื่อ รพ. ตอนเปิด modal (เอาไปให้เลือกผูกกับ user)
  useEffect(() => {
    if (isOpen) fetchHospitals().then(h => h && setHospitals(h.filter(x => x.active)));
  }, [isOpen]);

  const set = (patch: Partial<CreateUserForm>) => setForm(f => ({ ...f, ...patch }));
  const cidOk   = form.cid.replace(/\D/g, '').length === 13;
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email);
  const valid   = cidOk && emailOk && form.hosp_code !== '' && form.first_name.trim() !== '' && form.last_name.trim() !== '';

  const submit = async () => {
    setSaving(true);
    const err = await createUser({ ...form, first_name: form.first_name.trim(), last_name: form.last_name.trim(), email: form.email.trim() });
    setSaving(false);
    if (err) { showToast(err, 'error'); return; }
    showToast('สร้างผู้ใช้สำเร็จ', 'success');
    setForm(EMPTY);
    onCreated();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="เพิ่มผู้ใช้ใหม่">
      <div className="space-y-4">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">เลขบัตรประชาชน</label>
          <CidInput value={form.cid} onChange={cid => set({ cid })} />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <InputText label="ชื่อ" value={form.first_name} onChange={e => set({ first_name: e.target.value })} maxWidth="full" />
          <InputText label="นามสกุล" value={form.last_name} onChange={e => set({ last_name: e.target.value })} maxWidth="full" />
        </div>

        <InputText
          label="อีเมล (ใช้รับ OTP ตอนเข้าสู่ระบบ)" type="email"
          value={form.email} onChange={e => set({ email: e.target.value })} maxWidth="full"
        />

        <Dropdown
          label="สิทธิ์การใช้งาน" inModal required
          options={[{ value: 'user', label: 'user — ดู dashboard' }, { value: 'admin', label: 'admin — จัดการระบบ' }]}
          value={form.role} onChange={v => set({ role: v as 'admin' | 'user' })}
        />

        <Dropdown
          label="โรงพยาบาล (role user เห็นแค่ รพ. นี้, admin เห็นทุก รพ.)" inModal searchable required
          options={hospitals.map(h => ({ value: h.code, label: `${h.code} — ${h.name || 'ไม่ทราบชื่อ'}` }))}
          value={form.hosp_code} onChange={v => set({ hosp_code: v })}
        />

        <button
          onClick={submit} disabled={!valid || saving}
          className="w-full rounded-lg bg-emerald-600 py-2.5 text-sm font-medium text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? 'กำลังสร้าง...' : 'สร้างผู้ใช้'}
        </button>
      </div>
    </Modal>
  );
}
