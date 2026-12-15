package adminReportsUtils

import "encoding/json"

// Report — report เต็ม record สำหรับหน้าจัดการ (รวม SQL ทั้ง 3 dialect)
type Report struct {
	ID          int             `json:"id"`
	Name        *string         `json:"name"`
	Description *string         `json:"description"`
	Category    *string         `json:"category"`
	DisplayType string          `json:"display_type"`
	Config      json.RawMessage `json:"config"`
	SortOrder   int             `json:"sort_order"`
	Active      bool            `json:"active"`
	Query       string          `json:"query"`
	QueryMysql  *string         `json:"query_mysql"`
	QueryMssql  *string         `json:"query_mssql"`
	ParamKeys   []string        `json:"param_keys" db:"-"` // {{key}} ทั้งหมดที่ query ใช้ — คำนวณจาก query ไม่ได้เก็บใน DB
}

// SaveRequest — ใช้ทั้ง create และ update (ส่ง field ครบทุกตัว)
type SaveRequest struct {
	Name        string          `json:"name"`        // required
	Description *string         `json:"description"`
	Category    *string         `json:"category"`
	DisplayType string          `json:"display_type"` // number | table | bar | line (ว่าง = table)
	Config      json.RawMessage `json:"config"`       // JSON object เช่น {"value":"total","unit":"คน"} (ว่าง = {})
	SortOrder   int             `json:"sort_order"`
	Active      *bool           `json:"active"`       // ไม่ส่ง = true
	Query       string          `json:"query"`        // required: postgres — ต้องเป็น SELECT เดี่ยว
	QueryMysql  *string         `json:"query_mysql"`  // optional: NULL/"" = ไม่มี
	QueryMssql  *string         `json:"query_mssql"`  // optional
}
