'use client';

import { useState } from 'react';
import PageHeader, { EmptyState, ErrorBanner } from '@/app/dashboard/component/PageHeader';
import { fetchParamsMatrix, saveParamsMatrix } from '@/app/admin/params/service/serviceParams';
import { useAutoLoad } from '@/app/dashboard/handler/useAutoLoad';
import { showToast } from '@/global/globalSwal';

const VALUE_RE = /^[A-Za-z0-9_.,-]*$/;

type Cells = Record<string, Record<string, string>>; // cells[key][hosp_code]

// หน้าตั้งค่าตัวแปร {{key}} แบบ matrix — key ดึงจาก SQL ของ report ที่เปิดอยู่อัตโนมัติ กรอกค่าทุก รพ. ในจอเดียว
export default function AdminParamsPage() {
  const { data: matrix, error, loadedAt, loading, reload } = useAutoLoad(fetchParamsMatrix);
  const [cells, setCells]   = useState<Cells | null>(null);
  const [saving, setSaving] = useState(false);

  // เติม cells ครั้งแรกที่ matrix โหลดเสร็จ (adjust-state-during-render)
  if (matrix && cells === null) {
    const init: Cells = {};
    for (const k of matrix.keys) {
      init[k.key] = { ...matrix.values[k.key] };
    }
    setCells(init);
  }
  if (!matrix && cells !== null) setCells(null);

  const hosps = matrix?.hospitals ?? [];
  const keys  = matrix?.keys ?? [];

  const cell = (key: string, code: string) => cells?.[key]?.[code] ?? '';
  const setCell = (key: string, code: string, v: string) =>
    setCells(s => ({ ...s, [key]: { ...s?.[key], [code]: v } }));

  // จำนวนช่องที่เปลี่ยนจากค่าเดิม + ช่องที่ค่าผิดกฎ
  const dirty = keys.reduce((n, k) =>
    n + hosps.filter(h => cell(k.key, h.code) !== (matrix?.values[k.key]?.[h.code] ?? '')).length, 0);
  const invalidCount = keys.reduce((n, k) =>
    n + hosps.filter(h => !VALUE_RE.test(cell(k.key, h.code))).length, 0);
  // key ที่ report ใช้ แต่ รพ. ไหนยังไม่ได้ตั้ง → เตือน (ไม่บล็อกการบันทึก)
  const missingOf = (code: string) =>
    keys.filter(k => k.used_by.length > 0 && cell(k.key, code) === '').length;

  const submit = async () => {
    const values: Record<string, Record<string, string>> = {};
    for (const h of hosps) {
      values[h.code] = {};
      for (const k of keys) {
        const v = cell(k.key, h.code).trim();
        if (v !== '') values[h.code][k.key] = v;
      }
    }
    setSaving(true);
    const err = await saveParamsMatrix(values);
    setSaving(false);
    if (err) { showToast(err, 'error'); return; }
    showToast('บันทึกตัวแปรสำเร็จ', 'success');
    setCells(null);
    reload();
  };

  return (
    <>
      <PageHeader title="ตัวแปร report" subtitle="ค่า {{key}} ที่ query ใช้ แยกตามโรงพยาบาล — ช่องว่าง = รพ. นั้นไม่ได้ report ที่ใช้ตัวแปรนั้น" loadedAt={loadedAt} onReload={reload} />
      <ErrorBanner message={error} />

      {loading && <div className="h-48 animate-pulse rounded-2xl bg-slate-100" />}
      {matrix && keys.length === 0 && (
        <EmptyState icon="tune" text="ยังไม่มีตัวแปร — ใส่ {{key}} ใน SQL ของ report ก่อน ตัวแปรจะโผล่ที่นี่อัตโนมัติ" />
      )}

      {!!keys.length && (
        <>
          <div className="mb-4 flex items-center justify-between gap-3">
            <p className="text-xs font-light text-slate-500">
              เครื่องหมาย <span className="text-amber-600">!</span> ใต้ชื่อ รพ. = ยังขาดค่าตัวแปรที่ report ใช้
            </p>
            <button onClick={submit} disabled={saving || dirty === 0 || invalidCount > 0}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white whitespace-nowrap cursor-pointer transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50">
              {saving ? 'กำลังบันทึก...' : dirty ? `บันทึก (${dirty} ช่อง)` : 'บันทึก'}
            </button>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs text-slate-500">
                <tr>
                  <th className="sticky left-0 bg-slate-50 px-4 py-3 font-medium">ตัวแปร</th>
                  {hosps.map(h => (
                    <th key={h.code} className="px-3 py-3 font-medium">
                      <div className="whitespace-nowrap">{h.code}</div>
                      <div className={`max-w-32 truncate font-light ${h.active ? '' : 'text-slate-300'}`} title={h.name ?? ''}>
                        {h.name || '-'}{!h.active && ' (ระงับ)'}
                      </div>
                      {missingOf(h.code) > 0 && (
                        <div className="mt-0.5 text-amber-600" title={`ขาด ${missingOf(h.code)} ตัวแปร`}>! ขาด {missingOf(h.code)}</div>
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {keys.map(k => (
                  <tr key={k.key}>
                    <td className="sticky left-0 bg-white px-4 py-3">
                      <code className="rounded bg-amber-50 px-1.5 py-0.5 text-xs font-mono text-amber-800 whitespace-nowrap">{`{{${k.key}}}`}</code>
                      <div className="mt-0.5 max-w-44 text-xs font-light text-slate-500">
                        {k.used_by.length ? `ใช้ใน: ${k.used_by.join(', ')}` : 'ไม่มี report ใช้แล้ว'}
                      </div>
                    </td>
                    {hosps.map(h => {
                      const v = cell(k.key, h.code);
                      const bad = !VALUE_RE.test(v);
                      const miss = k.used_by.length > 0 && v === '';
                      return (
                        <td key={h.code} className="px-2 py-2">
                          <input
                            value={v}
                            onChange={e => setCell(k.key, h.code, e.target.value)}
                            placeholder="—"
                            title={bad ? 'ใช้ได้เฉพาะ a-z A-Z 0-9 _ . , -' : miss ? 'ว่าง = รพ. นี้ไม่ได้ report ที่ใช้ตัวแปรนี้' : ''}
                            className={`w-32 rounded-lg border px-2 py-1.5 font-mono text-xs focus:outline-none focus:ring-1 ${
                              bad ? 'border-red-300 focus:border-red-500 focus:ring-red-500'
                                  : miss ? 'border-amber-200 bg-amber-50/40 focus:border-amber-500 focus:ring-amber-500'
                                         : 'border-slate-200 focus:border-emerald-500 focus:ring-emerald-500'}`}
                          />
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}
