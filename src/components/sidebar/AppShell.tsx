'use client';

import { useEffect, useState } from 'react';
import Sidebar from '@/components/sidebar/mainSidebar';
import { API_BASE_URL, API_ENDPOINTS } from '@/global/globalApi';
import { apiFetch, AuthUser, UserInfo } from '@/global/globalAuth';

// โครงหน้าที่มี sidebar — ใช้ร่วมกันทั้ง /dashboard และ /admin
export default function AppShell({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserInfo | null>(null);

  // ดึงข้อมูล user จาก /status (เช็ค token ไปด้วย) — server ล่มใช้ค่าจาก cookie แทน
  useEffect(() => {
    const fromCookie = () => {
      const role = AuthUser.getRole();
      if (role) setUser({ id: 0, email: AuthUser.getEmail(), role });
    };
    apiFetch(`${API_BASE_URL}${API_ENDPOINTS.AUTH.STATUS}`)
      .then(res => res?.json())
      .then(json => (json?.user ? setUser(json.user) : fromCookie()))
      .catch(fromCookie);
  }, []);

  return (
    <div className="flex h-screen bg-slate-50">
      <Sidebar user={user} role={user?.role} />
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 pt-16 lg:pt-8 pb-8">{children}</div>
      </main>
    </div>
  );
}
