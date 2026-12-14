package dashboardHospitalsService

import (
	"context"

	"github.com/jackc/pgx/v5"
	utils "server/src/controllers/dashboard/hospitals/utils"
	conn "server/src/database"
)

// GetHospitals — รพ. ทั้งหมดพร้อมสถานะการส่งข้อมูล (นับเฉพาะ report ที่เปิดใช้)
func GetHospitals() ([]utils.Hospital, error) {
	rows, err := conn.DB.Query(context.Background(), `
		SELECT h.code, h.name, h.db_type, COALESCE(h.active, FALSE), h.last_seen,
		       MAX(r.updated_at), COUNT(r.report_id)
		FROM hospitals h
		LEFT JOIN (results r JOIN reports p ON p.id = r.report_id AND p.active)
		       ON r.hosp_code = h.code
		GROUP BY h.code
		ORDER BY h.code`)
	if err != nil {
		return nil, err
	}
	return pgx.CollectRows(rows, pgx.RowToStructByPos[utils.Hospital])
}
