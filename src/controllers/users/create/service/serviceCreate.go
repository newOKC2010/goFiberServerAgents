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

func CreateUser(req utils.CreateRequest) error {
	_, err := conn.DB.Exec(context.Background(),
		`INSERT INTO users (cid, first_name, last_name, email, role)
		 VALUES ($1,$2,$3,$4,$5)`,
		req.CID, req.FirstName, req.LastName, req.Email, req.Role)
	return err
}
