package routes

import (
	"github.com/gofiber/fiber/v2"
	login "server/src/controllers/auth/login"
	statusCtrl "server/src/controllers/auth/status"
	queries "server/src/controllers/queries"
	results "server/src/controllers/results"
	usersCreate "server/src/controllers/users/create"
	mw "server/src/middleware"
)

func SetupRoutes(app *fiber.App) {
	// Agent API — auth ด้วย api_key ของ รพ.
	app.Get("/api/queries", queries.View)
	app.Post("/api/results", results.Save)

	// User auth — OTP ทาง email + MOPH LINE
	auth := app.Group("/auth")
	auth.Post("/request-otp", login.RequestOTP)
	auth.Post("/verify-otp", login.VerifyOTP)

	// Status — เช็ค token (ทุก role)
	app.Get("/status", mw.AuthGuard("admin", "user"), statusCtrl.CheckStatus)

	// Users — admin สร้าง user ใหม่
	app.Post("/users", mw.AuthGuard("admin"), usersCreate.Create)
}
