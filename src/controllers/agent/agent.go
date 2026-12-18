package agent

import (
	"log"

	"github.com/gofiber/fiber/v2"
	service "server/src/controllers/agent/service"
	middleware "server/src/middleware"
)

// Version — GET /api/agent/version — agent เช็คว่ามีเวอร์ชันใหม่ไหม (ยังไม่เคย upload = version ว่าง)
func Version(c *fiber.Ctx) error {
	if _, err := middleware.AuthHospital(c); err != nil {
		return c.SendStatus(fiber.StatusUnauthorized)
	}
	rel, err := service.Latest()
	if err != nil {
		log.Println(err)
		return c.SendStatus(fiber.StatusInternalServerError)
	}
	if rel == nil {
		return c.JSON(fiber.Map{"version": "", "sha256": ""})
	}
	return c.JSON(rel)
}

// Download — GET /api/agent/download — stream exe ล่าสุดให้ agent
func Download(c *fiber.Ctx) error {
	if _, err := middleware.AuthHospital(c); err != nil {
		return c.SendStatus(fiber.StatusUnauthorized)
	}
	rel, err := service.Latest()
	if err != nil {
		log.Println(err)
		return c.SendStatus(fiber.StatusInternalServerError)
	}
	if rel == nil {
		return c.SendStatus(fiber.StatusNotFound)
	}
	return c.SendFile(rel.Path)
}
