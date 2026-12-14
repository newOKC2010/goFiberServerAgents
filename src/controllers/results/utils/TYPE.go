package resultsUtils

import "encoding/json"

type ResultIn struct {
	ReportID int             `json:"report_id"`
	Data     json.RawMessage `json:"data"`
}
