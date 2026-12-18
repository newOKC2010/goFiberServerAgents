package results

import (
	"log"

	"github.com/gofiber/fiber/v2"
	service "server/src/controllers/results/service"
	utils "server/src/controllers/results/utils"
	middleware "server/src/middleware"
)

// Save — POST /api/results รับผลลัพธ์จาก agent
func Save(c *fiber.Ctx) error {
	code, err := middleware.AuthHospital(c)
	if err != nil {
		return c.SendStatus(fiber.StatusUnauthorized)
	}
	var r utils.ResultIn
	if err := c.BodyParser(&r); err != nil {
		return c.SendStatus(fiber.StatusBadRequest)
	}
	if err := service.Save(code, r.ReportID, r.Data, r.SnapDate); err != nil {
		log.Println(err)
		return c.SendStatus(fiber.StatusInternalServerError)
	}
	if err := service.SaveVersion(code, r.AgentVersion); err != nil {
		log.Println(err) // บันทึกเวอร์ชันไม่ได้ — ไม่ให้กระทบผลลัพธ์หลัก
	}
	return c.SendStatus(fiber.StatusOK)
}
