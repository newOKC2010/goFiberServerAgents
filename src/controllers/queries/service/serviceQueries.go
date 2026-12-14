package queriesService

import (
	"context"

	"github.com/jackc/pgx/v5"
	utils "server/src/controllers/queries/utils"
	conn "server/src/database"
)

func GetAll() ([]utils.Report, error) {
	rows, err := conn.DB.Query(context.Background(),
		"SELECT id, query, query_mysql, query_mssql FROM reports")
	if err != nil {
		return nil, err
	}
	return pgx.CollectRows(rows, pgx.RowToStructByPos[utils.Report])
}
