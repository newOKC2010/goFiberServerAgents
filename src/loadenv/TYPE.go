package loadEnv

type JWT struct {
	Secret   string
	ExpireIn string
}

type EmailConfig struct {
	Email    string
	Password string
}

type MOPHAlertConfig struct {
	URL       string
	Method    string
	ClientID  string
	SecretKey string
}
