'use client';

import { useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { UserInfo } from '@/global/globalAuth';
import { handleLogout, handleMenuClick } from '@/components/sidebar/handler/sidebarHandler';
import MobileToggle from '@/components/sidebar/component/MobileToggle';
import SidebarBackdrop from '@/components/sidebar/component/SidebarBackdrop';
import SidebarHeader from '@/components/sidebar/component/SidebarHeader';
import SidebarMenu from '@/components/sidebar/component/SidebarMenu';
import SidebarFooter from '@/components/sidebar/component/SidebarFooter';

// ─── menus ตาม role ───────────────────────────────────────────
const USER_MENUS = [
  {
    name: 'แดชบอร์ด',
    icon: 'dashboard',
    children: [
      { name: 'ภาพรวม report', path: '/dashboard', icon: 'monitoring' },
      { name: 'สถานะ รพ.', path: '/dashboard/hospitals', icon: 'local_hospital' },
    ],
  },
];

const ADMIN_MENUS = [
  ...USER_MENUS,
  {
    name: 'ผู้ดูแลระบบ',
    icon: 'admin_panel_settings',
    children: [
      { name: 'จัดการผู้ใช้', path: '/admin/users', icon: 'group_add' },
      { name: 'จัดการ รพ.', path: '/admin/hospitals', icon: 'domain_add' },
      { name: 'จัดการ report', path: '/admin/reports', icon: 'monitoring' },
      { name: 'ตัวแปร report', path: '/admin/params', icon: 'tune' },
    ],
  },
];

function getMenus(role?: string) {
  if (role === 'admin') return ADMIN_MENUS;
  if (role === 'user')  return USER_MENUS;
  return [];
}

interface SidebarProps {
  user: UserInfo | null;
  role?: string;
}

export default function Sidebar({ user, role }: SidebarProps) {
  const pathname = usePathname();
  const router   = useRouter();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <MobileToggle isOpen={isOpen} onToggle={() => setIsOpen(true)} />
      <SidebarBackdrop isOpen={isOpen} onClose={() => setIsOpen(false)} />

      <aside className={`
        fixed lg:static inset-y-0 left-0 z-40
        w-64 bg-white border-r border-green-100 flex flex-col h-screen
        transform transition-transform duration-300 ease-in-out
        ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        <SidebarHeader user={user} onClose={() => setIsOpen(false)} />
        <SidebarMenu
          menus={getMenus(role)}
          currentPath={pathname}
          onMenuClick={(path) => handleMenuClick(path, router, () => setIsOpen(false))}
        />
        <SidebarFooter onLogout={() => handleLogout(router)} />
      </aside>
    </>
  );
}
