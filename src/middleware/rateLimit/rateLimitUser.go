package ratelimit

import (
	"fmt"
	"log"
	"time"

	authShared "server/src/controllers/auth/shared"

	"github.com/gofiber/fiber/v2"
)

// RateLimitByUser - rate limit ตาม user ID (ใช้หลัง AuthGuard)
func RateLimitByUser(maxRequests int, duration time.Duration) fiber.Handler {
	return func(c *fiber.Ctx) error {
		claims, ok := c.Locals("claims").(*authShared.Claims)
		if !ok || claims == nil {
			return c.Status(401).JSON(fiber.Map{"success": false, "message": "ไม่พบข้อมูล user"})
		}

		key := fmt.Sprintf("%d:%s", claims.ID, c.Path())
		now := time.Now()

		globalLock.Lock()
		lim, exists := userLimits[key]
		if !exists {
			lim = &UserRateLimit{count: 0, resetTime: now.Add(duration)}
			userLimits[key] = lim
		}
		globalLock.Unlock()

		lim.mu.Lock()
		defer lim.mu.Unlock()

		if now.After(lim.resetTime) {
			lim.count = 0
			lim.resetTime = now.Add(duration)
		}
		if lim.count >= maxRequests {
			log.Printf("Rate limit user: ID=%d path=%s", claims.ID, c.Path())
			return c.Status(429).JSON(fiber.Map{
				"success": false,
				"message": fmt.Sprintf("เกินขีดจำกัด %d ครั้งต่อ %v", maxRequests, duration),
			})
		}
		lim.count++
		return c.Next()
	}
}
