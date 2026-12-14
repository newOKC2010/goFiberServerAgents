package mophAlert

import (
	"bytes"
	"crypto/tls"
	"encoding/json"
	"io"
	"log"
	"net/http"
	"strings"
	"time"

	handlerMophAlert "server/src/controllers/alert/moph/handler"
	mophAlertUtils "server/src/controllers/alert/moph/utils"
	loadEnv "server/src/loadenv"
)

func returnError(msg string, code int) mophAlertUtils.AlertResponse {
	return mophAlertUtils.AlertResponse{Message: msg, MessageCode: code}
}

func SendAlert(payload mophAlertUtils.FlexAlertPayload) mophAlertUtils.AlertResponse {
	env := loadEnv.LoadMOPHAlert()
	apiURL := env.URL
	if apiURL == "" {
		apiURL = "https://api.example.com/alert"
	}

	jsonData, err := json.Marshal(payload)
	if err != nil {
		log.Printf("JSON error: %v", err)
		return returnError("ส่งแจ้งเตือนไม่สำเร็จ", 500)
	}

	method := env.Method
	if method == "" {
		method = "POST"
	}

	req, err := http.NewRequest(method, apiURL, bytes.NewBuffer(jsonData))
	if err != nil {
		log.Printf("Request error: %v", err)
		return returnError("ส่งแจ้งเตือนไม่สำเร็จ", 500)
	}

	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("client-key", env.ClientID)
	req.Header.Set("secret-key", env.SecretKey)

	client := &http.Client{
		Timeout: 30 * time.Second,
		Transport: &http.Transport{
			TLSClientConfig: &tls.Config{InsecureSkipVerify: true},
		},
	}
	resp, err := client.Do(req)
	if err != nil {
		log.Printf("HTTP error: %v", err)
		return returnError("ส่งแจ้งเตือนไม่สำเร็จ", 500)
	}
	defer resp.Body.Close()

	bodyBytes, err := io.ReadAll(resp.Body)
	if err != nil {
		log.Printf("Read error: %v", err)
		return returnError("ส่งแจ้งเตือนไม่สำเร็จ", 500)
	}

	var result mophAlertUtils.AlertResponse
	if err := json.Unmarshal(bodyBytes, &result); err != nil {
		log.Printf("JSON decode error: %v", err)
		return returnError("ส่งแจ้งเตือนไม่สำเร็จ", 500)
	}

	log.Printf("ส่งแจ้งเตือนไปยัง CID: %s", strings.Join(payload.CID, ", "))
	log.Printf("สถานะ: %d - %s", result.MessageCode, result.Message)

	return result
}

func SendMophOTP(cid, otpCode, fullName string) mophAlertUtils.AlertResponse {
	flexMsg := handlerMophAlert.CreateOTPFlexMessage(otpCode, fullName)
	payload := mophAlertUtils.FlexAlertPayload{
		CID:      []string{cid},
		Messages: []mophAlertUtils.FlexMessage{flexMsg},
	}
	return SendAlert(payload)
}
