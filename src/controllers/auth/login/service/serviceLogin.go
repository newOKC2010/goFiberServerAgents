package loginService

import (
	"context"
	"database/sql"
	"time"

	authShared "server/src/controllers/auth/shared"
	conn "server/src/database"
	loadEnv "server/src/loadenv"
)

type AccountInfo struct {
	ID           int64
	Email        string
	CID          string
	FirstName    string
	LastName     string
	Role         string // 'admin' | 'user'
	IsActive     bool
	OtpCode      *string
	OtpExpiresAt *time.Time
}

func FindByEmail(email string) (*AccountInfo, error) {
	var a AccountInfo
	var role sql.NullString
	err := conn.DB.QueryRow(context.Background(),
		`SELECT id, cid, email, first_name, last_name, role, is_active, otp_code, otp_expires_at
		 FROM users WHERE LOWER(email)=LOWER($1)`, email,
	).Scan(&a.ID, &a.CID, &a.Email, &a.FirstName, &a.LastName, &role, &a.IsActive, &a.OtpCode, &a.OtpExpiresAt)
	if err != nil {
		return nil, err
	}
	a.Role = role.String // NULL → "" (login ได้แต่เข้าถึง route ไม่ได้จนกว่ามี role)
	return &a, nil
}

func SaveOTP(email, otpCode string) error {
	sec := authShared.GetExpiresInSeconds(loadEnv.LoadOTPExpiresIn(), 300)
	expiresAt := time.Now().Add(time.Duration(sec) * time.Second)
	_, err := conn.DB.Exec(context.Background(),
		`UPDATE users SET otp_code=$1, otp_expires_at=$2, updated_at=NOW()
		 WHERE LOWER(email)=LOWER($3) AND is_active=true`,
		otpCode, expiresAt, email,
	)
	return err
}

func SaveToken(id int64, token string) error {
	sec := authShared.GetExpiresInSeconds(loadEnv.LoadJWT().ExpireIn, 3600)
	expiresAt := time.Now().Add(time.Duration(sec) * time.Second)
	_, err := conn.DB.Exec(context.Background(),
		`INSERT INTO user_tokens (user_id, token, expires_at)
		 VALUES ($1,$2,$3)
		 ON CONFLICT (user_id) DO UPDATE SET token=$2, expires_at=$3, login_last=NOW()`,
		id, token, expiresAt,
	)
	return err
}
