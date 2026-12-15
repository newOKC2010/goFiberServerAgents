package cors

import (
	"strings"

	"github.com/gofiber/fiber/v2"
	fibercors "github.com/gofiber/fiber/v2/middleware/cors"
	loadEnv "server/src/loadenv"
)

// CorsConfig — ตั้งค่า CORS จาก env: CORS_ORIGIN, CORS_CREDENTIALS, CORS_METHODS, CORS_ALLOWED_HEADERS
func CorsConfig(app *fiber.App) {
	cfg := loadEnv.LoadCORS()
	app.Use(fibercors.New(fibercors.Config{
		AllowOrigins:     strings.Join(cfg.Origins, ","),
		AllowCredentials: cfg.Credentials,
		AllowMethods:     strings.Join(cfg.Methods, ","),
		AllowHeaders:     strings.Join(cfg.Headers, ","),
	}))
}
