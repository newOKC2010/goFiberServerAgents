package adminReports

import (
	"log"
	"strconv"
	"strings"

	"github.com/gofiber/fiber/v2"
	handler "server/src/controllers/admin/reports/handler"
	service "server/src/controllers/admin/reports/service"
	utils "server/src/controllers/admin/reports/utils"
)

func fail(c *fiber.Ctx, status int, message string) error {
	return c.Status(status).JSON(fiber.Map{"success": false, "message": message})
}

func serverError(c *fiber.Ctx, err error) error {
	log.Println(err)
	return fail(c, 500, "ระบบขัดข้อง")
}

// validate — เช็ค req แล้วคืน message error ("" = ผ่าน) required = db_type ที่มี รพ. ใช้อยู่ → query ของ dialect นั้นบังคับ
func validate(req *utils.SaveRequest, required map[string]bool) string {
	req.Name = strings.TrimSpace(req.Name)
	if req.Name == "" {
		return "กรุณาระบุชื่อ report"
	}
	if req.DisplayType == "" {
		req.DisplayType = "table"
	}
	if !handler.ValidateDisplayType(req.DisplayType) {
		return "display_type ต้องเป็น number, table, bar หรือ line"
	}
	if !handler.ValidateConfig(req.Config) {
		return "config ต้องเป็น JSON object"
	}
	if strings.TrimSpace(req.Query) == "" {
		return "กรุณาระบุ query สำหรับ PostgreSQL"
	}
	if !handler.IsSafeSelect(req.Query) {
		return "query (PostgreSQL) ต้องเป็น SELECT เท่านั้น และห้ามมี ;"
	}
	for _, q := range []struct {
		label   string
		dialect string
		q       *string
	}{{"MySQL", "mysql", req.QueryMysql}, {"SQL Server", "sqlserver", req.QueryMssql}} {
		if handler.CleanQuery(q.q) == nil {
			if required[q.dialect] {
				return "มี รพ. ที่ใช้ " + q.label + " อยู่ — ต้องกรอก query (" + q.label + ")"
			}
			continue
		}
		if !handler.IsSafeSelect(*q.q) {
			return "query (" + q.label + ") ต้องเป็น SELECT เท่านั้น และห้ามมี ;"
		}
	}
	return ""
}

func activeOr(req *utils.SaveRequest) bool {
	return req.Active == nil || *req.Active
}

// requiredDialects — set ของ db_type ที่มี รพ. ใช้อยู่ (mysql/sqlserver)
func requiredDialects() (map[string]bool, error) {
	dialects, err := service.RequiredDialects()
	if err != nil {
		return nil, err
	}
	need := map[string]bool{}
	for _, d := range dialects {
		need[d] = true
	}
	return need, nil
}

// List — GET /admin/reports
func List(c *fiber.Ctx) error {
	reports, err := service.ListReports()
	if err != nil {
		return serverError(c, err)
	}
	return c.JSON(reports)
}

// Create — POST /admin/reports
func Create(c *fiber.Ctx) error {
	var req utils.SaveRequest
	if err := c.BodyParser(&req); err != nil {
		return fail(c, 400, "ข้อมูลไม่ถูกต้อง")
	}
	need, err := requiredDialects()
	if err != nil {
		return serverError(c, err)
	}
	if msg := validate(&req, need); msg != "" {
		return fail(c, 400, msg)
	}
	id, err := service.CreateReport(req, activeOr(&req))
	if err != nil {
		return serverError(c, err)
	}
	return c.Status(201).JSON(fiber.Map{"success": true, "message": "เพิ่ม report สำเร็จ", "id": id})
}

// Update — PATCH /admin/reports/:id
func Update(c *fiber.Ctx) error {
	id, err := strconv.Atoi(c.Params("id"))
	if err != nil {
		return fail(c, 400, "id ไม่ถูกต้อง")
	}
	var req utils.SaveRequest
	if err := c.BodyParser(&req); err != nil {
		return fail(c, 400, "ข้อมูลไม่ถูกต้อง")
	}
	need, err := requiredDialects()
	if err != nil {
		return serverError(c, err)
	}
	if msg := validate(&req, need); msg != "" {
		return fail(c, 400, msg)
	}
	found, err := service.UpdateReport(id, req, activeOr(&req))
	if err != nil {
		return serverError(c, err)
	}
	if !found {
		return fail(c, 404, "ไม่พบ report")
	}
	return c.JSON(fiber.Map{"success": true, "message": "อัปเดต report สำเร็จ"})
}

// Delete — DELETE /admin/reports/:id ลบ report พร้อมผลลัพธ์ย้อนหลังทุก รพ.
func Delete(c *fiber.Ctx) error {
	id, err := strconv.Atoi(c.Params("id"))
	if err != nil {
		return fail(c, 400, "id ไม่ถูกต้อง")
	}
	found, err := service.DeleteReport(id)
	if err != nil {
		return serverError(c, err)
	}
	if !found {
		return fail(c, 404, "ไม่พบ report")
	}
	return c.JSON(fiber.Map{"success": true, "message": "ลบ report สำเร็จ"})
}
