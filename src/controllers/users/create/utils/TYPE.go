package usersCreateUtils

type CreateRequest struct {
	CID       string `json:"cid"`        // required: 13 หลัก
	FirstName string `json:"first_name"` // required
	LastName  string `json:"last_name"`  // required
	Email     string `json:"email"`      // required: ใช้ login ผ่าน OTP
	Role      string `json:"role"`       // 'admin' | 'user' (ว่าง = user)
	HospCode  string `json:"hosp_code"`  // รพ. ที่ user ดูข้อมูลได้ (required ถ้า role=user, admin ไม่สน)
}

type Response struct {
	Success bool   `json:"success"`
	Message string `json:"message"`
}
