import { API_BASE_URL, API_ENDPOINTS } from '@/global/globalApi';
import { apiFetch } from '@/global/globalAuth';
import { AdminUser, CreateUserForm } from '@/app/admin/users/handler/TYPE';

async function getJson<T>(path: string): Promise<T | null> {
  const res = await apiFetch(`${API_BASE_URL}${path}`);
  if (!res) return null;
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.success) throw new Error(json?.message || `เซิร์ฟเวอร์ตอบ ${res.status}`);
  return json as T;
}

// คืน '' = สำเร็จ, ข้อความ = error (null response = เด้งไป login แล้ว)
async function send(method: string, path: string, body: unknown): Promise<string> {
  try {
    const res = await apiFetch(`${API_BASE_URL}${path}`, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res) return '';
    const json = await res.json().catch(() => null);
    return res.ok && json?.success ? '' : (json?.message || `เซิร์ฟเวอร์ตอบ ${res.status}`);
  } catch {
    return 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้';
  }
}

export const fetchUsers = async () =>
  (await getJson<{ data: AdminUser[] }>(API_ENDPOINTS.USERS.LIST))?.data ?? null;

export const createUser = (form: CreateUserForm) =>
  send('POST', API_ENDPOINTS.USERS.CREATE, form);

// patch ตัวอย่าง { role: 'admin' }, { is_active: false }, { hosp_code: '' } (= เห็นทุก รพ.)
export const updateUser = (id: number, patch: { role?: string; is_active?: boolean; hosp_code?: string }) =>
  send('PATCH', API_ENDPOINTS.USERS.UPDATE(id), patch);
