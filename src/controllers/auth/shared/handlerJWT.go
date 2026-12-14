package authShared

import (
	"time"

	"github.com/golang-jwt/jwt/v5"

	loadEnv "server/src/loadenv"
)

type Claims struct {
	ID    int64  `json:"id"`
	Email string `json:"email"`
	Role  string `json:"role"` // 'admin' | 'user'
	jwt.RegisteredClaims
}

func GenerateJWT(id int64, email, role string) (string, error) {
	cfg := loadEnv.LoadJWT()
	sec := GetExpiresInSeconds(cfg.ExpireIn, 3600)
	claims := Claims{
		ID:    id,
		Email: email,
		Role:  role,
		RegisteredClaims: jwt.RegisteredClaims{
			ExpiresAt: jwt.NewNumericDate(time.Now().Add(time.Second * time.Duration(sec))),
			IssuedAt:  jwt.NewNumericDate(time.Now()),
		},
	}
	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	return token.SignedString([]byte(cfg.Secret))
}

func ValidateJWT(tokenStr string) (*Claims, error) {
	cfg := loadEnv.LoadJWT()
	token, err := jwt.ParseWithClaims(tokenStr, &Claims{}, func(t *jwt.Token) (interface{}, error) {
		return []byte(cfg.Secret), nil
	})
	if err != nil || !token.Valid {
		return nil, err
	}
	return token.Claims.(*Claims), nil
}
