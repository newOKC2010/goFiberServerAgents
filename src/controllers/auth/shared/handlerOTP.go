package authShared

import (
	"crypto/rand"
	"fmt"
	"math/big"
	"strconv"
	"strings"
)

func GenerateOTP() (string, error) {
	otp := ""
	for i := 0; i < 6; i++ {
		n, err := rand.Int(rand.Reader, big.NewInt(10))
		if err != nil {
			return "", err
		}
		otp += n.String()
	}
	return otp, nil
}

func GetExpiresInSeconds(expiresIn string, defaultSeconds int) int {
	if expiresIn == "" {
		return defaultSeconds
	}
	if value, err := strconv.Atoi(expiresIn); err == nil {
		return value
	}
	unit := expiresIn[len(expiresIn)-1:]
	valueStr := expiresIn[:len(expiresIn)-1]
	value, err := strconv.Atoi(valueStr)
	if err != nil {
		return defaultSeconds
	}
	switch strings.ToLower(unit) {
	case "s":
		return value
	case "m":
		return value * 60
	case "h":
		return value * 3600
	case "d":
		return value * 86400
	default:
		return defaultSeconds
	}
}

// FormatExpiryText แปลงวินาทีเป็นข้อความไทย เช่น "2 นาที" / "1 ชั่วโมง" / "30 วินาที"
func FormatExpiryText(sec int) string {
	switch {
	case sec%3600 == 0:
		return fmt.Sprintf("%d ชั่วโมง", sec/3600)
	case sec%60 == 0:
		return fmt.Sprintf("%d นาที", sec/60)
	default:
		return fmt.Sprintf("%d วินาที", sec)
	}
}
