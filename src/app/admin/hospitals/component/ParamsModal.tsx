'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Modal } from '@/components/modal/mainModal';
import { fetchParams, ParamItem, saveParams } from '@/app/admin/hospitals/service/serviceHospitals';
import { Hospital } from '@/app/dashboard/handler/TYPE';
import { showToast } from '@/global/globalSwal';

const VALUE_RE = /^[A-Za-z0-9_.,-]*$/;

// modal ตั้งค่าตัวแปร {{key}} ของ รพ. — key ที่ report ใช้ต้องกรอกให้ครบ ไม่งั้น report นั้นไม่ถูกส่งให้ agent
export default function ParamsModal({ hospital, onClose }: {
  hospital: Hospital | null;
  onClose: () => void;
}) {
  const [items, setItems]     = useState<ParamItem[] | null>(null);
  const [values, setValues]   = useState<Record<string, string>>({});
  const [saving, setSaving]   = useState(false);
  const code = hospital?.code;

  useEffect(() => {
    if (!code) return;
    fetchParams(code).then(list => {
      setItems(list ?? []);
      setValues(Object.fromEntries((list ?? []).map(p => [p.key, p.value])));
    });
  }, [code]);

  if (!hospital) return null;

  const invalid = items?.filter(p => !VALUE_RE.test(values[p.key] ?? '')) ?? [];
  const missing = items?.filter(p => p.used_by.length > 0 && (values[p.key] ?? '') === '') ?? [];

  const submit = async () => {
    const filled = (items ?? []).map(p => [p.key, (values[p.key] ?? '').trim()] as const);
    const skipped = filled.filter(([, v]) => v === '').length;
    const params = Object.fromEntries(filled.filter(([, v]) => v !== ''));
    setSaving(true);
    const { error } = await saveParams(hospital.code, params);
    setSaving(false);
    if (error) { showToast(error, 'error'); return; }
    showToast(skipped ? `บันทึกสำเร็จ (ข้าม ${skipped} ตัวที่ยังไม่มีค่า)` : 'บันทึกตัวแปรสำเร็จ', 'success');
    onClose();
  };

  return (
    <Modal isOpen={!!hospital} onClose={onClose}
      title={`ตัวแปรของ ${hospital.name || hospital.code}`} wrapperClassName="max-w-lg">
      {items === null && <div className="h-32 animate-pulse rounded-xl bg-slate-100" />}
      {items?.length === 0 && (
        <p className="py-6 text-center text-sm font-light text-slate-500">
          ตอนนี้ไม่มี report ไหนใช้ตัวแปร — ใส่ {'{{key}}'} ใน SQL ของ report ก่อน
        </p>
      )}

      {!!items?.length && (
        <div className="space-y-3">
          <p className="text-xs font-light text-slate-500">
            ค่าที่เว้นว่างจะถูกลบ — report ที่ใช้ตัวแปรนั้นจะหยุดส่งให้ agent ของ รพ. นี้{' '}
            <Link href="/admin/params" className="text-emerald-700 underline">ตั้งค่าทุก รพ. ทีเดียว</Link>
          </p>
          {items.map(p => {
            const v = values[p.key] ?? '';
            const bad = !VALUE_RE.test(v);
            const miss = p.used_by.length > 0 && v === '';
            const drop = p.used_by.length === 0 && v === '';
            const remove = () => {
              setItems(s => (s ?? []).filter(x => x.key !== p.key));
              setValues(s => { const n = { ...s }; delete n[p.key]; return n; });
            };
            return (
              <div key={p.key} className="rounded-xl border border-slate-200 p-3">
                <div className="mb-1.5 flex flex-wrap items-center gap-2">
                  <code className="rounded bg-amber-50 px-1.5 py-0.5 text-xs font-mono text-amber-800">{`{{${p.key}}}`}</code>
                  <span className="flex-1 text-xs font-light text-slate-500">
                    {p.used_by.length ? `ใช้ใน: ${p.used_by.join(', ')}` : 'ไม่มี report ใช้แล้ว'}
                  </span>
                  {p.used_by.length === 0 && (
                    <button onClick={remove} title="เอาแถวนี้ออก"
                      className="cursor-pointer text-slate-300 transition-colors hover:text-red-500">
                      <span className="material-symbols-outlined text-base">close</span>
                    </button>
                  )}
                </div>
                <input
                  value={v}
                  onChange={e => setValues(s => ({ ...s, [p.key]: e.target.value }))}
                  placeholder="เช่น ER01 หรือ 000,011"
                  className={`w-full rounded-lg border px-3 py-2 font-mono text-sm focus:outline-none focus:ring-1 ${
                    bad ? 'border-red-300 focus:border-red-500 focus:ring-red-500'
                        : miss ? 'border-amber-300 focus:border-amber-500 focus:ring-amber-500'
                               : 'border-slate-200 focus:border-emerald-500 focus:ring-emerald-500'}`}
                />
                {bad && <p className="mt-1 text-xs text-red-600">ใช้ได้เฉพาะ a-z A-Z 0-9 _ . , -</p>}
                {miss && !bad && <p className="mt-1 text-xs text-amber-600">ยังไม่ได้ตั้ง — report ที่ใช้จะไม่ถูกส่งให้ รพ. นี้</p>}
                {drop && !bad && <p className="mt-1 text-xs text-slate-400">ยังว่าง — ตัวแปรที่ไม่มีค่าจะไม่ถูกบันทึก</p>}
              </div>
            );
          })}
        </div>
      )}

      {!!items?.length && (
        <button onClick={submit} disabled={saving || invalid.length > 0}
          className="mt-4 w-full rounded-lg bg-emerald-600 py-2.5 text-sm font-medium text-white cursor-pointer transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50">
          {saving ? 'กำลังบันทึก...' : missing.length ? `บันทึก (ยังขาด ${missing.length} ตัว)` : 'บันทึก'}
        </button>
      )}
    </Modal>
  );
}
