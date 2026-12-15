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
