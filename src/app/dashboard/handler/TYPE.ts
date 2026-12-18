// ตรงกับ response ของ backend /dashboard/*

export type Row = Record<string, unknown>;

export type DisplayType = 'number' | 'table' | 'bar' | 'line';

export interface ReportConfig {
  value?:   string;   // ชื่อ column ที่เป็นค่าหลัก เช่น "total"
  unit?:    string;   // หน่วย เช่น "คน"
  columns?: string[]; // ลำดับคอลัมน์ในตาราง (ไม่ครบ = ที่เหลือต่อท้าย) — แก้ปัญหาลำดับตาม JSON key
  pivot?:   string;   // ชื่อ column ที่หมุนเป็นคอลัมน์ — ตารางกลายเป็น รพ. × ค่าใน column นั้น (cell = config.value)
}

export interface Report {
  id:           number;
  name:         string | null;
  description:  string | null;
  category:     string | null;
  display_type: DisplayType;
  config:       ReportConfig;
  sort_order:   number;
}

// ผลล่าสุดของ รพ. หนึ่ง — data/updated_at เป็น null = ยังไม่เคยส่ง
export interface Result {
  hosp_code:  string;
  hosp_name:  string | null;
  data:       Row[] | null;
  updated_at: string | null;
}

export interface History {
  hosp_code: string;
  snap_date: string; // YYYY-MM-DD
  data:      Row[] | null;
}

export interface Hospital {
  code:           string;
  name:           string | null;
  db_type:        string;
  active:         boolean;
  last_seen:      string | null;
  last_result_at: string | null;
  report_count:   number;
  agent_version:  string | null; // เวอร์ชัน agent ที่ รพ. รันอยู่ (null = รุ่นเก่า/ไม่เคยส่ง)
}
