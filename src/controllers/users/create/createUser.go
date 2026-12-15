package usersCreate

import (
	"errors"
	"strings"

	"github.com/gofiber/fiber/v2"
	"github.com/jackc/pgx/v5/pgconn"

	handler "server/src/controllers/users/create/handler"
	service "server/src/controllers/users/create/service"
	utils "server/src/controllers/users/create/utils"
)

// Create — admin สร้าง user ใหม่ (POST /users)
func Create(c *fiber.Ctx) error {
	var req utils.CreateRequest
	if err := c.BodyParser(&req); err != nil {
		return c.Status(400).JSON(utils.Response{Success: false, Message: "ข้อมูลไม่ถูกต้อง"})
	}

	req.FirstName = strings.TrimSpace(req.FirstName)
	req.LastName = strings.TrimSpace(req.LastName)
	req.CID = strings.TrimSpace(req.CID)
	req.Email = strings.TrimSpace(req.Email)
	if req.Role == "" {
		req.Role = "user"
	}

	if req.FirstName == "" || req.LastName == "" {
		return c.Status(400).JSON(utils.Response{Success: false, Message: "กรุณาระบุชื่อ-นามสกุล"})
	}
	if msg := handler.ValidateCID(req.CID); msg != "" {
		return c.Status(400).JSON(utils.Response{Success: false, Message: msg})
	}
	if msg := handler.ValidateEmail(req.Email); msg != "" {
		return c.Status(400).JSON(utils.Response{Success: false, Message: msg})
	}
	if msg := handler.ValidateRole(req.Role); msg != "" {
		return c.Status(400).JSON(utils.Response{Success: false, Message: msg})
	}

	// role user บังคับผูก รพ. — admin ว่างได้ (เห็นทุก รพ. อยู่แล้ว)
	if req.Role == "user" && req.HospCode == "" {
		return c.Status(400).JSON(utils.Response{Success: false, Message: "ผู้ใช้ role user ต้องเลือกโรงพยาบาล"})
	}
	if req.HospCode != "" {
		exists, err := service.HospitalExists(req.HospCode)
		if err != nil {
			return c.Status(500).JSON(utils.Response{Success: false, Message: "ระบบขัดข้อง"})
		}
		if !exists {
			return c.Status(400).JSON(utils.Response{Success: false, Message: "ไม่พบโรงพยาบาลรหัส " + req.HospCode})
		}
	}

	row, err := service.FindByCID(req.CID)
	if err != nil {
		return c.Status(500).JSON(utils.Response{Success: false, Message: "ระบบขัดข้อง"})
	}
	if row != nil {
		return c.Status(409).JSON(utils.Response{Success: false, Message: "เลขบัตรประชาชนนี้ถูกใช้งานแล้ว"})
	}
	if row, err := service.FindByEmail(req.Email); err != nil {
		return c.Status(500).JSON(utils.Response{Success: false, Message: "ระบบขัดข้อง"})
	} else if row != nil {
		return c.Status(409).JSON(utils.Response{Success: false, Message: "อีเมลนี้ถูกใช้งานแล้ว"})
	}

	if err := service.CreateUser(req); err != nil {
		var pgErr *pgconn.PgError
		if errors.As(err, &pgErr) && pgErr.Code == "23505" { // unique_violation — เผื่อซ้ำช่วง race
			return c.Status(409).JSON(utils.Response{Success: false, Message: "เลขบัตรประชาชนหรืออีเมลนี้ถูกใช้งานแล้ว"})
		}
		return c.Status(500).JSON(utils.Response{Success: false, Message: "เพิ่มข้อมูลไม่สำเร็จ"})
	}
	return c.Status(201).JSON(utils.Response{Success: true, Message: "เพิ่มข้อมูลผู้ใช้สำเร็จ"})
}
