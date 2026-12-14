package routes

import (
	"time"

	"github.com/gofiber/fiber/v2"
	queries "server/src/controllers/queries"
	results "server/src/controllers/results"
	rl "server/src/middleware/rateLimit"
)

// Agent API — auth ด้วย api_key ของ รพ. (เช็คใน controller) + กัน brute-force api_key ด้วย IP limit
func agentRoutes(app *fiber.App) {
	app.Get("/api/queries", rl.RateLimitByIP(30, time.Minute), queries.View)
	app.Post("/api/results", rl.RateLimitByIP(60, time.Minute), results.Save)
}
