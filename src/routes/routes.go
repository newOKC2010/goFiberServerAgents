package routes

import "github.com/gofiber/fiber/v2"

func SetupRoutes(app *fiber.App) {
	agentRoutes(app)
	authRoutes(app)
	statusRoutes(app)
	usersRoutes(app)
	dashboardRoutes(app)
	adminRoutes(app)
}
