package dashboardReportsUtils

import (
	"encoding/json"
	"time"
)

// Report — ข้อมูล report สำหรับ dashboard (ไม่ส่ง SQL ออกไป)
type Report struct {
	ID          int             `json:"id"`
	Name        *string         `json:"name"`
	Description *string         `json:"description"`
	Category    *string         `json:"category"`
	DisplayType string          `json:"display_type"`
	Config      json.RawMessage `json:"config"`
	SortOrder   int             `json:"sort_order"`
}

// Result — ผลล่าสุดของ รพ. หนึ่ง (Data/UpdatedAt เป็น null = รพ. ยังไม่เคยส่ง)
type Result struct {
	HospCode  string          `json:"hosp_code"`
	HospName  *string         `json:"hosp_name"`
	Data      json.RawMessage `json:"data"`
	UpdatedAt *time.Time      `json:"updated_at"`
}

// History — ค่าสุดท้ายของวันนั้น
type History struct {
	HospCode string          `json:"hosp_code"`
	SnapDate string          `json:"snap_date"`
	Data     json.RawMessage `json:"data"`
}
