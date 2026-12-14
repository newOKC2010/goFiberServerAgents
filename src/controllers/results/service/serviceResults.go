package resultsService

import (
	"context"
	"encoding/json"

	conn "server/src/database"
)

func Save(code string, reportID int, data json.RawMessage) error {
	_, err := conn.DB.Exec(context.Background(), `
		WITH latest AS (
			INSERT INTO results (hosp_code, report_id, data) VALUES ($1,$2,$3)
			ON CONFLICT (hosp_code, report_id) DO UPDATE SET data=$3, updated_at=now()
		)
		INSERT INTO results_daily (hosp_code, report_id, snap_date, data) VALUES ($1,$2,CURRENT_DATE,$3)
		ON CONFLICT (hosp_code, report_id, snap_date) DO UPDATE SET data=$3`,
		code, reportID, data)
	return err
}
