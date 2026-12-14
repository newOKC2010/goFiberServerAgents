package database

import (
	"context"
	"log"

	"github.com/jackc/pgx/v5/pgxpool"
	loadEnv "server/src/loadenv"
)

var DB *pgxpool.Pool

func ConnectDB() *pgxpool.Pool {
	if DB != nil {
		return DB
	}
	var err error
	DB, err = pgxpool.New(context.Background(), loadEnv.LoadDBUrl())
	if err != nil {
		log.Fatalf("connect database failed: %v", err)
	}
	if err = DB.Ping(context.Background()); err != nil {
		log.Fatalf("connect database failed (ping): %v", err)
	}
	log.Println("connect database success")

	if loadEnv.LoadCreateModel() == "true" {
		log.Println("Creating tables...")
		if err := CreateTables(DB); err != nil {
			log.Fatalf("Failed to create tables: %v", err)
		}
		log.Println("Tables created successfully")
	} else {
		log.Println("model creation skipped (CREATE_MODEL=false)")
	}

	return DB
}
