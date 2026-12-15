package adminHospitals

import (
	"log"
	"strings"

	"github.com/gofiber/fiber/v2"
	handler "server/src/controllers/admin/hospitals/handler"
	service "server/src/controllers/admin/hospitals/service"
	utils "server/src/controllers/admin/hospitals/utils"
)

func fail(c *fiber.Ctx, status int, message string) error {
	return c.Status(status).JSON(fiber.Map{"success": false, "message": message})
}

func serverError(c *fiber.Ctx, err error) error {
	log.Println(err)
	return fail(c, 500, "ระบบขัดข้อง")
}

// Create — POST /admin/hospitals เพิ่ม รพ. ใหม่ + สร้าง api_key (ส่ง key กลับครั้งเดียว)
func Create(c *fiber.Ctx) error {
	var req utils.CreateRequest
	if err := c.BodyParser(&req); err != nil {
		return fail(c, 400, "ข้อมูลไม่ถูกต้อง")
	}
	req.Code = strings.TrimSpace(req.Code)
	req.Name = strings.TrimSpace(req.Name)
	if req.DBType == "" {
		req.DBType = "postgres"
	}

	if msg := handler.ValidateCode(req.Code); msg != "" {
		return fail(c, 400, msg)
	}
	if req.Name == "" {
		return fail(c, 400, "กรุณาระบุชื่อโรงพยาบาล")
	}
	if msg := handler.ValidateDBType(req.DBType); msg != "" {
		return fail(c, 400, msg)
	}

	key, err := handler.NewAPIKey()
	if err != nil {
		return serverError(c, err)
	}
	created, err := service.CreateHospital(req, key)
	if err != nil {
		return serverError(c, err)
	}
	if !created {
		return fail(c, 409, "รหัสโรงพยาบาลนี้มีในระบบแล้ว")
	}
	return c.Status(201).JSON(fiber.Map{"success": true, "message": "เพิ่มโรงพยาบาลสำเร็จ", "api_key": key})
}

// RegenerateKey — POST /admin/hospitals/:code/key สร้าง api_key ใหม่ (key เดิมใช้ไม่ได้ทันที)
func RegenerateKey(c *fiber.Ctx) error {
	key, err := handler.NewAPIKey()
	if err != nil {
		return serverError(c, err)
	}
	found, err := service.SetAPIKey(c.Params("code"), key)
	if err != nil {
		return serverError(c, err)
	}
	if !found {
		return fail(c, 404, "ไม่พบโรงพยาบาล")
	}
	return c.JSON(fiber.Map{"success": true, "message": "สร้าง api key ใหม่สำเร็จ", "api_key": key})
}

// Update — PATCH /admin/hospitals/:code แก้ db_type หรือ active
func Update(c *fiber.Ctx) error {
	var req utils.UpdateRequest
	if err := c.BodyParser(&req); err != nil {
		return fail(c, 400, "ข้อมูลไม่ถูกต้อง")
	}
	if req.DBType == nil && req.Active == nil {
		return fail(c, 400, "ไม่มีข้อมูลให้แก้ไข")
	}
	if req.DBType != nil {
		if msg := handler.ValidateDBType(*req.DBType); msg != "" {
			return fail(c, 400, msg)
		}
	}

	found, err := service.UpdateHospital(c.Params("code"), req)
	if err != nil {
		return serverError(c, err)
	}
	if !found {
		return fail(c, 404, "ไม่พบโรงพยาบาล")
	}
	return c.JSON(fiber.Map{"success": true, "message": "อัปเดตโรงพยาบาลสำเร็จ"})
}
