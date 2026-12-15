package usersCreateService

import (
	"context"
	"errors"

	"github.com/jackc/pgx/v5"
	utils "server/src/controllers/users/create/utils"
	conn "server/src/database"
)

// FindByCID — หา user จาก cid (nil = ไม่พบ)
func FindByCID(cid string) (*int64, error) {
	var id int64
	err := conn.DB.QueryRow(context.Background(),
		`SELECT id FROM users WHERE cid=$1`, cid).Scan(&id)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return &id, nil
}

// FindByEmail — หา user จาก email (nil = ไม่พบ)
func FindByEmail(email string) (*int64, error) {
	var id int64
	err := conn.DB.QueryRow(context.Background(),
		`SELECT id FROM users WHERE email=$1`, email).Scan(&id)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return &id, nil
}

// HospitalExists — รพ. มีอยู่ในระบบไหม (ใช้ตรวจ hosp_code ก่อนสร้าง user)
func HospitalExists(code string) (bool, error) {
	var exists bool
	err := conn.DB.QueryRow(context.Background(),
		`SELECT EXISTS(SELECT 1 FROM hospitals WHERE code=$1)`, code).Scan(&exists)
	return exists, err
}

func CreateUser(req utils.CreateRequest) error {
	_, err := conn.DB.Exec(context.Background(),
		`INSERT INTO users (cid, first_name, last_name, email, role, hosp_code)
		 VALUES ($1,$2,$3,$4,$5,NULLIF($6,''))`,
		req.CID, req.FirstName, req.LastName, req.Email, req.Role, req.HospCode)
	return err
}
