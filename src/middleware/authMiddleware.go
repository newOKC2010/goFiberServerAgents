package middleware

import (
	"context"

	"github.com/gofiber/fiber/v2"
	conn "server/src/database"
)

// AuthHospital — ตรวจ API key และคืน hosp_code
func AuthHospital(c *fiber.Ctx) (string, error) {
	key := c.Get("Authorization")
	var code string
	err := conn.DB.QueryRow(context.Background(),
		"SELECT code FROM hospitals WHERE api_key=$1", key).Scan(&code)
	return code, err
}
