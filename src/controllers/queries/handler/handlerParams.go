package queriesHandler

import "regexp"

var (
	placeholder = regexp.MustCompile(`\{\{\s*(\w+)\s*\}\}`)
	safeValue   = regexp.MustCompile(`^[A-Za-z0-9_.,-]+$`) // กัน SQL injection จากค่าที่ต่อ string
)

// Fill — แทน {{key}} ด้วยค่าของ รพ. (false = ตัวแปรยังไม่ได้ตั้งค่า หรือค่าไม่ปลอดภัย)
func Fill(q string, params map[string]string) (string, bool) {
	ok := true
	out := placeholder.ReplaceAllStringFunc(q, func(m string) string {
		v := params[placeholder.FindStringSubmatch(m)[1]]
		if !safeValue.MatchString(v) {
			ok = false
		}
		return v
	})
	return out, ok
}
