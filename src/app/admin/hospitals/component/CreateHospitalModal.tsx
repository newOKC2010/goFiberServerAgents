'use client';

import { useState } from 'react';
import { Modal } from '@/components/modal/mainModal';
import { InputText } from '@/components/input/text/mainInputText';
import Dropdown from '@/components/dropdown/mainDropdown';
import { IssuedKey } from '@/app/admin/hospitals/component/ApiKeyModal';
import { createHospital, CreateHospitalForm, DbType } from '@/app/admin/hospitals/service/serviceHospitals';
import { showToast } from '@/global/globalSwal';

export const DB_OPTIONS: { value: DbType; label: string }[] = [
  { value: 'postgres',  label: 'PostgreSQL' },
  { value: 'mysql',     label: 'MySQL / MariaDB' },
  { value: 'sqlserver', label: 'SQL Server' },
];

const EMPTY: CreateHospitalForm = { code: '', name: '', db_type: 'postgres' };

// ฟอร์มเพิ่ม รพ. ใหม่ — สำเร็จแล้วส่ง api_key ที่ได้กลับไปให้หน้าแสดง
export default function CreateHospitalModal({ isOpen, onClose, onCreated }: {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (issued: IssuedKey) => void;
}) {
  const [form, setForm] = useState<CreateHospitalForm>(EMPTY);
  const [saving, setSaving] = useState(false);

  const set = (patch: Partial<CreateHospitalForm>) => setForm(f => ({ ...f, ...patch }));
  const valid = /^\d{5}$/.test(form.code) && form.name.trim() !== '';

  const submit = async () => {
    setSaving(true);
    const name = form.name.trim();
    const { error, apiKey } = await createHospital({ ...form, name });
    setSaving(false);
    if (error) { showToast(error, 'error'); return; }
    if (!apiKey) return; // เด้งไป login แล้ว
    setForm(EMPTY);
    onCreated({ code: form.code, name, apiKey });
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="เพิ่มโรงพยาบาล">
      <div className="space-y-4">
        <InputText
          label="รหัสโรงพยาบาล (5 หลัก)" inputMode="numeric" maxLength={5} placeholder="เช่น 11301"
          value={form.code} onChange={e => set({ code: e.target.value.replace(/\D/g, '') })} maxWidth="full"
        />
        <InputText
          label="ชื่อโรงพยาบาล" placeholder="เช่น โรงพยาบาลบางเลน"
          value={form.name} onChange={e => set({ name: e.target.value })} maxWidth="full"
        />
        <Dropdown
          label="ฐานข้อมูลของโรงพยาบาล" inModal required
          options={DB_OPTIONS}
          value={form.db_type} onChange={v => set({ db_type: v as DbType })}
        />

        <button
          onClick={submit} disabled={!valid || saving}
          className="w-full rounded-lg bg-emerald-600 py-2.5 text-sm font-medium text-white cursor-pointer transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? 'กำลังบันทึก...' : 'เพิ่มโรงพยาบาลและสร้าง API key'}
        </button>
      </div>
    </Modal>
  );
}
