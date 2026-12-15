package usersList

import (
	"log"

	"github.com/gofiber/fiber/v2"
	service "server/src/controllers/users/list/service"
)

// List — GET /users รายชื่อผู้ใช้ทั้งหมด (admin เท่านั้น, cid ถูก mask)
func List(c *fiber.Ctx) error {
	users, err := service.GetUsers()
	if err != nil {
		log.Println(err)
		return c.Status(500).JSON(fiber.Map{"success": false, "message": "ระบบขัดข้อง"})
	}
	for i := range users {
		users[i].CID = maskCID(users[i].CID)
	}
	return c.JSON(fiber.Map{"success": true, "data": users})
}

// เลขบัตร 13 หลัก → เห็นแค่ 3 ตัวแรกกับ 4 ตัวสุดท้าย
func maskCID(cid string) string {
	if len(cid) != 13 {
		return "***"
	}
	return cid[:3] + "******" + cid[9:]
}
