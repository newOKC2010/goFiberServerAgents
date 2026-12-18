package resultsUtils

import "encoding/json"

type ResultIn struct {
	ReportID     int             `json:"report_id"`
	Data         json.RawMessage `json:"data"`
	SnapDate     string          `json:"snap_date"`     // วันที่ตาม DB รพ. (YYYY-MM-DD) — ว่าง = ใช้วันที่ server
	AgentVersion string          `json:"agent_version"` // เวอร์ชัน agent ที่ส่งมา — ว่าง = agent รุ่นเก่า
}
