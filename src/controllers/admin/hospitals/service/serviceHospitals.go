package adminHospitalsService

import (
	"context"
	"sort"

	"github.com/jackc/pgx/v5"
	reportsHandler "server/src/controllers/admin/reports/handler"
	utils "server/src/controllers/admin/hospitals/utils"
	conn "server/src/database"
)

// CreateHospital — เพิ่ม รพ. ใหม่ (false = รหัสซ้ำ)
func CreateHospital(req utils.CreateRequest, apiKey string) (bool, error) {
	res, err := conn.DB.Exec(context.Background(),
		`INSERT INTO hospitals (code, name, api_key, db_type) VALUES ($1,$2,$3,$4)
		 ON CONFLICT (code) DO NOTHING`,
		req.Code, req.Name, apiKey, req.DBType)
	if err != nil {
		return false, err
	}
	return res.RowsAffected() == 1, nil
}

// SetAPIKey — เปลี่ยน api_key ของ รพ. (false = ไม่พบ รพ.) key เดิมใช้ไม่ได้ทันที
func SetAPIKey(code, apiKey string) (bool, error) {
	res, err := conn.DB.Exec(context.Background(),
		`UPDATE hospitals SET api_key=$2 WHERE code=$1`, code, apiKey)
	if err != nil {
		return false, err
	}
	return res.RowsAffected() == 1, nil
}

// UpdateHospital — แก้ db_type / active ตามที่ส่งมา (false = ไม่พบ รพ.)
func UpdateHospital(code string, req utils.UpdateRequest) (bool, error) {
	res, err := conn.DB.Exec(context.Background(),
		`UPDATE hospitals
		 SET db_type=COALESCE($2::text, db_type), active=COALESCE($3::boolean, active)
		 WHERE code=$1`,
		code, req.DBType, req.Active)
	if err != nil {
		return false, err
	}
	return res.RowsAffected() == 1, nil
}

// GetParams — key ทั้งหมดที่ report (active) ใช้ + ค่าที่ รพ. นี้ตั้งไว้ (รวม key ที่ตั้งไว้แต่ไม่มี report ใช้แล้ว)
func GetParams(code string) ([]utils.ParamItem, error) {
	// key → ชื่อ report ที่ใช้ (ดึงจาก query ทุก dialect ของ report ที่เปิดอยู่)
	rows, err := conn.DB.Query(context.Background(),
		`SELECT name, query, query_mysql, query_mssql FROM reports WHERE active ORDER BY sort_order, id`)
	if err != nil {
		return nil, err
	}
	usedBy := map[string][]string{}
	var name, q string
	var qm, qs *string
	_, err = pgx.ForEachRow(rows, []any{&name, &q, &qm, &qs}, func() error {
		for _, k := range reportsHandler.ParamKeys(q, strOrNil(qm), strOrNil(qs)) {
			usedBy[k] = append(usedBy[k], name)
		}
		return nil
	})
	if err != nil {
		return nil, err
	}

	// ค่าที่ รพ. ตั้งไว้จริง
	rows, err = conn.DB.Query(context.Background(),
		"SELECT key, value FROM hospital_params WHERE hosp_code=$1", code)
	if err != nil {
		return nil, err
	}
	set := map[string]string{}
	var k, v string
	_, err = pgx.ForEachRow(rows, []any{&k, &v}, func() error {
		set[k] = v
		return nil
	})
	if err != nil {
		return nil, err
	}

	keys := map[string]bool{}
	for k := range usedBy {
		keys[k] = true
	}
	for k := range set {
		keys[k] = true
	}
	out := make([]utils.ParamItem, 0, len(keys))
	for k := range keys {
		used := usedBy[k]
		if used == nil {
			used = []string{}
		}
		out = append(out, utils.ParamItem{Key: k, Value: set[k], UsedBy: used})
	}
	sort.Slice(out, func(i, j int) bool { return out[i].Key < out[j].Key })
	return out, nil
}

func strOrNil(s *string) string {
	if s == nil {
		return ""
	}
	return *s
}

// SaveParams — แทนที่ params ทั้งหมดของ รพ. ใน transaction เดียว (false = ไม่พบ รพ.)
func SaveParams(code string, params map[string]string) (bool, error) {
	tx, err := conn.DB.Begin(context.Background())
	if err != nil {
		return false, err
	}
	defer tx.Rollback(context.Background())

	var exists bool
	if err := tx.QueryRow(context.Background(),
		"SELECT EXISTS(SELECT 1 FROM hospitals WHERE code=$1)", code).Scan(&exists); err != nil {
		return false, err
	}
	if !exists {
		return false, nil
	}
	if err := insertParams(tx, code, params); err != nil {
		return false, err
	}
	return true, tx.Commit(context.Background())
}

// insertParams — ลบ params ของ รพ. แล้วใส่ชุดใหม่ (key ที่ไม่มี = ลบทิ้ง)
func insertParams(tx pgx.Tx, code string, params map[string]string) error {
	if _, err := tx.Exec(context.Background(),
		"DELETE FROM hospital_params WHERE hosp_code=$1", code); err != nil {
		return err
	}
	for k, v := range params {
		if _, err := tx.Exec(context.Background(),
			"INSERT INTO hospital_params (hosp_code, key, value) VALUES ($1,$2,$3)", code, k, v); err != nil {
			return err
		}
	}
	return nil
}

// GetParamsMatrix — ตาราง key × รพ.: key ที่ report ใช้ (+ที่เคยตั้ง) × ทุก รพ. พร้อมค่าปัจจุบัน
func GetParamsMatrix() (*utils.ParamsMatrix, error) {
	// 1) key → report ที่ใช้
	rows, err := conn.DB.Query(context.Background(),
		`SELECT name, query, query_mysql, query_mssql FROM reports WHERE active ORDER BY sort_order, id`)
	if err != nil {
		return nil, err
	}
	usedBy := map[string][]string{}
	var name, q string
	var qm, qs *string
	_, err = pgx.ForEachRow(rows, []any{&name, &q, &qm, &qs}, func() error {
		for _, k := range reportsHandler.ParamKeys(q, strOrNil(qm), strOrNil(qs)) {
			usedBy[k] = append(usedBy[k], name)
		}
		return nil
	})
	if err != nil {
		return nil, err
	}

	// 2) รพ. ทั้งหมด
	rows, err = conn.DB.Query(context.Background(),
		"SELECT code, name, active FROM hospitals ORDER BY code")
	if err != nil {
		return nil, err
	}
	hosps, err := pgx.CollectRows(rows, pgx.RowToStructByName[utils.HospitalRef])
	if err != nil {
		return nil, err
	}

	// 3) ค่าที่ตั้งไว้ทั้งหมด
	rows, err = conn.DB.Query(context.Background(),
		"SELECT hosp_code, key, value FROM hospital_params")
	if err != nil {
		return nil, err
	}
	values := map[string]map[string]string{}
	var hc, k, v string
	_, err = pgx.ForEachRow(rows, []any{&hc, &k, &v}, func() error {
		if values[k] == nil {
			values[k] = map[string]string{}
		}
		values[k][hc] = v
		return nil
	})
	if err != nil {
		return nil, err
	}

	// keys = ที่ report ใช้ + ที่เคยตั้งไว้ (orphan โชว์ด้วยจะได้ลบได้)
	keySet := map[string]bool{}
	for k := range usedBy {
		keySet[k] = true
	}
	for k := range values {
		keySet[k] = true
	}
	keys := make([]utils.ParamItem, 0, len(keySet))
	for k := range keySet {
		used := usedBy[k]
		if used == nil {
			used = []string{}
		}
		keys = append(keys, utils.ParamItem{Key: k, UsedBy: used})
	}
	sort.Slice(keys, func(i, j int) bool { return keys[i].Key < keys[j].Key })

	return &utils.ParamsMatrix{Keys: keys, Hospitals: hosps, Values: values}, nil
}

// SaveMatrix — แทนที่ hospital_params ทั้งตารางใน transaction เดียว (เฉพาะ รพ. ที่ส่งมา)
func SaveMatrix(values map[string]map[string]string) error {
	tx, err := conn.DB.Begin(context.Background())
	if err != nil {
		return err
	}
	defer tx.Rollback(context.Background())

	for code, params := range values {
		if err := insertParams(tx, code, params); err != nil {
			return err
		}
	}
	return tx.Commit(context.Background())
}
