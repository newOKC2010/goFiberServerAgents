package routes

import (
	"time"

	"github.com/gofiber/fiber/v2"
	adminAgent "server/src/controllers/admin/agent"
	adminHospitals "server/src/controllers/admin/hospitals"
	adminReports "server/src/controllers/admin/reports"
	mw "server/src/middleware"
	rl "server/src/middleware/rateLimit"
)

// Admin — จัดการ รพ. + report (admin เท่านั้น) รายชื่อ รพ. ใช้ GET /dashboard/hospitals
func adminRoutes(app *fiber.App) {
	a := app.Group("/admin", mw.AuthGuard("admin"), rl.RateLimitByUser(30, time.Minute))
	a.Post("/hospitals", adminHospitals.Create)                  // เพิ่ม รพ. + สร้าง api_key (แสดงครั้งเดียว)
	a.Patch("/hospitals/:code", adminHospitals.Update)           // แก้ db_type / active
	a.Post("/hospitals/:code/key", adminHospitals.RegenerateKey) // สร้าง api_key ใหม่ (key เดิมใช้ไม่ได้ทันที)
	a.Get("/hospitals/:code/params", adminHospitals.GetParams)   // ตัวแปร {{key}} ที่ report ใช้ + ค่าของ รพ.
	a.Put("/hospitals/:code/params", adminHospitals.SaveParams)  // แทนที่ตัวแปรทั้งหมดของ รพ.
	a.Get("/params", adminHospitals.GetParamsMatrix)             // ตาราง ตัวแปร × รพ. ทั้งระบบ
	a.Put("/params", adminHospitals.SaveParamsMatrix)            // แทนที่ตัวแปรทั้งตาราง

	a.Get("/reports", adminReports.List)          // report ทั้งหมด + SQL 3 dialect + param keys
	a.Post("/reports", adminReports.Create)       // เพิ่ม report (เช็ค IsSafeSelect)
	a.Patch("/reports/:id", adminReports.Update)  // แก้ report ทั้ง record
	a.Delete("/reports/:id", adminReports.Delete) // ลบ report + ผลลัพธ์ย้อนหลัง

	a.Get("/agent", adminAgent.Info)    // release exe ล่าสุดที่ upload ไว้
	a.Post("/agent", adminAgent.Upload) // upload exe เวอร์ชันใหม่ (agent ทุก รพ. จะดึงไปอัปเดตตัวเอง)
}
