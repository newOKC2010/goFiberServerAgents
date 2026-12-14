import { useEffect, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';

interface MenuItem {
  name: string;
  icon: string;
  path?: string;
  badge?: number;
  children?: MenuItem[];
}

interface SidebarMenuProps {
  menus: MenuItem[];
  currentPath: string;
  onMenuClick: (path: string) => void;
}

// เมนูที่เปิดอยู่ เก็บเป็น store กลาง ใช้ร่วมกันทุกหน้า
// (cacheComponents เก็บ sidebar ของแต่ละหน้าไว้พร้อม state เดิม ถ้าใช้ useState แต่ละหน้าจะจำแยกกัน)
let openStore: string[] | null = null;
const listeners = new Set<() => void>();
const getOpen   = () => openStore;
const setOpen   = (next: string[]) => { openStore = next; listeners.forEach(l => l()); };
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

export default function SidebarMenu({ menus, currentPath, onMenuClick }: SidebarMenuProps) {
  const router      = useRouter();
  const activeMenus = menus.filter(m => m.children?.some(c => c.path === currentPath)).map(m => m.name);
  const openMenus   = useSyncExternalStore(subscribe, getOpen, () => null) ?? activeMenus;

  // prefetch ทุกเมนูล่วงหน้า — router.push ไม่ prefetch ทำให้กดครั้งแรกต้องรอโหลด (รู้สึกชัดตอน deploy)
  useEffect(() => {
    menus.flatMap(m => [m.path, ...(m.children ?? []).map(c => c.path)])
      .filter((p): p is string => !!p)
      .forEach(p => router.prefetch(p));
  }, [menus, router]);

  // auto-open menu ที่มี child active ตอน path/menus เปลี่ยน (menus โหลดทีหลังตอน refresh)
  useEffect(() => {
    const active = menus.filter(m => m.children?.some(c => c.path === currentPath)).map(m => m.name);
    setOpen([...new Set([...(openStore ?? []), ...active])]);
  }, [currentPath, menus]);

  const toggleMenu = (name: string) =>
    setOpen(openMenus.includes(name) ? openMenus.filter(m => m !== name) : [...openMenus, name]);

  const isActive      = (path?: string)   => path === currentPath;
  const isChildActive = (children?: MenuItem[]) => children?.some(c => c.path === currentPath);
  const isOpen        = (menu: MenuItem)  => openMenus.includes(menu.name);

  return (
    <nav className="flex-1 overflow-y-auto p-4 space-y-2">
      {menus.map((menu) => (
        <div key={menu.path || menu.name}>
          <button
            onClick={() => menu.children ? toggleMenu(menu.name) : menu.path && onMenuClick(menu.path)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold transition-all duration-200 cursor-pointer
              ${isActive(menu.path) || isChildActive(menu.children)
                ? 'bg-green-100 text-green-800 shadow-sm'
                : 'text-gray-600 hover:bg-green-50 hover:scale-105 hover:shadow-md'
              }`}
          >
            <span className="material-symbols-outlined" style={{ fontVariationSettings: "'wght' 700" }}>
              {menu.icon}
            </span>
            <span className="flex-1 text-left">{menu.name}</span>
            {menu.children && (
              <span className="material-symbols-outlined text-sm">
                {isOpen(menu) ? 'expand_less' : 'expand_more'}
              </span>
            )}
          </button>

          {menu.children && (
            <div
              className={`overflow-hidden transition-all duration-300 ease-in-out ${
                isOpen(menu) ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'
              }`}
            >
              <div className="mt-1 ml-4 space-y-1">
                {menu.children.map((child) => (
                  <button
                    key={child.path}
                    onClick={() => child.path && onMenuClick(child.path)}
                    className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg font-bold text-sm transition-all duration-200 cursor-pointer
                      ${isActive(child.path)
                        ? 'bg-green-100 text-green-800 shadow-sm'
                        : 'text-gray-500 hover:bg-green-50'
                    }`}
                  >
                    <span className="material-symbols-outlined text-sm" style={{ fontVariationSettings: "'wght' 700" }}>
                      {child.icon}
                    </span>
                    <span className="flex-1 text-left">{child.name}</span>
                    {!!child.badge && child.badge > 0 && (
                      <span className="min-w-5 h-5 px-1 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center">
                        {child.badge > 99 ? '99+' : child.badge}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      ))}
    </nav>
  );
}
