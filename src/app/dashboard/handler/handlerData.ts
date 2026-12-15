import { History, Report, ReportConfig, Row } from '@/app/dashboard/handler/TYPE';

// agent ที่ไม่ติดต่อเข้ามาเกินนี้ถือว่าออฟไลน์
export const ONLINE_WITHIN_MS = 10 * 60 * 1000;

const toNumber = (v: unknown): number | null => {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v))) return Number(v);
  return null;
};

// column ที่เป็นค่าหลักของ report: ใช้ config.value ถ้ามี ไม่งั้นเอา column ตัวเลขตัวแรก
export const pickField = (config: ReportConfig, rowsList: (Row[] | null)[]): string | null => {
  if (config.value) return config.value;
  const first = rowsList.find(rows => rows?.length)?.[0];
  if (!first) return null;
  return Object.keys(first).find(k => toNumber(first[k]) !== null) ?? null;
};

// ค่าตัวเลขของ รพ. หนึ่ง: ผลรวมของ column หลัก (ไม่มี column ตัวเลข = จำนวนแถว) — null = ยังไม่ส่ง
export const rowsValue = (rows: Row[] | null, field: string | null): number | null => {
  if (!rows) return null;
  if (!field) return rows.length;
  return rows.reduce((sum, r) => sum + (toNumber(r[field]) ?? 0), 0);
};

export const formatNumber = (n: number) => n.toLocaleString('th-TH', { maximumFractionDigits: 2 });

export const formatCell = (v: unknown): string => {
  if (v === null || v === undefined) return '-';
  if (typeof v === 'number') return formatNumber(v);
  if (typeof v === 'object') return JSON.stringify(v);
  return String(v);
};

export const isOnline = (lastSeen: string | null, now: number) =>
  !!lastSeen && now - new Date(lastSeen).getTime() <= ONLINE_WITHIN_MS;

// "3 นาทีที่แล้ว"
export const timeAgo = (iso: string | null, now: number): string => {
  if (!iso) return 'ยังไม่เคย';
  const sec = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 1000));
  if (sec < 60)    return 'เมื่อสักครู่';
  if (sec < 3600)  return `${Math.floor(sec / 60)} นาทีที่แล้ว`;
  if (sec < 86400) return `${Math.floor(sec / 3600)} ชั่วโมงที่แล้ว`;
  return `${Math.floor(sec / 86400)} วันที่แล้ว`;
};

// "14 ธ.ค. 69 16:00"
export const formatDateTime = (iso: string | null): string =>
  iso
    ? new Date(iso).toLocaleString('th-TH', { day: 'numeric', month: 'short', year: '2-digit', hour: '2-digit', minute: '2-digit' })
    : '-';

// "2026-12-14" → "14 ธ.ค."
export const formatDay = (ymd: string): string =>
  new Date(`${ymd}T00:00:00`).toLocaleDateString('th-TH', { day: 'numeric', month: 'short' });

// รวมค่าของประวัติเป็นจุดรายวัน (ผลรวมทุก รพ. ในแต่ละวัน) เรียงวันที่น้อย→มาก
export const historyToPoints = (history: History[], report: Report): { date: string; value: number }[] => {
  const field = pickField(report.config, history.map(h => h.data));
  const byDate = new Map<string, number>();
  history.forEach(h => byDate.set(h.snap_date, (byDate.get(h.snap_date) ?? 0) + (rowsValue(h.data, field) ?? 0)));
  return [...byDate].sort(([a], [b]) => a.localeCompare(b)).map(([date, value]) => ({ date, value }));
};
