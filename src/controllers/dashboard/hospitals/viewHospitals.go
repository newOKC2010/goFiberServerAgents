package dashboardHospitals

import (
	"log"

	"github.com/gofiber/fiber/v2"
	service "server/src/controllers/dashboard/hospitals/service"
)

// List — GET /dashboard/hospitals รายชื่อ รพ. พร้อมสถานะ agent
func List(c *fiber.Ctx) error {
	list, err := service.GetHospitals()
	if err != nil {
		log.Println(err)
		return c.Status(500).JSON(fiber.Map{"success": false, "message": "ระบบขัดข้อง"})
	}
	return c.JSON(fiber.Map{"success": true, "data": list})
}
