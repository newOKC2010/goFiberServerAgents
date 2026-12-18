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

	-- ข้อมูลสำหรับ dashboard — บอกหน้าเว็บว่าจะจัดกลุ่ม/แสดงผล report นี้ยังไง
	ALTER TABLE reports
		ADD COLUMN IF NOT EXISTS description  TEXT,
		ADD COLUMN IF NOT EXISTS category     TEXT,                           -- หมวด เช่น OPD, IPD, ER
		ADD COLUMN IF NOT EXISTS display_type TEXT    NOT NULL DEFAULT 'table', -- number | table | bar | line
		ADD COLUMN IF NOT EXISTS config       JSONB   NOT NULL DEFAULT '{}',    -- ตัวเลือกการแสดงผล เช่น {"value":"total","unit":"คน"}
		ADD COLUMN IF NOT EXISTS sort_order   INT     NOT NULL DEFAULT 0,
		ADD COLUMN IF NOT EXISTS active       BOOLEAN NOT NULL DEFAULT TRUE;    -- false = ไม่ส่งให้ agent และไม่ขึ้น dashboard

	-- เวลาล่าสุดที่ agent ของ รพ. ติดต่อเข้ามา
	ALTER TABLE hospitals ADD COLUMN IF NOT EXISTS last_seen TIMESTAMPTZ;

	-- เวอร์ชัน agent ที่ รพ. รันอยู่ (agent แนบมากับทุกครั้งที่ส่งผลลัพธ์)
	ALTER TABLE hospitals ADD COLUMN IF NOT EXISTS agent_version TEXT;

	-- Table: agent_release (exe ล่าสุดที่ agent จะมาเช็ค/ดึงไปอัปเดตตัวเอง — เก็บแถวเดียว)
	CREATE TABLE IF NOT EXISTS agent_release (
		id          INT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
		version     TEXT NOT NULL,
		sha256      TEXT NOT NULL,
		path        TEXT NOT NULL,
		uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
	);

	-- api_key ห้ามซ้ำ (NULL ได้หลายตัว) — กัน รพ. 2 แห่งใช้ key เดียวกันแล้วส่งข้อมูลทับกันเงียบๆ
	CREATE UNIQUE INDEX IF NOT EXISTS hospitals_api_key_key ON hospitals(api_key);

	-- Table: results (คำตอบล่าสุดของแต่ละ รพ. ต่อแต่ละ report)
	CREATE TABLE IF NOT EXISTS results (
		hosp_code  TEXT REFERENCES hospitals,
		report_id  INT  REFERENCES reports,
		data       JSONB,
		updated_at TIMESTAMPTZ DEFAULT NOW(),
		PRIMARY KEY (hosp_code, report_id)
	);

	-- Table: results_daily (ประวัติย้อนหลัง — ค่าสุดท้ายของแต่ละวัน ต่อ รพ. ต่อ report)
	CREATE TABLE IF NOT EXISTS results_daily (
		hosp_code TEXT REFERENCES hospitals,
		report_id INT  REFERENCES reports,
		snap_date DATE,
		data      JSONB,
		PRIMARY KEY (hosp_code, report_id, snap_date)
	);

	-- Table: hospital_params (ค่าตัวแปร {{key}} ใน query ของแต่ละ รพ. เช่น รหัสแผนก)
	CREATE TABLE IF NOT EXISTS hospital_params (
		hosp_code TEXT REFERENCES hospitals,
		key       TEXT,
		value     TEXT NOT NULL CHECK (value ~ '^[A-Za-z0-9_.,-]+$'),
		PRIMARY KEY (hosp_code, key)
	);

	-- Table: users (ผู้ใช้ระบบส่วนกลาง — สสจ./admin สร้างโดย admin เท่านั้น)
	CREATE TABLE IF NOT EXISTS users (
		id             BIGSERIAL PRIMARY KEY,
		cid            VARCHAR(13) NOT NULL UNIQUE,
		first_name     VARCHAR(100) NOT NULL,
		last_name      VARCHAR(100) NOT NULL,
		email          VARCHAR(255) UNIQUE,              -- NULL = login ไม่ได้
		role           VARCHAR(10) DEFAULT 'user',        -- 'admin' | 'user'
		hosp_code      TEXT REFERENCES hospitals(code),    -- NULL = เห็นทุก รพ. / ระบุ = รพ. นั้นแห่งเดียว
		is_active      BOOLEAN NOT NULL DEFAULT TRUE,
		otp_code       VARCHAR(10),
		otp_expires_at TIMESTAMPTZ,
		created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
		updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
	);

	-- Table: user_tokens (JWT token ผู้ใช้ — 1 user 1 session)
	CREATE TABLE IF NOT EXISTS user_tokens (
		user_id    BIGINT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
		token      TEXT NOT NULL,
		expires_at TIMESTAMPTZ NOT NULL,
		login_last TIMESTAMPTZ NOT NULL DEFAULT NOW()
	);

	-- user ผูกกับ รพ. (NULL = เห็นทุก รพ.) — ใช้จำกัดการมองเห็นของ role 'user'
	ALTER TABLE users ADD COLUMN IF NOT EXISTS hosp_code TEXT REFERENCES hospitals(code);

	-- admin คนแรก (เปลี่ยน email เป็นของจริงเพื่อ login ผ่าน OTP)
	INSERT INTO users (cid, first_name, last_name, email, role)
	VALUES ('0000000000000', 'Admin', 'System', 'admin@example.com', 'admin')
	ON CONFLICT (cid) DO NOTHING;
	`

	_, err := db.Exec(context.Background(), schema)
	if err != nil {
		log.Printf("Error creating tables: %v", err)
		return err
	}
	return nil
}
