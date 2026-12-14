package usersCreateHandler

import (
	"net/mail"
	"regexp"
)

var cidRegex = regexp.MustCompile(`^\d{13}$`)

func ValidateCID(cid string) string {
	if !cidRegex.MatchString(cid) {
		return "เลขบัตรประชาชนต้องเป็นตัวเลข 13 หลัก"
	}
	return ""
}

func ValidateEmail(email string) string {
	if _, err := mail.ParseAddress(email); err != nil {
		return "email ไม่ถูกต้อง"
	}
	return ""
}

func ValidateRole(role string) string {
	if role != "admin" && role != "user" {
		return "role ต้องเป็น admin หรือ user"
	}
	return ""
}
