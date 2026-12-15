package middleware

import (
	"context"
	"strings"
	"time"

	"github.com/gofiber/fiber/v2"
	authShared "server/src/controllers/auth/shared"
	conn "server/src/database"
)

// AuthHospital — ตรวจ API key และคืน hosp_code (สำหรับ agent) พร้อมบันทึก last_seen
func AuthHospital(c *fiber.Ctx) (string, error) {
	key := c.Get("Authorization")
	var code string
	err := conn.DB.QueryRow(context.Background(),
		"UPDATE hospitals SET last_seen=now() WHERE api_key=$1 AND active RETURNING code", key).Scan(&code)
	return code, err
}

// AuthGuard ตรวจ JWT + token ใน DB + is_active + role (สำหรับ user)
// allowedRoles เช่น "admin", "user"
func AuthGuard(allowedRoles ...string) fiber.Handler {
	return func(c *fiber.Ctx) error {
		auth := c.Get("Authorization")
		if !strings.HasPrefix(auth, "Bearer ") {
			return c.Status(401).JSON(fiber.Map{"success": false, "message": "ไม่พบ token"})
		}
		tokenStr := strings.TrimPrefix(auth, "Bearer ")

		claims, err := authShared.ValidateJWT(tokenStr)
		if err != nil {
			return c.Status(401).JSON(fiber.Map{"success": false, "message": "token ไม่ถูกต้องหรือหมดอายุ"})
		}

		var exists bool
		if err := conn.DB.QueryRow(context.Background(),
			`SELECT EXISTS(SELECT 1 FROM user_tokens
			 WHERE user_id=$1 AND token=$2 AND expires_at > $3)`,
			claims.ID, tokenStr, time.Now(),
		).Scan(&exists); err != nil || !exists {
			return c.Status(401).JSON(fiber.Map{"success": false, "message": "token หมดอายุหรือถูกยกเลิก"})
		}

		var active bool
		var dbRole string
		var hospCode *string
		if err := conn.DB.QueryRow(context.Background(),
			`SELECT is_active, COALESCE(role, ''), hosp_code FROM users WHERE id=$1`, claims.ID,
		).Scan(&active, &dbRole, &hospCode); err != nil {
			return c.Status(500).JSON(fiber.Map{"success": false, "message": "ระบบขัดข้อง"})
		}
		if !active {
			return c.Status(403).JSON(fiber.Map{"success": false, "message": "บัญชีถูกระงับ"})
		}

		allowed := false
		for _, r := range allowedRoles {
			if r == dbRole {
				allowed = true
				break
			}
		}
		if !allowed {
			return c.Status(403).JSON(fiber.Map{"success": false, "message": "ไม่มีสิทธิ์เข้าถึง"})
		}
		claims.Role = dbRole // ให้ handler ข้างหลังเห็น role จริง

		c.Locals("claims", claims)
		c.Locals("hosp_code", hospCode) // *string: nil = เห็นทุก รพ.
		return c.Next()
	}
}

// ScopedHospCode — รพ. ที่ user ถูกจำกัดให้เห็น
// "" = เห็นทุก รพ. (admin เห็นทุก รพ. เสมอ แม้จะผูก hosp_code ไว้)
// user ที่ hosp_code ว่าง (ข้อมูลผิดกฎ ปกติสร้างไม่ได้) → คืน "-" = ไม่ match รพ. ไหนเลย
func ScopedHospCode(c *fiber.Ctx) string {
	if claims, ok := c.Locals("claims").(*authShared.Claims); ok && claims.Role == "admin" {
		return ""
	}
	if code, ok := c.Locals("hosp_code").(*string); ok && code != nil && *code != "" {
		return *code
	}
	return "-"
}
