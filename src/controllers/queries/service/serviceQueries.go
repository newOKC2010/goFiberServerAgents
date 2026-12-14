package queriesService

import (
	"context"
	"log"

	"github.com/jackc/pgx/v5"
	handler "server/src/controllers/queries/handler"
	utils "server/src/controllers/queries/utils"
	conn "server/src/database"
)

// GetAll — report ทั้งหมด โดยแทน {{key}} ด้วยค่าของ รพ. นั้น (ตั้งค่าไม่ครบ = ไม่ส่ง report นั้น)
func GetAll(code string) ([]utils.Report, error) {
	rows, err := conn.DB.Query(context.Background(),
		"SELECT id, query, query_mysql, query_mssql FROM reports WHERE active ORDER BY id")
	if err != nil {
		return nil, err
	}
	reports, err := pgx.CollectRows(rows, pgx.RowToStructByPos[utils.Report])
	if err != nil {
		return nil, err
	}
	params, err := getParams(code)
	if err != nil {
		return nil, err
	}

	list := []utils.Report{}
	for _, r := range reports {
		if !fillReport(&r, params) {
			log.Printf("[queries] รพ. %s ตั้งค่าตัวแปรของ report %d ไม่ครบ → ข้าม", code, r.ID)
			continue
		}
		list = append(list, r)
	}
	return list, nil
}

func getParams(code string) (map[string]string, error) {
	rows, err := conn.DB.Query(context.Background(),
		"SELECT key, value FROM hospital_params WHERE hosp_code=$1", code)
	if err != nil {
		return nil, err
	}
	params := map[string]string{}
	var k, v string
	_, err = pgx.ForEachRow(rows, []any{&k, &v}, func() error {
		params[k] = v
		return nil
	})
	return params, err
}

func fillReport(r *utils.Report, params map[string]string) bool {
	ok := true
	if r.Query, ok = handler.Fill(r.Query, params); !ok {
		return false
	}
	for _, q := range []*string{r.QueryMysql, r.QueryMssql} {
		if q == nil {
			continue
		}
		if *q, ok = handler.Fill(*q, params); !ok {
			return false
		}
	}
	return true
}
