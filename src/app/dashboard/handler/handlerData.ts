import { History, Report, ReportConfig, Row } from '@/app/dashboard/handler/TYPE';

// agent ที่ไม่ติดต่อเข้ามาเกินนี้ถือว่าออฟไลน์
export const ONLINE_WITHIN_MS = 10 * 60 * 1000;

const toNumber = (v: unknown): number | null => {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v))) return Number(v);
  return null;
};

// column ที่เป็นค่าหลักของ report: ใช้ config.value ถ้ามี ไม่งั้นเอา column ตัวเลขตัวแรก (ข้าม column pivot — ค่าในนั้นอาจหน้าตาเป็นตัวเลข เช่น รหัสโรค "9357")
export const pickField = (config: ReportConfig, rowsList: (Row[] | null)[]): string | null => {
  if (config.value) return config.value;
  const first = rowsList.find(rows => rows?.length)?.[0];
  if (!first) return null;
  return Object.keys(first).find(k => k !== config.pivot && toNumber(first[k]) !== null) ?? null;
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

export interface HistoryMatrix {
  catCol:   string;        // column ที่ใช้เป็นชื่อแถว (หมวด)
  valueCol: string | null; // column ค่าตัวเลข (null = นับแถว)
  cats:     string[];      // แถว = ค่าที่เจอใน catCol
  dates:    string[];      // คอลัมน์ = วันที่ เรียงน้อย→มาก
  cells:    Map<string, number>; // key `${cat} ${date}` — เลือกทุก รพ. = รวมกันแล้ว
}

const K = ''; // ตัวคั่น key ใน cells — ไม่ชนกับข้อความไทยแน่นอน
export const matrixCell = (m: HistoryMatrix, cat: string, date: string) => m.cells.get(cat + K + date);

// เมทริกซ์ หมวด × วันที่ สำหรับ history ของ report แบบตาราง — คืน null ถ้าไม่มี column หมวดให้ group
export const historyToMatrix = (history: History[], report: Report): HistoryMatrix | null => {
  const allRows = history.flatMap(h => h.data ?? []);
  if (!allRows.length) return null;

  const keys = Object.keys(allRows[0]);
  const catCol = report.config.pivot && keys.includes(report.config.pivot)
    ? report.config.pivot
    : keys.find(k => allRows.some(r => typeof r[k] === 'string' && toNumber(r[k]) === null)) ?? null;
  // ห้าม valueCol = catCol (column หมวดอาจมีค่าหน้าตาตัวเลข เช่น รหัสโรค "9357") — เดาจากทุกแถวไม่ใช่แค่แถวแรก
  const valueCol = report.config.value
    ?? keys.find(k => k !== catCol && allRows.some(r => toNumber(r[k]) !== null)) ?? null;
  if (!catCol || catCol === valueCol) return null;

  const cats  = [...new Set(allRows.map(r => String(r[catCol] ?? '-')))];
  const dates = [...new Set(history.map(h => h.snap_date))].sort();
  const cells = new Map<string, number>();
  for (const h of history)
    for (const r of h.data ?? []) {
      const k = String(r[catCol] ?? '-') + K + h.snap_date;
      cells.set(k, (cells.get(k) ?? 0) + (valueCol ? (toNumber(r[valueCol]) ?? 0) : 1));
    }
  return { catCol, valueCol, cats, dates, cells };
};
