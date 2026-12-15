'use client';

import { useEffect, useMemo, useState } from 'react';
import { Modal } from '@/components/modal/mainModal';
import { InputText } from '@/components/input/text/mainInputText';
import Dropdown from '@/components/dropdown/mainDropdown';
import { AdminReport, createReport, ReportForm, updateReport } from '@/app/admin/reports/service/serviceReports';
import { DisplayType } from '@/app/dashboard/handler/TYPE';
import { fetchHospitals } from '@/app/dashboard/service/serviceDashboard';
import { showToast } from '@/global/globalSwal';

export const DISPLAY_OPTIONS: { value: DisplayType; label: string }[] = [
  { value: 'number', label: 'ตัวเลข (number)' },
  { value: 'table',  label: 'ตาราง (table)' },
  { value: 'bar',    label: 'แท่ง (bar)' },
  { value: 'line',   label: 'เส้น (line)' },
];

const EMPTY: ReportForm = {
  name: '', description: '', category: '', display_type: 'table',
  value: '', unit: '', columns_text: '', pivot: '', sort_order: 0, active: true,
  query: '', query_mysql: '', query_mssql: '',
};

const inputCls = 'w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500';
const sqlCls = `${inputCls} font-mono text-xs leading-5 bg-slate-50 min-h-24`;

// ดึง {{key}} จาก SQL ทั้ง 3 ช่องมาโชว์ — เตือน admin ว่า รพ. ต้องตั้งค่าอะไรบ้าง
function extractKeys(...queries: string[]) {
  const seen = new Set<string>();
  for (const q of queries) {
    for (const m of q.matchAll(/\{\{\s*(\w+)\s*\}\}/g)) seen.add(m[1]);
  }
  return [...seen].sort();
}

function SqlArea({ label, required, hint, value, onChange }: {
  label: string; required?: boolean; hint?: string;
  value: string; onChange: (v: string) => void;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-bold text-gray-700">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      <textarea value={value} onChange={e => onChange(e.target.value)} rows={4}
        spellCheck={false} placeholder="SELECT ..." className={sqlCls} />
      {hint && <p className="mt-1 text-xs font-light text-slate-500">{hint}</p>}
    </div>
  );
}

// ฟอร์มเพิ่ม/แก้ report — initial = ข้อมูลเดิมตอนแก้ไข
export default function ReportFormModal({ isOpen, onClose, onSaved, initial }: {
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
  initial: AdminReport | null;
}) {
  const editing = initial !== null;
  const [form, setForm] = useState<ReportForm>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [dialects, setDialects] = useState<Set<string>>(new Set());

  // db_type ที่มี รพ. ใช้อยู่จริง → query ของ dialect นั้นบังคับ (ฝั่ง server ดักอีกชั้น)
  useEffect(() => {
    if (!isOpen) return;
    fetchHospitals().then(hs => {
      if (hs) setDialects(new Set(hs.map(h => h.db_type)));
    });
  }, [isOpen]);
  const needMysql = dialects.has('mysql');
  const needMssql = dialects.has('sqlserver');

  // เติมค่าเดิมครั้งแรกที่ modal เปิด (initial มาทีหลังตอนกดแก้ไข)
  if (isOpen && !loaded) {
    setForm(editing ? {
      name: initial.name ?? '', description: initial.description ?? '',
      category: initial.category ?? '', display_type: initial.display_type,
      value: initial.config.value ?? '', unit: initial.config.unit ?? '',
      columns_text: (initial.config.columns ?? []).join(', '), pivot: initial.config.pivot ?? '',
      sort_order: initial.sort_order, active: initial.active,
      query: initial.query, query_mysql: initial.query_mysql ?? '', query_mssql: initial.query_mssql ?? '',
    } : EMPTY);
    setLoaded(true);
  }
  if (!isOpen && loaded) setLoaded(false);

  const set = (patch: Partial<ReportForm>) => setForm(f => ({ ...f, ...patch }));
  const keys = useMemo(() => extractKeys(form.query, form.query_mysql, form.query_mssql),
    [form.query, form.query_mysql, form.query_mssql]);
  const valid = form.name.trim() !== '' && form.query.trim() !== ''
    && (!needMysql || form.query_mysql.trim() !== '')
    && (!needMssql || form.query_mssql.trim() !== '');

  const submit = async () => {
    setSaving(true);
    const { error } = editing ? await updateReport(initial.id, form) : await createReport(form);
    setSaving(false);
    if (error) { showToast(error, 'error'); return; }
    setForm(EMPTY);
    showToast(editing ? 'บันทึกการแก้ไขสำเร็จ' : 'เพิ่ม report สำเร็จ', 'success');
    onSaved();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose}
      title={editing ? `แก้ไข report #${initial.id}` : 'เพิ่ม report'} wrapperClassName="max-w-2xl">
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <InputText label="ชื่อ report" placeholder="เช่น จำนวนผู้ป่วยนอกสะสม"
            value={form.name} onChange={e => set({ name: e.target.value })} maxWidth="full" />
          <InputText label="หมวด (category)" placeholder="เช่น OPD, IPD, ER"
            value={form.category} onChange={e => set({ category: e.target.value })} maxWidth="full" />
        </div>
        <InputText label="คำอธิบาย" placeholder="อธิบายสั้นๆ ว่า report นี้แสดงอะไร"
          value={form.description} onChange={e => set({ description: e.target.value })} maxWidth="full" />

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Dropdown label="รูปแบบแสดงผล" inModal required
            options={DISPLAY_OPTIONS} value={form.display_type}
            onChange={v => set({ display_type: v as DisplayType })} />
          <InputText label="column ค่าหลัก" placeholder="เช่น total"
            value={form.value} onChange={e => set({ value: e.target.value })} maxWidth="full" />
          <InputText label="หน่วย" placeholder="เช่น คน, ราย"
            value={form.unit} onChange={e => set({ unit: e.target.value })} maxWidth="full" />
          <InputText label="ลำดับ" type="number" inputMode="numeric"
            value={form.sort_order} onChange={e => set({ sort_order: Number(e.target.value) || 0 })} maxWidth="full" />
        </div>

        {form.display_type === 'table' && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 rounded-xl border border-slate-100 bg-slate-50/50 p-3">
            <InputText label="ลำดับคอลัมน์ (เว้นได้)" placeholder="เช่น seg, n_use, avg_min"
              value={form.columns_text} onChange={e => set({ columns_text: e.target.value })} maxWidth="full" />
            <InputText label="หมุนตารางด้วย column (เว้นได้)" placeholder="เช่น seg → แถว=รพ. คอลัมน์=ค่า seg"
              value={form.pivot} onChange={e => set({ pivot: e.target.value })} maxWidth="full" />
          </div>
        )}

        <SqlArea label="SQL — PostgreSQL" required value={form.query} onChange={v => set({ query: v })}
          hint="บังคับ: ต้องเป็น SELECT เท่านั้น ห้ามมี ; — ใช้ {{key}} เป็นตัวแปรที่แตกต่างกันต่อ รพ." />
        <SqlArea label="SQL — MySQL / MariaDB" required={needMysql} value={form.query_mysql} onChange={v => set({ query_mysql: v })}
          hint={needMysql ? 'บังคับ — มี รพ. ที่ใช้ mysql อยู่ในระบบ' : 'ว่างได้ — ไม่มี รพ. ใช้ mysql ในระบบตอนนี้'} />
        <SqlArea label="SQL — SQL Server" required={needMssql} value={form.query_mssql} onChange={v => set({ query_mssql: v })}
          hint={needMssql ? 'บังคับ — มี รพ. ที่ใช้ sqlserver อยู่ในระบบ' : 'ว่างได้ — ไม่มี รพ. ใช้ sqlserver ในระบบตอนนี้'} />

        {keys.length > 0 && (
          <div className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
            ตัวแปรที่ใช้ (รพ. ต้องตั้งค่าให้ครบใน hospital_params ไม่งั้นจะไม่ได้ report นี้):{' '}
            {keys.map(k => <code key={k} className="mx-0.5 rounded bg-amber-100 px-1.5 py-0.5 font-mono">{`{{${k}}}`}</code>)}
          </div>
        )}

        <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
          <input type="checkbox" checked={form.active} onChange={e => set({ active: e.target.checked })}
            className="h-4 w-4 rounded border-slate-300 accent-emerald-600" />
          เปิดใช้งาน (ส่งให้ agent และแสดงบน dashboard)
        </label>

        <button onClick={submit} disabled={!valid || saving}
          className="w-full rounded-lg bg-emerald-600 py-2.5 text-sm font-medium text-white cursor-pointer transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50">
          {saving ? 'กำลังบันทึก...' : editing ? 'บันทึกการแก้ไข' : 'เพิ่ม report'}
        </button>
      </div>
    </Modal>
  );
}
