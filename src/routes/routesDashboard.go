package routes

import (
	"time"

	"github.com/gofiber/fiber/v2"
	hospitals "server/src/controllers/dashboard/hospitals"
	reports "server/src/controllers/dashboard/reports"
	mw "server/src/middleware"
	rl "server/src/middleware/rateLimit"
)

// Dashboard — อ่านข้อมูล report/รพ. (ทุก role)
func dashboardRoutes(app *fiber.App) {
	d := app.Group("/dashboard", mw.AuthGuard("admin", "user"), rl.RateLimitByUser(120, time.Minute))
	d.Get("/reports", reports.List)                // รายการ report ทั้งหมดที่เปิดใช้ (ไม่ส่ง SQL ออกไป)
	d.Get("/reports/:id", reports.View)            // ผลล่าสุดของ report นั้นจากทุก รพ.
	d.Get("/reports/:id/history", reports.History) // ค่าสุดท้ายของแต่ละวันย้อนหลัง ?days=30&hosp_code=
	d.Get("/hospitals", hospitals.List)            // รายชื่อ รพ. พร้อมสถานะ agent (last_seen, report_count)
}
