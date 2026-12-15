import { API_BASE_URL, API_ENDPOINTS } from '@/global/globalApi';
import { apiFetch } from '@/global/globalAuth';
import { ParamItem } from '@/app/admin/hospitals/service/serviceHospitals';

// ตาราง ตัวแปร × รพ. ทั้งระบบ
export interface ParamsMatrix {
  keys:      Omit<ParamItem, 'value'>[];
  hospitals: { code: string; name: string | null; active: boolean }[];
  values:    Record<string, Record<string, string>>; // values[key][hosp_code]
}

export const fetchParamsMatrix = async (): Promise<ParamsMatrix | null> => {
  const res = await apiFetch(`${API_BASE_URL}${API_ENDPOINTS.ADMIN.PARAMS}`);
  if (!res || !res.ok) return null;
  return res.json();
};

// values[hosp_code][key] — แทนที่ params ของทุก รพ. ที่ส่งไป (cell ว่าง = ลบ)
export const saveParamsMatrix = async (values: Record<string, Record<string, string>>): Promise<string> => {
  try {
    const res = await apiFetch(`${API_BASE_URL}${API_ENDPOINTS.ADMIN.PARAMS}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ values }),
    });
    if (!res) return '';
    const json = await res.json().catch(() => null);
    return res.ok && json?.success ? '' : json?.message || `เซิร์ฟเวอร์ตอบ ${res.status}`;
  } catch {
    return 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้';
  }
};
