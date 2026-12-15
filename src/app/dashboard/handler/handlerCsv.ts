import { History, Result } from '@/app/dashboard/handler/TYPE';

const escape = (v: unknown) => {
  const s = v == null ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

// BOM นำหน้าเพื่อให้ Excel เปิดภาษาไทยถูก
export const toCsv = (headers: string[], rows: unknown[][]): string =>
  '﻿' + [headers, ...rows].map(r => r.map(escape).join(',')).join('\r\n');

export const downloadCsv = (filename: string, csv: string) => {
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

const unionKeys = (rowsList: (Record<string, unknown>[] | null)[]) =>
  [...new Set(rowsList.flatMap(rows => rows?.flatMap(Object.keys) ?? []))];

// ผลล่าสุด → CSV (รพ. ที่ยังไม่ส่งออกมาเป็นแถวค่าว่าง)
export const resultsToCsv = (results: Result[]): string => {
  const keys = unionKeys(results.map(r => r.data));
  return toCsv(
    ['hosp_code', 'hosp_name', ...keys],
    results.flatMap(r =>
      r.data?.length
        ? r.data.map(d => [r.hosp_code, r.hosp_name ?? '', ...keys.map(k => d[k])])
        : [[r.hosp_code, r.hosp_name ?? '', ...keys.map(() => '')]]),
  );
};

// ประวัติย้อนหลัง → CSV
export const historyToCsv = (history: History[]): string => {
  const keys = unionKeys(history.map(h => h.data));
  return toCsv(
    ['snap_date', 'hosp_code', ...keys],
    history.flatMap(h => (h.data ?? []).map(d => [h.snap_date, h.hosp_code, ...keys.map(k => d[k])])),
  );
};
