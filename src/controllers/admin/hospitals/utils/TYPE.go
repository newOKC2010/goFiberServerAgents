package adminHospitalsUtils

type CreateRequest struct {
	Code   string `json:"code"`    // required: รหัส รพ. 5 หลัก
	Name   string `json:"name"`    // required
	DBType string `json:"db_type"` // 'postgres' | 'mysql' | 'sqlserver' (ว่าง = postgres)
}

// UpdateRequest — แก้เฉพาะ field ที่ส่งมา (nil = ไม่แตะ)
type UpdateRequest struct {
	DBType *string `json:"db_type"`
	Active *bool   `json:"active"` // false = agent ส่งข้อมูลไม่ได้ และไม่ขึ้น dashboard
}

// ParamItem — ตัวแปร {{key}} หนึ่งตัว + ค่าที่ รพ. ตั้งไว้ + report ที่ใช้มัน
type ParamItem struct {
	Key    string   `json:"key"`
	Value  string   `json:"value"`   // "" = ยังไม่ได้ตั้ง → report ที่ใช้ key นี้จะไม่ถูกส่งให้ agent
	UsedBy []string `json:"used_by"` // ชื่อ report ที่ใช้ {{key}} นี้ (ว่าง = ตั้งไว้แต่ไม่มี report ไหนใช้แล้ว)
}

// SaveParamsRequest — แทนที่ params ทั้งหมดของ รพ. (key ที่ไม่ส่งมา = ลบทิ้ง)
type SaveParamsRequest struct {
	Params map[string]string `json:"params"`
}

// HospitalRef — รพ. สำหรับหัวคอลัมน์ของ matrix
type HospitalRef struct {
	Code   string  `json:"code"`
	Name   *string `json:"name"`
	Active bool    `json:"active"`
}

// ParamsMatrix — ตาราง key × รพ. สำหรับหน้าตั้งค่าตัวแปรทีเดียว
type ParamsMatrix struct {
	Keys      []ParamItem                  `json:"keys"`      // key ทั้งหมด (ที่ report ใช้ + ที่เคยตั้งไว้)
	Hospitals []HospitalRef                `json:"hospitals"` // ทุก รพ.
	Values    map[string]map[string]string `json:"values"`    // values[key][hosp_code] = ค่า
}

// SaveMatrixRequest — แทนที่ hospital_params ทั้งตาราง (cell ว่าง = ไม่สร้าง/ลบ)
type SaveMatrixRequest struct {
	Values map[string]map[string]string `json:"values"`
}
