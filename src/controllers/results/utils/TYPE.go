package resultsUtils

import "encoding/json"

type ResultIn struct {
	ReportID int             `json:"report_id"`
	Data     json.RawMessage `json:"data"`
	SnapDate string          `json:"snap_date"` // วันที่ตาม DB รพ. (YYYY-MM-DD) — ว่าง = ใช้วันที่ server
}
