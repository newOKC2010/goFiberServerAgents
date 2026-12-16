import { API_BASE_URL, API_ENDPOINTS } from '@/global/globalApi';
import { apiFetch } from '@/global/globalAuth';
import { History, Hospital, Report, Result } from '@/app/dashboard/handler/TYPE';

// null = token หมดอายุ กำลังเด้งไปหน้า login (apiFetch จัดการให้) — ไม่ต้องทำอะไรต่อ
async function getJson<T>(path: string): Promise<T | null> {
  const res = await apiFetch(`${API_BASE_URL}${path}`);
  if (!res) return null;
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.success) throw new Error(json?.message || `เซิร์ฟเวอร์ตอบ ${res.status}`);
  return json as T;
}

export const fetchReports = async () =>
  (await getJson<{ data: Report[] }>(API_ENDPOINTS.DASHBOARD.REPORTS))?.data ?? null;

export const fetchResults = async (reportId: number) =>
  (await getJson<{ data: Result[] }>(API_ENDPOINTS.DASHBOARD.REPORT(reportId)))?.data ?? null;

export const fetchHistory = async (reportId: number, days: number, hospCode = '') =>
  (await getJson<{ data: History[] }>(API_ENDPOINTS.DASHBOARD.HISTORY(reportId, days, hospCode)))?.data ?? null;

export const fetchHistoryRange = async (reportId: number, from: string, to: string, hospCode = '') =>
  (await getJson<{ data: History[] }>(API_ENDPOINTS.DASHBOARD.HISTORY_RANGE(reportId, from, to, hospCode)))?.data ?? null;

export const fetchHospitals = async () =>
  (await getJson<{ data: Hospital[] }>(API_ENDPOINTS.DASHBOARD.HOSPITALS))?.data ?? null;
