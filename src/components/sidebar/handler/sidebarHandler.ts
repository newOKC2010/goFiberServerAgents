import { logout } from '@/global/globalAuth';
import { AppRouterInstance } from 'next/dist/shared/lib/app-router-context.shared-runtime';

export const handleLogout = (_router: AppRouterInstance) => {
  logout(); // ล้าง token + localStorage
  window.location.replace('/auth');
};

export const handleMenuClick = (
  path: string, 
  router: AppRouterInstance, 
  closeSidebar: () => void
) => {
  router.push(path);
  closeSidebar();
};
