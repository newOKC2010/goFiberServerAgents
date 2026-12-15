package usersListService

import (
	"context"

	"github.com/jackc/pgx/v5"
	utils "server/src/controllers/users/list/utils"
	conn "server/src/database"
)

// GetUsers — ผู้ใช้ role 'user' ทั้งหมด เรียงตาม id (ไม่ส่ง admin ขึ้นไป)
func GetUsers() ([]utils.User, error) {
	rows, err := conn.DB.Query(context.Background(), `
		SELECT u.id, u.cid, u.first_name, u.last_name, u.email, COALESCE(u.role, 'user'),
		       u.hosp_code, h.name, u.is_active, u.created_at
		FROM users u LEFT JOIN hospitals h ON h.code = u.hosp_code
		WHERE COALESCE(u.role, 'user') = 'user'
		ORDER BY u.id`)
	if err != nil {
		return nil, err
	}
	return pgx.CollectRows(rows, pgx.RowToStructByPos[utils.User])
}
