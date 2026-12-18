package resultsService

import (
	"context"
	"encoding/json"
	"time"

	conn "server/src/database"
)

// Save — เก็บผลล่าสุด + snapshot รายวัน
// snapDate = วันที่ตาม DB รพ. — ตัวเลขถูกนับด้วยนาฬิกา รพ. เลยต้องเขียนแถวของวันนั้น
// (กันเคสนาฬิกา รพ./server เหลื่อมกันข้ามเที่ยงคืน แล้วค่าของวันใหม่ไปทับแถววันเก่า)
// รับเฉพาะ snapDate ที่ห่างจากวันที่ server ไม่เกิน ±1 วัน เพี้ยนกว่านั้น/ไม่ส่งมา = ใช้วันที่ server
func Save(code string, reportID int, data json.RawMessage, snapDate string) error {
	if _, err := time.Parse("2006-01-02", snapDate); err != nil {
		snapDate = "" // format ไม่ถูก → ให้ SQL ใช้ CURRENT_DATE
	}
	_, err := conn.DB.Exec(context.Background(), `
		WITH latest AS (
			INSERT INTO results (hosp_code, report_id, data) VALUES ($1,$2,$3)
			ON CONFLICT (hosp_code, report_id) DO UPDATE SET data=$3, updated_at=now()
		)
		INSERT INTO results_daily (hosp_code, report_id, snap_date, data)
		VALUES ($1,$2, CASE
			WHEN $4 = '' THEN CURRENT_DATE
			WHEN $4::date BETWEEN CURRENT_DATE - 1 AND CURRENT_DATE + 1 THEN $4::date
			ELSE CURRENT_DATE
		END, $3)
		ON CONFLICT (hosp_code, report_id, snap_date) DO UPDATE SET data=$3`,
		code, reportID, data, snapDate)
	return err
}

// SaveVersion — บันทึกเวอร์ชัน agent ที่ รพ. รันอยู่ (ว่าง = agent รุ่นเก่า ไม่แตะค่าเดิม)
func SaveVersion(code, version string) error {
	if version == "" {
		return nil
	}
	_, err := conn.DB.Exec(context.Background(),
		"UPDATE hospitals SET agent_version=$2 WHERE code=$1", code, version)
	return err
}
