package handlerEmailAlert

import (
	"fmt"
	"time"

	authShared "server/src/controllers/auth/shared"
	loadEnv "server/src/loadenv"
)

func CreateOTPEmailHTML(otpCode, fullName, purpose string) string {
	loc, _ := time.LoadLocation("Asia/Bangkok")
	currentTime := time.Now().In(loc).Format("02/01/2006 15:04:05")
	expiresText := authShared.FormatExpiryText(authShared.GetExpiresInSeconds(loadEnv.LoadOTPExpiresIn(), 300))
	return fmt.Sprintf(`
<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;font-family:Arial,sans-serif;background:#f4f4f4;">
<div style="max-width:600px;margin:40px auto;background:white;border-radius:10px;overflow:hidden;box-shadow:0 2px 10px rgba(0,0,0,0.1);">
  <div style="background:linear-gradient(135deg,#43a047 0%%,#2e7d32 100%%);padding:30px;text-align:center;">
    <h1 style="margin:0;color:white;font-size:24px;">📊 ระบบ QUERY</h1>
  </div>
  <div style="padding:40px 30px;">
    <p style="color:#333;">สวัสดีคุณ <strong>%s</strong></p>
    <p style="color:#555;font-size:14px;">%s</p>
    <div style="background:#f1fff4;border:2px dashed #6ee778;border-radius:8px;padding:30px;text-align:center;margin:30px 0;">
      <p style="margin:0 0 10px;color:#888;font-size:12px;">รหัส OTP ของคุณ</p>
      <div style="font-size:36px;font-weight:bold;color:#2e7d32;letter-spacing:8px;">%s</div>
    </div>
    <div style="background:#fff3cd;border-left:4px solid #ffc107;padding:15px;border-radius:4px;">
      <p style="margin:0;color:#856404;font-size:13px;">⏱️ <strong>รหัสนี้มีอายุ %s</strong><br>🕐 ส่งเมื่อ: <strong>%s</strong></p>
    </div>
  </div>
  <div style="background:#f8f9fa;padding:20px;text-align:center;border-top:1px solid #e9ecef;">
    <p style="margin:0;color:#6c757d;font-size:12px;">© ระบบ QUERY — กรุณาอย่าตอบกลับอีเมลนี้</p>
  </div>
</div>
</body>
</html>
`, fullName, purpose, otpCode, expiresText, currentTime)
}
