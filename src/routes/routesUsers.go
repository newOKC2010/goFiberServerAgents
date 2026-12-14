package routes

import (
	"time"

	"github.com/gofiber/fiber/v2"
	usersCreate "server/src/controllers/users/create"
	mw "server/src/middleware"
	rl "server/src/middleware/rateLimit"
)

// Users — admin สร้าง user ใหม่
func usersRoutes(app *fiber.App) {
	app.Post("/users", mw.AuthGuard("admin"), rl.RateLimitByUser(10, time.Minute), usersCreate.Create)
}
