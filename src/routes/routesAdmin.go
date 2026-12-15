package routes

import (
	"time"

	"github.com/gofiber/fiber/v2"
	adminHospitals "server/src/controllers/admin/hospitals"
	mw "server/src/middleware"
	rl "server/src/middleware/rateLimit"
)

// Admin — จัดการ รพ. (admin เท่านั้น) รายชื่อ รพ. ใช้ GET /dashboard/hospitals
func adminRoutes(app *fiber.App) {
	a := app.Group("/admin", mw.AuthGuard("admin"), rl.RateLimitByUser(30, time.Minute))
	a.Post("/hospitals", adminHospitals.Create)                  // เพิ่ม รพ. + สร้าง api_key (แสดงครั้งเดียว)
	a.Patch("/hospitals/:code", adminHospitals.Update)           // แก้ db_type / active
	a.Post("/hospitals/:code/key", adminHospitals.RegenerateKey) // สร้าง api_key ใหม่ (key เดิมใช้ไม่ได้ทันที)
}
