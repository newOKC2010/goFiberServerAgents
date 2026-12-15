package dashboardHospitals

import (
	"log"

	"github.com/gofiber/fiber/v2"
	service "server/src/controllers/dashboard/hospitals/service"
	mw "server/src/middleware"
)

// List — GET /dashboard/hospitals รายชื่อ รพ. พร้อมสถานะ agent (user ที่ผูก รพ. เห็นแค่ รพ. ตัวเอง)
func List(c *fiber.Ctx) error {
	list, err := service.GetHospitals(mw.ScopedHospCode(c))
	if err != nil {
		log.Println(err)
		return c.Status(500).JSON(fiber.Map{"success": false, "message": "ระบบขัดข้อง"})
	}
	return c.JSON(fiber.Map{"success": true, "data": list})
}
