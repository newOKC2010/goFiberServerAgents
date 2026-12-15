package loadEnv

import (
	"os"
	"strconv"
	"strings"

	"github.com/joho/godotenv"
)

func init() {
	//godotenv.Load(".env_server")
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

func LoadJWT() JWT {
	return JWT{
		Secret:   os.Getenv("JWT_SECRET"),
		ExpireIn: os.Getenv("JWT_EXPIRES_IN"),
	}
}

func LoadOTPExpiresIn() string {
	return os.Getenv("OTP_EXPIRES_IN")
}

func LoadEmail() EmailConfig {
	return EmailConfig{
		Email:    os.Getenv("EMAIL"),
		Password: os.Getenv("EMAIL_PASSWORD"),
	}
}

func LoadMOPHAlert() MOPHAlertConfig {
	return MOPHAlertConfig{
		URL:       os.Getenv("MOPH_ALERT_URL"),
		Method:    os.Getenv("MOPH_ALERT_METHOD"),
		ClientID:  os.Getenv("MOPH_ALERT_CLIENT_ID"),
		SecretKey: os.Getenv("MOPH_ALERT_SECRET_KEY"),
	}
}

func splitEnv(key, def string) []string {
	v := os.Getenv(key)
	if v == "" {
		v = def
	}
	return strings.Split(v, ",")
}

// LoadCORS — ค่า CORS จาก env (CORS_ORIGIN ว่าง = อนุญาตแค่ localhost:3000)
func LoadCORS() CORS {
	credentials, _ := strconv.ParseBool(os.Getenv("CORS_CREDENTIALS"))
	return CORS{
		Origins:     splitEnv("CORS_ORIGIN", "http://localhost:3000"),
		Credentials: credentials,
		Methods:     splitEnv("CORS_METHODS", "GET,POST,PUT,PATCH,DELETE,OPTIONS"),
		Headers:     splitEnv("CORS_ALLOWED_HEADERS", "Content-Type,Authorization"),
	}
}
