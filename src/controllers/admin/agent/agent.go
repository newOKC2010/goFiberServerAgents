package adminAgent

import (
	"io"
	"log"
	"regexp"
	"strings"

	"github.com/gofiber/fiber/v2"
	service "server/src/controllers/agent/service"
)

var versionRe = regexp.MustCompile(`^\d+\.\d+\.\d+$`)

// Info — GET /admin/agent — release ล่าสุดที่ upload ไว้ (null = ยังไม่มี)
func Info(c *fiber.Ctx) error {
	rel, err := service.Latest()
	if err != nil {
		log.Println(err)
		return c.Status(500).JSON(fiber.Map{"success": false, "message": "ระบบขัดข้อง"})
	}
	return c.JSON(fiber.Map{"success": true, "data": rel})
}

// Upload — POST /admin/agent — multipart: version (x.y.z) + file (.exe) → เก็บเป็น release ล่าสุด
func Upload(c *fiber.Ctx) error {
	version := strings.TrimSpace(c.FormValue("version"))
	if !versionRe.MatchString(version) {
		return c.Status(400).JSON(fiber.Map{"success": false, "message": "version ต้องเป็นรูปแบบ x.y.z เช่น 1.0.4"})
	}
	f, err := c.FormFile("file")
	if err != nil {
		return c.Status(400).JSON(fiber.Map{"success": false, "message": "ไม่พบไฟล์ (field: file)"})
	}
	if !strings.HasSuffix(strings.ToLower(f.Filename), ".exe") {
		return c.Status(400).JSON(fiber.Map{"success": false, "message": "รับเฉพาะไฟล์ .exe"})
	}
	src, err := f.Open()
	if err != nil {
		return c.Status(400).JSON(fiber.Map{"success": false, "message": "อ่านไฟล์ไม่สำเร็จ"})
	}
	defer src.Close()

	data, err := io.ReadAll(io.LimitReader(src, 64<<20))
	if err != nil || len(data) == 0 {
		return c.Status(400).JSON(fiber.Map{"success": false, "message": "อ่านไฟล์ไม่สำเร็จ"})
	}

	rel, err := service.Save(version, data)
	if err != nil {
		log.Println(err)
		return c.Status(500).JSON(fiber.Map{"success": false, "message": "บันทึกไฟล์ไม่สำเร็จ"})
	}
	log.Printf("[agent] upload release %s (%d bytes, sha256 %s)", rel.Version, len(data), rel.SHA256[:12])
	return c.JSON(fiber.Map{"success": true, "data": rel})
}
