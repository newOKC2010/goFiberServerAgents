package usersUpdateUtils

// UpdateRequest — แก้เฉพาะ field ที่ส่งมา (nil = ไม่แตะ)
type UpdateRequest struct {
	Role     *string `json:"role"`      // 'admin' | 'user'
	IsActive *bool   `json:"is_active"` // false = ระงับ + เตะ session ออก
	HospCode *string `json:"hosp_code"` // "" = เอาการผูก รพ. ออก (เห็นทุก รพ.)
}

type Response struct {
	Success bool   `json:"success"`
	Message string `json:"message"`
}
