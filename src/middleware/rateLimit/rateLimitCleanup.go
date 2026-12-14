package ratelimit

import "time"

// init — ล้าง entry ที่หมดอายุทิ้งทุก 5 นาที กัน map โตเรื่อยๆ
func init() {
	go func() {
		for range time.Tick(5 * time.Minute) {
			cleanExpired()
		}
	}()
}

func cleanExpired() {
	now := time.Now()
	globalLock.Lock()
	defer globalLock.Unlock()
	for _, m := range []map[string]*UserRateLimit{ipLimits, emailLimits, userLimits} {
		for k, lim := range m {
			lim.mu.Lock()
			expired := now.After(lim.resetTime)
			lim.mu.Unlock()
			if expired {
				delete(m, k)
			}
		}
	}
}
