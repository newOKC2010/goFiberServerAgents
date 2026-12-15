package usersUpdate

import (
	"context"
	"strconv"

	"github.com/gofiber/fiber/v2"
	authShared "server/src/controllers/auth/shared"
	service "server/src/controllers/users/update/service"
	utils "server/src/controllers/users/update/utils"
	conn "server/src/database"
)

// Update — PATCH /users/:id แก้ role หรือ is_active ของผู้ใช้ (admin เท่านั้น)
func Update(c *fiber.Ctx) error {
	id, err := strconv.ParseInt(c.Params("id"), 10, 64)
	if err != nil || id <= 0 {
		return c.Status(400).JSON(utils.Response{Success: false, Message: "id ไม่ถูกต้อง"})
	}

	var req utils.UpdateRequest
	if err := c.BodyParser(&req); err != nil {
		return c.Status(400).JSON(utils.Response{Success: false, Message: "ข้อมูลไม่ถูกต้อง"})
	}
	if req.Role == nil && req.IsActive == nil && req.HospCode == nil {
		return c.Status(400).JSON(utils.Response{Success: false, Message: "ไม่มีข้อมูลให้แก้ไข"})
	}
	if req.Role != nil && *req.Role != "admin" && *req.Role != "user" {
		return c.Status(400).JSON(utils.Response{Success: false, Message: "role ต้องเป็น admin หรือ user"})
	}
	if req.HospCode != nil && *req.HospCode != "" {
		var exists bool
		if err := conn.DB.QueryRow(context.Background(),
			`SELECT EXISTS(SELECT 1 FROM hospitals WHERE code=$1)`, *req.HospCode).Scan(&exists); err != nil {
			return c.Status(500).JSON(utils.Response{Success: false, Message: "ระบบขัดข้อง"})
		}
		if !exists {
			return c.Status(400).JSON(utils.Response{Success: false, Message: "ไม่พบโรงพยาบาลรหัส " + *req.HospCode})
		}
	}

	// กันสถานะผิดกฎ: role user ที่ hosp_code ว่าง (เช็คค่าหลัง merge กับของเดิม)
	var curRole string
	var curHosp *string
	if err := conn.DB.QueryRow(context.Background(),
		`SELECT COALESCE(role,'user'), hosp_code FROM users WHERE id=$1`, id).Scan(&curRole, &curHosp); err != nil {
		return c.Status(404).JSON(utils.Response{Success: false, Message: "ไม่พบผู้ใช้"})
	}
	newRole := curRole
	if req.Role != nil {
		newRole = *req.Role
	}
	newHosp := curHosp
	if req.HospCode != nil {
		newHosp = req.HospCode
	}
	if newRole == "user" && (newHosp == nil || *newHosp == "") {
		return c.Status(400).JSON(utils.Response{Success: false, Message: "ผู้ใช้ role user ต้องผูกโรงพยาบาล"})
	}

	// กัน admin ล็อกตัวเองออกจากระบบ
	if claims, ok := c.Locals("claims").(*authShared.Claims); ok && claims.ID == id {
		return c.Status(400).JSON(utils.Response{Success: false, Message: "ไม่สามารถแก้ไขสิทธิ์หรือสถานะบัญชีตัวเอง"})
	}

	found, err := service.UpdateUser(id, req)
	if err != nil {
		return c.Status(500).JSON(utils.Response{Success: false, Message: "ระบบขัดข้อง"})
	}
	if !found {
		return c.Status(404).JSON(utils.Response{Success: false, Message: "ไม่พบผู้ใช้"})
	}
	return c.JSON(utils.Response{Success: true, Message: "อัปเดตผู้ใช้สำเร็จ"})
}
