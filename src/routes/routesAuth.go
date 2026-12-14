package routes

import (
	"time"

	"github.com/gofiber/fiber/v2"
	login "server/src/controllers/auth/login"
	rl "server/src/middleware/rateLimit"
)

// User auth — OTP ทาง email + MOPH LINE — limit ต่อ email กันสแปม OTP / เดารหัส
func authRoutes(app *fiber.App) {
	auth := app.Group("/auth")
	auth.Post("/request-otp", rl.RateLimitByEmail(3, time.Minute), login.RequestOTP)
	auth.Post("/verify-otp", rl.RateLimitByEmail(5, time.Minute), login.VerifyOTP)
}
