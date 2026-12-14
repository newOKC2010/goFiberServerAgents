import { UserInfo } from '@/global/globalAuth';

interface SidebarHeaderProps {
  user: UserInfo | null;
  onClose: () => void;
}

// mask email: xx***@domain.com
const maskEmail = (e: string) => {
  const [user, domain] = e.split('@');
  if (!domain) return e;
  return `${user.slice(0, 2)}***@${domain}`;
};

export default function SidebarHeader({ user, onClose }: SidebarHeaderProps) {
  return (
    <div className="p-6 border-b border-green-100 relative">
      {/* Close Button - Mobile Only */}
      <button
        onClick={onClose}
        className="lg:hidden absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center transition-all duration-200 hover:scale-110 text-gray-400 hover:text-gray-600 bg-gray-100 hover:bg-gray-200 cursor-pointer"
      >
        <span className="material-symbols-outlined text-sm" style={{ fontVariationSettings: "'wght' 700" }}>
          cancel
        </span>
      </button>

      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-green-100 flex items-center justify-center">
          <span className="material-symbols-outlined text-green-600 text-2xl" style={{ fontVariationSettings: "'wght' 700" }}>
            monitoring
          </span>
        </div>
        <h1 className="text-lg font-bold text-green-900">ระบบรวบรวมข้อมูล รพ.</h1>
      </div>

      {user && (
        <div className="mt-4 space-y-1">
          <p className="text-sm font-bold text-gray-800 truncate">{maskEmail(user.email)}</p>
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-green-600 text-sm" style={{ fontVariationSettings: "'wght' 700" }}>
              badge
            </span>
            <p className="text-xs font-bold text-green-700 bg-green-50 px-2 py-0.5 rounded-full">{user.role}</p>
          </div>
        </div>
      )}
    </div>
  );
}
