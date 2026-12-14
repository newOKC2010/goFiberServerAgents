package handlerMophAlert

import (
	"fmt"
	"time"

	authShared "server/src/controllers/auth/shared"
	mophAlertUtils "server/src/controllers/alert/moph/utils"
	loadEnv "server/src/loadenv"
)

func CreateOTPFlexMessage(otpCode, fullName string) mophAlertUtils.FlexMessage {
	loc, _ := time.LoadLocation("Asia/Bangkok")
	currentTime := time.Now().In(loc).Format("02/01/2006 15:04:05")
	expiresText := authShared.FormatExpiryText(authShared.GetExpiresInSeconds(loadEnv.LoadOTPExpiresIn(), 300))
	return mophAlertUtils.FlexMessage{
		Type:    "flex",
		AltText: "รหัส OTP สำหรับระบบ QUERY",
		Contents: mophAlertUtils.FlexBubble{
			Type: "bubble",
			Header: &mophAlertUtils.FlexBox{
				Type:   "box",
				Layout: "vertical",
				Contents: []interface{}{
					mophAlertUtils.FlexText{
						Type:   "text",
						Text:   "📊 ระบบ QUERY",
						Weight: "bold",
						Size:   "md",
						Color:  "#6ee778ff",
					},
				},
			},
			Body: &mophAlertUtils.FlexBox{
				Type:    "box",
				Layout:  "vertical",
				Spacing: "md",
				Contents: []interface{}{
					mophAlertUtils.FlexText{
						Type:  "text",
						Text:  fmt.Sprintf("สวัสดี คุณ%s", fullName),
						Size:  "sm",
						Color: "#555555",
						Wrap:  true,
					},
					mophAlertUtils.FlexText{
						Type:   "text",
						Text:   "รหัส OTP ของคุณคือ:",
						Size:   "xs",
						Color:  "#888888",
						Margin: "md",
					},
					mophAlertUtils.FlexBox{
						Type:   "box",
						Layout: "vertical",
						Margin: "lg",
						Contents: []interface{}{
							mophAlertUtils.FlexText{
								Type:   "text",
								Text:   otpCode,
								Weight: "bold",
								Size:   "xxl",
								Color:  "#59f172ff",
							},
						},
					},
					mophAlertUtils.FlexText{
						Type:   "text",
						Text:   fmt.Sprintf("⏱️ รหัสนี้มีอายุ %s\n🕐 ส่งเมื่อ: %s", expiresText, currentTime),
						Size:   "xs",
						Color:  "#FF5551",
						Margin: "md",
						Wrap:   true,
					},
				},
			},
			Footer: &mophAlertUtils.FlexBox{
				Type:   "box",
				Layout: "vertical",
				Contents: []interface{}{
					mophAlertUtils.FlexText{
						Type:  "text",
						Text:  "⚠️ กรุณาอย่าแชร์รหัสนี้กับผู้อื่น",
						Size:  "xxs",
						Color: "#888888",
						Wrap:  true,
					},
				},
			},
		},
	}
}
