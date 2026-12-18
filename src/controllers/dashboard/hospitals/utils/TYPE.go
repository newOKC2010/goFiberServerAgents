package dashboardHospitalsUtils

import "time"

// Hospital — สถานะ รพ. สำหรับ dashboard (ไม่ส่ง api_key ออกไป)
type Hospital struct {
	Code         string     `json:"code"`
	Name         *string    `json:"name"`
	DBType       string     `json:"db_type"`
	Active       bool       `json:"active"`
	LastSeen     *time.Time `json:"last_seen"`      // agent ติดต่อเข้ามาล่าสุด
	LastResultAt *time.Time `json:"last_result_at"` // ส่งผลสำเร็จล่าสุด
	ReportCount  int        `json:"report_count"`   // จำนวน report ที่เคยส่งผล
	AgentVersion *string    `json:"agent_version"`  // เวอร์ชัน agent ที่รันอยู่ (null = รุ่นเก่า/ไม่เคยส่ง)
}
