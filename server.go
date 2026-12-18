package main

import (
	"log"

	"github.com/gofiber/fiber/v2"
	conn "server/src/database"
	loadEnv "server/src/loadenv"
	cors "server/src/middleware/cors"
	routes "server/src/routes"
)

func main() {
	port := loadEnv.LoadPort()
	if port == "" {
		log.Fatal("PORT is not set")
	}

	conn.ConnectDB()

	app := fiber.New(fiber.Config{BodyLimit: 64 << 20}) // 64MB — รองรับ upload agent.exe
	cors.CorsConfig(app)
	routes.SetupRoutes(app)

	log.Printf("Server started on port: %s", port)

	if err := app.Listen(":" + port); err != nil {
		log.Fatal(err)
	}
}
