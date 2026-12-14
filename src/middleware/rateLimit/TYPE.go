package ratelimit

import (
	"sync"
	"time"
)

type UserRateLimit struct {
	count     int
	resetTime time.Time
	mu        sync.Mutex
}

var (
	ipLimits   = make(map[string]*UserRateLimit)
	emailLimits = make(map[string]*UserRateLimit)
	userLimits = make(map[string]*UserRateLimit)
	globalLock sync.RWMutex
)
