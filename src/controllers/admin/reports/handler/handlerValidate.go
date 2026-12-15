package adminReportsHandler

import (
	"encoding/json"
	"regexp"
	"sort"
	"strings"
)

var (
	placeholder    = regexp.MustCompile(`\{\{\s*(\w+)\s*\}\}`)
	displayTypes   = map[string]bool{"number": true, "table": true, "bar": true, "line": true}
)

// IsSafeSelect — กฎเดียวกับฝั่ง agent: ต้องขึ้นต้น SELECT และห้ามมี ; (กัน multi-statement)
func IsSafeSelect(q string) bool {
	q = strings.TrimSpace(strings.ToUpper(q))
	return strings.HasPrefix(q, "SELECT") && !strings.Contains(q, ";")
}

func ValidateDisplayType(t string) bool { return displayTypes[t] }

// ValidateConfig — config ต้องเป็น JSON object เท่านั้น (null/ว่างผ่าน)
func ValidateConfig(raw json.RawMessage) bool {
	if len(raw) == 0 || string(raw) == "null" {
		return true
	}
	var m map[string]json.RawMessage
	return json.Unmarshal(raw, &m) == nil
}

// CleanConfig — ว่าง/null → {}
func CleanConfig(raw json.RawMessage) json.RawMessage {
	if !ValidateConfig(raw) {
		return json.RawMessage("{}")
	}
	return raw
}

// ParamKeys — รวม {{key}} ที่ query ทุก dialect ใช้ (unique, เรียงตามตัวอักษร)
func ParamKeys(queries ...string) []string {
	seen := map[string]bool{}
	for _, q := range queries {
		for _, m := range placeholder.FindAllStringSubmatch(q, -1) {
			seen[m[1]] = true
		}
	}
	keys := make([]string, 0, len(seen))
	for k := range seen {
		keys = append(keys, k)
	}
	sort.Strings(keys)
	return keys
}

// CleanQuery — ว่าง/space → nil (เก็บ NULL), มีค่า → คืน pointer
func CleanQuery(q *string) *string {
	if q == nil || strings.TrimSpace(*q) == "" {
		return nil
	}
	return q
}
