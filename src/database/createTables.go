package database

import (
	"context"
	"log"

	"github.com/jackc/pgx/v5/pgxpool"
)

func CreateTables(db *pgxpool.Pool) error {
	schema := `
	-- Table: hospitals (รพ. ที่ส่งข้อมูลเข้ามา + api_key สำหรับ auth)
	CREATE TABLE IF NOT EXISTS hospitals (
		code    TEXT PRIMARY KEY,
		name    TEXT,
		api_key TEXT,
		active  BOOLEAN DEFAULT TRUE,
		db_type TEXT NOT NULL DEFAULT 'postgres' CHECK (db_type IN ('postgres','mysql','sqlserver'))
	);

	-- Table: reports (รายการ query ที่ สสจ. อยากรู้ — เพิ่มได้เรื่อยๆ ไม่ต้องแก้โค้ด)
	CREATE TABLE IF NOT EXISTS reports (
		id          SERIAL PRIMARY KEY,
		name        TEXT,
		query       TEXT,    -- สำหรับ รพ. ที่เป็น postgres
		query_mysql TEXT,    -- สำหรับ รพ. ที่เป็น mysql/mariadb
		query_mssql TEXT     -- สำหรับ รพ. ที่เป็น sqlserver
	);

	-- เพิ่ม column ให้ตาราง reports ที่สร้างไว้ก่อนหน้า
	ALTER TABLE reports ADD COLUMN IF NOT EXISTS query_mssql TEXT;

	-- Table: results (คำตอบล่าสุดของแต่ละ รพ. ต่อแต่ละ report)
	CREATE TABLE IF NOT EXISTS results (
		hosp_code  TEXT REFERENCES hospitals,
		report_id  INT  REFERENCES reports,
		data       JSONB,
		updated_at TIMESTAMPTZ DEFAULT NOW(),
		PRIMARY KEY (hosp_code, report_id)
	);
	`

	_, err := db.Exec(context.Background(), schema)
	if err != nil {
		log.Printf("Error creating tables: %v", err)
		return err
	}
	return nil
}
