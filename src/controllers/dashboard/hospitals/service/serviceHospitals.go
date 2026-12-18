package dashboardHospitalsService

import (
	"context"

	"github.com/jackc/pgx/v5"
	utils "server/src/controllers/dashboard/hospitals/utils"
	conn "server/src/database"
)

// GetHospitals — รพ. ทั้งหมดพร้อมสถานะการส่งข้อมูล (นับเฉพาะ report ที่เปิดใช้)
// hospCode ว่าง = ทุก รพ. / ระบุ = เฉพาะ รพ. นั้น (user ที่ถูกผูก รพ.)
func GetHospitals(hospCode string) ([]utils.Hospital, error) {
	rows, err := conn.DB.Query(context.Background(), `
		SELECT h.code, h.name, h.db_type, COALESCE(h.active, FALSE), h.last_seen,
		       MAX(r.updated_at), COUNT(r.report_id), h.agent_version
		FROM hospitals h
		LEFT JOIN (results r JOIN reports p ON p.id = r.report_id AND p.active)
		       ON r.hosp_code = h.code
		WHERE $1 = '' OR h.code = $1
		GROUP BY h.code
		ORDER BY h.code`, hospCode)
	if err != nil {
		return nil, err
	}
	return pgx.CollectRows(rows, pgx.RowToStructByPos[utils.Hospital])
}
