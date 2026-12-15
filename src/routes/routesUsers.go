package routes

import (
	"time"

	"github.com/gofiber/fiber/v2"
	usersCreate "server/src/controllers/users/create"
	usersList "server/src/controllers/users/list"
	usersUpdate "server/src/controllers/users/update"
	mw "server/src/middleware"
	rl "server/src/middleware/rateLimit"
)

// Users — admin จัดการผู้ใช้
func usersRoutes(app *fiber.App) {
	app.Get("/users", mw.AuthGuard("admin"), rl.RateLimitByUser(30, time.Minute), usersList.List)     // รายชื่อผู้ใช้ทั้งหมด
	app.Post("/users", mw.AuthGuard("admin"), rl.RateLimitByUser(10, time.Minute), usersCreate.Create) // สร้าง user ใหม่
	app.Patch("/users/:id", mw.AuthGuard("admin"), rl.RateLimitByUser(10, time.Minute), usersUpdate.Update) // แก้ role / is_active
}
