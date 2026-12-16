package dashboardReportsService

import (
	"context"

	"github.com/jackc/pgx/v5"
	utils "server/src/controllers/dashboard/reports/utils"
	conn "server/src/database"
)

const reportCols = "id, name, description, category, display_type, config, sort_order"

// GetReports — report ที่เปิดใช้ทั้งหมด เรียงตาม sort_order
func GetReports() ([]utils.Report, error) {
	rows, err := conn.DB.Query(context.Background(),
		"SELECT "+reportCols+" FROM reports WHERE active ORDER BY sort_order, id")
	if err != nil {
		return nil, err
	}
	return pgx.CollectRows(rows, pgx.RowToStructByPos[utils.Report])
}

// GetReport — report ตัวเดียว (ไม่เจอ = pgx.ErrNoRows)
func GetReport(id int) (utils.Report, error) {
	rows, err := conn.DB.Query(context.Background(),
		"SELECT "+reportCols+" FROM reports WHERE id=$1 AND active", id)
	if err != nil {
		return utils.Report{}, err
	}
	return pgx.CollectExactlyOneRow(rows, pgx.RowToStructByPos[utils.Report])
}

// GetResults — ผลล่าสุดของทุก รพ. ที่เปิดใช้ (รพ. ที่ยังไม่ส่งก็อยู่ในรายการ)
// hospCode ว่าง = ทุก รพ. / ระบุ = เฉพาะ รพ. นั้น (user ที่ถูกผูก รพ.)
func GetResults(reportID int, hospCode string) ([]utils.Result, error) {
	rows, err := conn.DB.Query(context.Background(), `
		SELECT h.code, h.name, r.data, r.updated_at
		FROM hospitals h
		LEFT JOIN results r ON r.hosp_code = h.code AND r.report_id = $1
		WHERE h.active AND ($2 = '' OR h.code = $2)
		ORDER BY h.code`, reportID, hospCode)
	if err != nil {
		return nil, err
	}
	return pgx.CollectRows(rows, pgx.RowToStructByPos[utils.Result])
}

// GetHistory — ข้อมูลย้อนหลังช่วง from..to (YYYY-MM-DD รวมหัวท้าย, hospCode ว่าง = ทุก รพ.)
func GetHistory(reportID int, from, to, hospCode string) ([]utils.History, error) {
	rows, err := conn.DB.Query(context.Background(), `
		SELECT hosp_code, snap_date::text, data
		FROM results_daily
		WHERE report_id = $1 AND snap_date BETWEEN $2::date AND $3::date
		  AND ($4 = '' OR hosp_code = $4)
		ORDER BY snap_date, hosp_code`, reportID, from, to, hospCode)
	if err != nil {
		return nil, err
	}
	return pgx.CollectRows(rows, pgx.RowToStructByPos[utils.History])
}
