package dashboardReports

import (
	"errors"
	"log"

	"github.com/gofiber/fiber/v2"
	"github.com/jackc/pgx/v5"
	service "server/src/controllers/dashboard/reports/service"
	mw "server/src/middleware"
)

// List — GET /dashboard/reports รายการ report ทั้งหมด
func List(c *fiber.Ctx) error {
	list, err := service.GetReports()
	if err != nil {
		return fail(c, err)
	}
	return c.JSON(fiber.Map{"success": true, "data": list})
}

// View — GET /dashboard/reports/:id ผลล่าสุดของทุก รพ.
func View(c *fiber.Ctx) error {
	id, err := c.ParamsInt("id")
	if err != nil {
		return c.Status(400).JSON(fiber.Map{"success": false, "message": "id ไม่ถูกต้อง"})
	}
	report, err := service.GetReport(id)
	if err != nil {
		return fail(c, err)
	}
	results, err := service.GetResults(id, mw.ScopedHospCode(c))
	if err != nil {
		return fail(c, err)
	}
	return c.JSON(fiber.Map{"success": true, "report": report, "data": results})
}

// History — GET /dashboard/reports/:id/history?days=30&hosp_code= ข้อมูลย้อนหลังรายวัน
func History(c *fiber.Ctx) error {
	id, err := c.ParamsInt("id")
	if err != nil {
		return c.Status(400).JSON(fiber.Map{"success": false, "message": "id ไม่ถูกต้อง"})
	}
	days := c.QueryInt("days", 30)
	if days < 1 || days > 366 {
		return c.Status(400).JSON(fiber.Map{"success": false, "message": "days ต้องอยู่ระหว่าง 1-366"})
	}
	report, err := service.GetReport(id)
	if err != nil {
		return fail(c, err)
	}
	// user ที่ถูกผูก รพ. บังคับเห็นแค่ รพ. ตัวเอง (ข้าม param hosp_code ที่ส่งมา)
	hospCode := c.Query("hosp_code")
	if scoped := mw.ScopedHospCode(c); scoped != "" {
		hospCode = scoped
	}
	history, err := service.GetHistory(id, days, hospCode)
	if err != nil {
		return fail(c, err)
	}
	return c.JSON(fiber.Map{"success": true, "report": report, "data": history})
}

func fail(c *fiber.Ctx, err error) error {
	if errors.Is(err, pgx.ErrNoRows) {
		return c.Status(404).JSON(fiber.Map{"success": false, "message": "ไม่พบ report"})
	}
	log.Println(err)
	return c.Status(500).JSON(fiber.Map{"success": false, "message": "ระบบขัดข้อง"})
}
