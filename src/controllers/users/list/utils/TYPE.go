package usersListUtils

import "time"

// User — ผู้ใช้สำหรับหน้าจัดการของ admin
type User struct {
	ID        int64     `json:"id"`
	CID       string    `json:"cid"` // mask แล้วก่อนส่ง
	FirstName string    `json:"first_name"`
	LastName  string    `json:"last_name"`
	Email     *string   `json:"email"`
	Role      string    `json:"role"`
	HospCode  *string   `json:"hosp_code"` // NULL = เห็นทุก รพ.
	HospName  *string   `json:"hosp_name"`
	IsActive  bool      `json:"is_active"`
	CreatedAt time.Time `json:"created_at"`
}
