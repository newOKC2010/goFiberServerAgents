package main

import (
	"log"

	"github.com/gofiber/fiber/v2"
	conn "server/src/database"
	loadEnv "server/src/loadenv"
	routes "server/src/routes"
)

func main() {
	port := loadEnv.LoadPort()
	if port == "" {
		log.Fatal("PORT is not set")
	}

	conn.ConnectDB()

	app := fiber.New()
	routes.SetupRoutes(app)

	log.Printf("Server started on port: %s", port)

	if err := app.Listen(":" + port); err != nil {
		log.Fatal(err)
	}
}
