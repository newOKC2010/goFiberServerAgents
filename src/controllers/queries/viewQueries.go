package queries

import (
	"log"

	"github.com/gofiber/fiber/v2"
	service "server/src/controllers/queries/service"
	middleware "server/src/middleware"
)

// View — GET /api/queries คืน report list ให้ agent
func View(c *fiber.Ctx) error {
	code, err := middleware.AuthHospital(c)
	if err != nil {
		return c.SendStatus(fiber.StatusUnauthorized)
	}
	c.Set("X-Hosp-Code", code) // บอก agent ว่ากำลังทำงานในฐานะ รพ. ไหน — จับ key วางผิดเครื่องได้
	list, err := service.GetAll(code)
	if err != nil {
		log.Println(err)
		return c.SendStatus(fiber.StatusInternalServerError)
	}
	return c.JSON(list)
}
