package adminReportsService

import (
	"context"

	"github.com/jackc/pgx/v5"
	handler "server/src/controllers/admin/reports/handler"
	utils "server/src/controllers/admin/reports/utils"
	conn "server/src/database"
)

// ListReports — report ทั้งหมดเรียงตาม sort_order (param_keys คำนวณจาก query ที่เก็บ)
func ListReports() ([]utils.Report, error) {
	rows, err := conn.DB.Query(context.Background(),
		`SELECT id, name, description, category, display_type, config, sort_order, active,
		        query, query_mysql, query_mssql
		 FROM reports ORDER BY sort_order, id`)
	if err != nil {
		return nil, err
	}
	reports, err := pgx.CollectRows(rows, pgx.RowToStructByName[utils.Report])
	if err != nil {
		return nil, err
	}
	for i := range reports {
		r := &reports[i]
		r.ParamKeys = handler.ParamKeys(r.Query, strOrEmpty(r.QueryMysql), strOrEmpty(r.QueryMssql))
	}
	return reports, nil
}

func strOrEmpty(s *string) string {
	if s == nil {
		return ""
	}
	return *s
}

// RequiredDialects — db_type ที่มี รพ. ใช้อยู่จริง (ทุก รพ. รวม suspended — กันเผลอ) ไม่นับ postgres เพราะ query หลักบังคับอยู่แล้ว
func RequiredDialects() ([]string, error) {
	rows, err := conn.DB.Query(context.Background(),
		"SELECT DISTINCT db_type FROM hospitals WHERE db_type IS NOT NULL AND db_type <> 'postgres'")
	if err != nil {
		return nil, err
	}
	return pgx.CollectRows(rows, pgx.RowTo[string])
}

// CreateReport — เพิ่ม report ใหม่ (คืน id)
func CreateReport(req utils.SaveRequest, active bool) (int, error) {
	var id int
	err := conn.DB.QueryRow(context.Background(),
		`INSERT INTO reports (name, description, category, display_type, config, sort_order, active,
		                      query, query_mysql, query_mssql)
		 VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`,
		req.Name, req.Description, req.Category, req.DisplayType, handler.CleanConfig(req.Config),
		req.SortOrder, active, req.Query, handler.CleanQuery(req.QueryMysql), handler.CleanQuery(req.QueryMssql),
	).Scan(&id)
	return id, err
}

// UpdateReport — แก้ report ทั้ง record (false = ไม่พบ id)
func UpdateReport(id int, req utils.SaveRequest, active bool) (bool, error) {
	res, err := conn.DB.Exec(context.Background(),
		`UPDATE reports SET name=$2, description=$3, category=$4, display_type=$5, config=$6,
		                    sort_order=$7, active=$8, query=$9, query_mysql=$10, query_mssql=$11
		 WHERE id=$1`,
		id, req.Name, req.Description, req.Category, req.DisplayType, handler.CleanConfig(req.Config),
		req.SortOrder, active, req.Query, handler.CleanQuery(req.QueryMysql), handler.CleanQuery(req.QueryMssql))
	if err != nil {
		return false, err
	}
	return res.RowsAffected() == 1, nil
}

// DeleteReport — ลบ report พร้อมผลลัพธ์ทุก รพ. (results + results_daily) ใน transaction เดียว
func DeleteReport(id int) (bool, error) {
	tx, err := conn.DB.Begin(context.Background())
	if err != nil {
		return false, err
	}
	defer tx.Rollback(context.Background())

	for _, table := range []string{"results_daily", "results"} {
		if _, err := tx.Exec(context.Background(),
			"DELETE FROM "+table+" WHERE report_id=$1", id); err != nil {
			return false, err
		}
	}
	res, err := tx.Exec(context.Background(), "DELETE FROM reports WHERE id=$1", id)
	if err != nil {
		return false, err
	}
	return res.RowsAffected() == 1, tx.Commit(context.Background())
}
