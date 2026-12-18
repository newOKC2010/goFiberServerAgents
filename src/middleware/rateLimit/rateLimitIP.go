package ratelimit

import (
	"fmt"
	"log"
	"strings"
	"time"

	"github.com/gofiber/fiber/v2"
)

func RateLimitByIP(maxRequests int, duration time.Duration) fiber.Handler {
	return func(c *fiber.Ctx) error {
		key := getRealIP(c) + "|" + c.Path() // แยกถังต่อ path — ไม่ให้ traffic route อื่นมากิน limit
		now := time.Now()

		globalLock.Lock()
		lim, exists := ipLimits[key]
		if !exists {
			lim = &UserRateLimit{count: 0, resetTime: now.Add(duration)}
			ipLimits[key] = lim
		}
		globalLock.Unlock()

		lim.mu.Lock()
		defer lim.mu.Unlock()

		if now.After(lim.resetTime) {
			lim.count = 0
			lim.resetTime = now.Add(duration)
		}
		if lim.count >= maxRequests {
			log.Printf("Rate limit IP: %s path=%s", getRealIP(c), c.Path())
			return c.Status(429).JSON(fiber.Map{
				"success": false,
				"message": fmt.Sprintf("เกินขีดจำกัด %d ครั้งต่อ %v", maxRequests, duration),
			})
		}
		lim.count++
		return c.Next()
	}
}

func getRealIP(c *fiber.Ctx) string {
	for _, h := range []string{"X-Forwarded-For", "X-Real-IP", "CF-Connecting-IP"} {
		if ip := c.Get(h); ip != "" {
			return strings.TrimSpace(strings.Split(ip, ",")[0])
		}
	}
	return c.IP()
}
