package queries

import (
	"log"

	"github.com/gofiber/fiber/v2"
	service "server/src/controllers/queries/service"
	middleware "server/src/middleware"
)

// View — GET /api/queries คืน report list ให้ agent
func View(c *fiber.Ctx) error {
	if _, err := middleware.AuthHospital(c); err != nil {
		return c.SendStatus(fiber.StatusUnauthorized)
	}
	list, err := service.GetAll()
	if err != nil {
		log.Println(err)
		return c.SendStatus(fiber.StatusInternalServerError)
	}
	return c.JSON(list)
}
