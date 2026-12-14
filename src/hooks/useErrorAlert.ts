'use client';

import { useEffect } from 'react';
import { showAlert } from '@/global/globalSwal';

const ERROR_MESSAGES: Record<string, { title: string; text: string; icon: 'warning' | 'error' }> = {
  no_token:      { title: 'กรุณาเข้าสู่ระบบ',       text: 'ยังไม่มี Token หรือ Token หมดอายุ',  icon: 'warning' },
  auth_failed:   { title: 'หมดเวลาเซสชัน',          text: 'กรุณาเข้าสู่ระบบใหม่อีกครั้ง',       icon: 'warning' },
  network_error: { title: 'ข้อผิดพลาดเครือข่าย',    text: 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้',    icon: 'error'   },
};

export function useErrorAlert() {
  useEffect(() => {
    const error = new URLSearchParams(window.location.search).get('error');
    if (!error) return;

    const msg = ERROR_MESSAGES[error]
      ?? { title: 'ไม่มีสิทธิ์เข้าถึง', text: 'คุณไม่มีสิทธิ์เข้าถึงหน้านี้', icon: 'error' as const };

    showAlert(msg.title, msg.text, msg.icon);

    // ลบ ?error= ออกจาก URL โดยไม่ reload
    const url = new URL(window.location.href);
    url.searchParams.delete('error');
    window.history.replaceState(null, '', url.toString());
  }, []);
}
