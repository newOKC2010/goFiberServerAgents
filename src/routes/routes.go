package routes

import (
	"github.com/gofiber/fiber/v2"
	queries "server/src/controllers/queries"
	results "server/src/controllers/results"
)

func SetupRoutes(app *fiber.App) {
	app.Get("/api/queries", queries.View)
	app.Post("/api/results", results.Save)
}
