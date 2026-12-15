package adminHospitalsService

import (
	"context"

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
