export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

export const API_ENDPOINTS = {
  AUTH: {
    REQUEST_OTP: '/auth/request-otp',  // ขอ OTP ทาง email + MOPH LINE
    VERIFY_OTP:  '/auth/verify-otp',   // ยืนยัน OTP → คืน { token, role }
    STATUS:      '/status',            // เช็ค token ยังใช้ได้ไหม
  },
  DASHBOARD: {
    REPORTS:   '/dashboard/reports',             // รายการ report ทั้งหมด
    REPORT:    (id: number) => `/dashboard/reports/${id}`,          // ผลล่าสุดของทุก รพ.
    HISTORY:   (id: number, days = 30, hospCode = '') =>
      `/dashboard/reports/${id}/history?days=${days}&hosp_code=${hospCode}`,
    HOSPITALS: '/dashboard/hospitals',           // รายชื่อ รพ. + สถานะ agent
  },
  USERS: {
    LIST:   '/users',                              // admin ดูรายชื่อผู้ใช้
    CREATE: '/users',                              // admin สร้าง user ใหม่
    UPDATE: (id: number) => `/users/${id}`,        // admin แก้ role / is_active
  },
};
