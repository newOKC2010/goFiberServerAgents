package routes

import (
	"time"

	"github.com/gofiber/fiber/v2"
	statusCtrl "server/src/controllers/auth/status"
	mw "server/src/middleware"
	rl "server/src/middleware/rateLimit"
)

// Status — เช็ค token (ทุก role)
func statusRoutes(app *fiber.App) {
	app.Get("/status", mw.AuthGuard("admin", "user"), rl.RateLimitByUser(60, time.Minute), statusCtrl.CheckStatus)
}
