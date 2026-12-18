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

// ─── ตัวแปร {{key}} ของ รพ. ────────────────────────────────────

export interface ParamItem {
  key:     string;
  value:   string;   // '' = ยังไม่ได้ตั้ง → report ที่ใช้จะไม่ถูกส่งให้ agent
  used_by: string[]; // ชื่อ report ที่ใช้ {{key}} นี้ (ว่าง = ไม่มี report ใช้แล้ว)
}

export const fetchParams = async (code: string): Promise<ParamItem[] | null> => {
  const res = await apiFetch(`${API_BASE_URL}${API_ENDPOINTS.ADMIN.HOSPITAL_PARAMS(code)}`);
  if (!res || !res.ok) return null;
  return res.json();
};

// แทนที่ params ทั้งหมด — key ที่ไม่ส่งไปจะถูกลบ
export const saveParams = (code: string, params: Record<string, string>) =>
  send('PUT', API_ENDPOINTS.ADMIN.HOSPITAL_PARAMS(code), { params });

// ─── agent release (exe ที่ agent ทุก รพ. ดึงไปอัปเดตตัวเอง) ────

export interface AgentRelease { version: string; sha256: string }

export const fetchAgentRelease = async (): Promise<AgentRelease | null> => {
  const res = await apiFetch(`${API_BASE_URL}${API_ENDPOINTS.ADMIN.AGENT}`);
  if (!res || !res.ok) return null;
  const json = await res.json().catch(() => null);
  return json?.data ?? null;
};

// upload exe เวอร์ชันใหม่ — multipart (ไม่ตั้ง Content-Type เอง ให้ browser ใส่ boundary)
export const uploadAgent = async (version: string, file: File): Promise<Result> => {
  try {
    const fd = new FormData();
    fd.append('version', version);
    fd.append('file', file);
    const res = await apiFetch(`${API_BASE_URL}${API_ENDPOINTS.ADMIN.AGENT}`, { method: 'POST', body: fd });
    if (!res) return { error: '', apiKey: '' };
    const json = await res.json().catch(() => null);
    return res.ok && json?.success
      ? { error: '', apiKey: '' }
      : { error: json?.message || `เซิร์ฟเวอร์ตอบ ${res.status}`, apiKey: '' };
  } catch {
    return { error: 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้', apiKey: '' };
  }
};
