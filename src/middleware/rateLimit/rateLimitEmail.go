package ratelimit

import (
	"fmt"
	"log"
	"time"

	"github.com/gofiber/fiber/v2"
)

// RateLimitByEmail - rate limit ตาม email (ใช้กับ request-otp)
func RateLimitByEmail(maxRequests int, duration time.Duration) fiber.Handler {
	return func(c *fiber.Ctx) error {
		var body struct {
			Email string `json:"email"`
		}
		if err := c.BodyParser(&body); err != nil || body.Email == "" {
			return c.Status(400).JSON(fiber.Map{"success": false, "message": "ไม่พบ email"})
		}

		key := body.Email + "|" + c.Path() // แยกถังต่อ path — request-otp ไม่กิน limit ของ verify-otp
		now := time.Now()

		globalLock.Lock()
		lim, exists := emailLimits[key]
		if !exists {
			lim = &UserRateLimit{count: 0, resetTime: now.Add(duration)}
			emailLimits[key] = lim
		}
		globalLock.Unlock()

		lim.mu.Lock()
		defer lim.mu.Unlock()

		if now.After(lim.resetTime) {
			lim.count = 0
			lim.resetTime = now.Add(duration)
		}
		if lim.count >= maxRequests {
			log.Printf("Rate limit email: %s path=%s", body.Email, c.Path())
			return c.Status(429).JSON(fiber.Map{
				"success": false,
				"message": fmt.Sprintf("เกินขีดจำกัด %d ครั้งต่อ %v", maxRequests, duration),
			})
		}
		lim.count++
		c.Request().SetBody(c.Body())
		return c.Next()
	}
}
