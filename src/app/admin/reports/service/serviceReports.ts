import { API_BASE_URL, API_ENDPOINTS } from '@/global/globalApi';
import { apiFetch } from '@/global/globalAuth';
import { DisplayType, ReportConfig } from '@/app/dashboard/handler/TYPE';

// report เต็ม record สำหรับหน้าจัดการ (รวม SQL ทั้ง 3 dialect)
export interface AdminReport {
  id:           number;
  name:         string | null;
  description:  string | null;
  category:     string | null;
  display_type: DisplayType;
  config:       ReportConfig;
  sort_order:   number;
  active:       boolean;
  query:        string;
  query_mysql:  string | null;
  query_mssql:  string | null;
  param_keys:   string[]; // {{key}} ที่ query ใช้ — รพ. ต้องตั้งใน hospital_params ให้ครบ
}

export interface ReportForm {
  name:         string;
  description:  string;
  category:     string;
  display_type: DisplayType;
  value:        string; // config.value — ชื่อ column ค่าหลัก
  unit:         string; // config.unit — หน่วย
  columns_text: string; // config.columns — ลำดับคอลัมน์ตาราง คั่นด้วย , (เฉพาะ table)
  pivot:        string; // config.pivot — ชื่อ column ที่หมุนเป็นคอลัมน์ (เฉพาะ table)
  sort_order:   number;
  active:       boolean;
  query:        string;
  query_mysql:  string;
  query_mssql:  string;
}

interface Result { error: string }

async function send(method: string, path: string, body?: unknown): Promise<Result> {
  try {
    const res = await apiFetch(`${API_BASE_URL}${path}`, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!res) return { error: '' };
    const json = await res.json().catch(() => null);
    return res.ok && json?.success
      ? { error: '' }
      : { error: json?.message || `เซิร์ฟเวอร์ตอบ ${res.status}` };
  } catch {
    return { error: 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้' };
  }
}

// แปลงฟอร์ม → body ที่ backend รับ (description/category/query_mysql/mssql ว่าง = null)
function toBody(f: ReportForm) {
  const config: ReportConfig = {};
  if (f.value.trim()) config.value = f.value.trim();
  if (f.unit.trim())  config.unit  = f.unit.trim();
  const columns = f.columns_text.split(',').map(s => s.trim()).filter(Boolean);
  if (columns.length)  config.columns = columns;
  if (f.pivot.trim())  config.pivot   = f.pivot.trim();
  const orNull = (s: string) => s.trim() === '' ? null : s.trim();
  return {
    name:         f.name.trim(),
    description:  orNull(f.description),
    category:     orNull(f.category),
    display_type: f.display_type,
    config,
    sort_order:   f.sort_order,
    active:       f.active,
    query:        f.query.trim(),
    query_mysql:  orNull(f.query_mysql),
    query_mssql:  orNull(f.query_mssql),
  };
}

export const fetchReports = async (): Promise<AdminReport[] | null> => {
  const res = await apiFetch(`${API_BASE_URL}${API_ENDPOINTS.ADMIN.REPORTS}`);
  if (!res || !res.ok) return null;
  return res.json();
};

export const createReport = (f: ReportForm) => send('POST',   API_ENDPOINTS.ADMIN.REPORTS,    toBody(f));
export const updateReport = (id: number, f: ReportForm) => send('PATCH', API_ENDPOINTS.ADMIN.REPORT(id), toBody(f));
export const deleteReport = (id: number) => send('DELETE', API_ENDPOINTS.ADMIN.REPORT(id));
