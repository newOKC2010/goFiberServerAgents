package adminHospitalsHandler

import (
	"crypto/rand"
	"encoding/hex"
	"regexp"
)

var (
	codeRegex  = regexp.MustCompile(`^\d{5}$`)
	keyRegex   = regexp.MustCompile(`^\w+$`)
	valueRegex = regexp.MustCompile(`^[A-Za-z0-9_.,-]+$`) // ตรงกับ CHECK ของ hospital_params.value
)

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

// ValidateParams — เช็ค key/value ทุกคู่ (คืน key ที่ผิดกฎตัวแรก, "" = ผ่าน)
func ValidateParams(params map[string]string) string {
	for k, v := range params {
		if !keyRegex.MatchString(k) {
			return "key " + k
		}
		if !valueRegex.MatchString(v) {
			return "value ของ " + k
		}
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
