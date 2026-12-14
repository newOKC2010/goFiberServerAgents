package resultsService

import (
	"context"
	"encoding/json"

	conn "server/src/database"
)

func Save(code string, reportID int, data json.RawMessage) error {
	_, err := conn.DB.Exec(context.Background(), `
		INSERT INTO results (hosp_code, report_id, data) VALUES ($1,$2,$3)
		ON CONFLICT (hosp_code, report_id) DO UPDATE SET data=$3, updated_at=now()`,
		code, reportID, data)
	return err
}
