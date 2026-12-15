import { API_BASE_URL, API_ENDPOINTS } from '@/global/globalApi';
import { apiFetch } from '@/global/globalAuth';

export type DbType = 'postgres' | 'mysql' | 'sqlserver';

export interface CreateHospitalForm {
  code:    string; // 5 หลัก
  name:    string;
  db_type: DbType;
}

interface Result { error: string; apiKey: string }

// error '' = สำเร็จ (response null = เด้งไป login แล้ว ถือว่าไม่มี error)
async function send(method: string, path: string, body?: unknown): Promise<Result> {
  try {
    const res = await apiFetch(`${API_BASE_URL}${path}`, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!res) return { error: '', apiKey: '' };
    const json = await res.json().catch(() => null);
    return res.ok && json?.success
      ? { error: '', apiKey: json.api_key ?? '' }
      : { error: json?.message || `เซิร์ฟเวอร์ตอบ ${res.status}`, apiKey: '' };
  } catch {
    return { error: 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้', apiKey: '' };
  }
}

// คืน apiKey ที่ backend แสดงให้ครั้งเดียว
export const createHospital = (form: CreateHospitalForm) =>
  send('POST', API_ENDPOINTS.ADMIN.HOSPITALS, form);

export const regenerateKey = (code: string) =>
  send('POST', API_ENDPOINTS.ADMIN.HOSPITAL_KEY(code));

export const updateHospital = (code: string, patch: { db_type?: DbType; active?: boolean }) =>
  send('PATCH', API_ENDPOINTS.ADMIN.HOSPITAL(code), patch);
