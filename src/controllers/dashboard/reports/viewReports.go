package dashboardReports

import (
	"errors"
	"log"
	"time"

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

const dateFmt = "2006-01-02"

// historyRange — ช่วงวันที่จาก query: from/to (YYYY-MM-DD) ถ้าไม่ส่งมาใช้ days ย้อนหลังจากวันนี้
func historyRange(c *fiber.Ctx) (from, to string, msg string) {
	from, to = c.Query("from"), c.Query("to")
	if from == "" && to == "" {
		days := c.QueryInt("days", 30)
		if days < 1 || days > 366 {
			return "", "", "days ต้องอยู่ระหว่าง 1-366"
		}
		now := time.Now()
		return now.AddDate(0, 0, -(days - 1)).Format(dateFmt), now.Format(dateFmt), ""
	}
	f, errF := time.Parse(dateFmt, from)
	t, errT := time.Parse(dateFmt, to)
	switch {
	case errF != nil || errT != nil:
		return "", "", "from/to ต้องเป็นวันที่รูปแบบ YYYY-MM-DD"
	case f.After(t):
		return "", "", "วันที่เริ่มต้นต้องไม่เกินวันที่สิ้นสุด"
	case t.Sub(f) > 366*24*time.Hour:
		return "", "", "เลือกช่วงได้ไม่เกิน 366 วัน"
	}
	return from, to, ""
}

// History — GET /dashboard/reports/:id/history?from=&to=&hosp_code= (หรือ ?days=30) ข้อมูลย้อนหลังรายวัน
func History(c *fiber.Ctx) error {
	id, err := c.ParamsInt("id")
	if err != nil {
		return c.Status(400).JSON(fiber.Map{"success": false, "message": "id ไม่ถูกต้อง"})
	}
	from, to, msg := historyRange(c)
	if msg != "" {
		return c.Status(400).JSON(fiber.Map{"success": false, "message": msg})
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
	history, err := service.GetHistory(id, from, to, hospCode)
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
