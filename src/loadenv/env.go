package loadEnv

import (
	"os"

	"github.com/joho/godotenv"
)

func init() {
	godotenv.Load(".env_server")
	godotenv.Load(".env")
}

func LoadPort() string {
	return os.Getenv("PORT")
}

func LoadDBUrl() string {
	return os.Getenv("DB_DSN")
}

func LoadCreateModel() string {
	return os.Getenv("CREATE_MODEL")
}
