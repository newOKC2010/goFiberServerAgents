package usersUpdateService

import (
	"context"

	utils "server/src/controllers/users/update/utils"
	conn "server/src/database"
)

// UpdateUser — แก้ role / is_active / hosp_code ตามที่ส่งมา (false = ไม่พบ user)
// hosp_code: nil = ไม่แตะ, "" = เคลียร์เป็น NULL, อื่นๆ = ผูก รพ. นั้น
func UpdateUser(id int64, req utils.UpdateRequest) (bool, error) {
	res, err := conn.DB.Exec(context.Background(),
		`UPDATE users
		 SET role=COALESCE($2, role), is_active=COALESCE($3, is_active),
		     hosp_code=CASE WHEN $4::text IS NULL THEN hosp_code WHEN $4 = '' THEN NULL ELSE $4 END,
		     updated_at=NOW()
		 WHERE id=$1`,
		id, req.Role, req.IsActive, req.HospCode)
	if err != nil {
		return false, err
	}
	if res.RowsAffected() == 0 {
		return false, nil
	}
	// ระงับบัญชี → เตะ session ที่ค้างอยู่ออกทันที
	if req.IsActive != nil && !*req.IsActive {
		conn.DB.Exec(context.Background(), `DELETE FROM user_tokens WHERE user_id=$1`, id)
	}
	return true, nil
}
