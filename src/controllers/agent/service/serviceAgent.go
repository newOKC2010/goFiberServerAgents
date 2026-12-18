package agentService

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"os"
	"path/filepath"

	"github.com/jackc/pgx/v5"
	conn "server/src/database"
)

// โฟลเดอร์เก็บ exe ที่แจกให้ agent — relative กับ working dir ของ server (docker mount เป็น volume)
const DistDir = "agent_dist"

// Release — exe เวอร์ชันล่าสุดที่แจกให้ agent
type Release struct {
	Version string `json:"version"`
	SHA256  string `json:"sha256"`
	Path    string `json:"-"` // path ไฟล์บนเครื่อง server — ไม่ส่งออกไป
}

// Latest — release ล่าสุด (nil, nil = ยังไม่เคย upload)
func Latest() (*Release, error) {
	var r Release
	err := conn.DB.QueryRow(context.Background(),
		"SELECT version, sha256, path FROM agent_release WHERE id=1").
		Scan(&r.Version, &r.SHA256, &r.Path)
	if err == pgx.ErrNoRows {
		return nil, nil
	}
	return &r, err
}

// Save — เขียน exe ลง disk + บันทึก version/sha256 แถวเดียว (เก็บแค่ล่าสุด ไฟล์เก่าถูกทับ)
func Save(version string, data []byte) (*Release, error) {
	if err := os.MkdirAll(DistDir, 0o755); err != nil {
		return nil, err
	}
	sum := sha256.Sum256(data)
	path := filepath.Join(DistDir, "agent.exe")
	if err := os.WriteFile(path, data, 0o644); err != nil {
		return nil, err
	}
	r := &Release{Version: version, SHA256: hex.EncodeToString(sum[:]), Path: path}
	_, err := conn.DB.Exec(context.Background(),
		`INSERT INTO agent_release (id, version, sha256, path) VALUES (1,$1,$2,$3)
		 ON CONFLICT (id) DO UPDATE SET version=$1, sha256=$2, path=$3, uploaded_at=NOW()`,
		r.Version, r.SHA256, r.Path)
	return r, err
}
