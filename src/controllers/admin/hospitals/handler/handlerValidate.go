package adminHospitalsHandler

import (
	"crypto/rand"
	"encoding/hex"
	"regexp"
)

var codeRegex = regexp.MustCompile(`^\d{5}$`)

func ValidateCode(code string) string {
	if !codeRegex.MatchString(code) {
		return "รหัสโรงพยาบาลต้องเป็นตัวเลข 5 หลัก"
	}
	return ""
}

func ValidateDBType(dbType string) string {
	if dbType != "postgres" && dbType != "mysql" && dbType != "sqlserver" {
		return "db_type ต้องเป็น postgres, mysql หรือ sqlserver"
	}
	return ""
}

// NewAPIKey — สุ่ม api_key 64 ตัวอักษร (hex ของ 32 bytes)
func NewAPIKey() (string, error) {
	b := make([]byte, 32)
	if _, err := rand.Read(b); err != nil {
		return "", err
	}
	return hex.EncodeToString(b), nil
}
