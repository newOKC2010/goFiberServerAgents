import { formatDateTime } from '@/app/dashboard/handler/handlerData';

interface PageHeaderProps {
  title:    string;
  subtitle: string;
  loadedAt: number;
  onReload: () => void;
}

// หัวหน้า: ชื่อหน้า + เวลาที่โหลดล่าสุด + ปุ่มรีเฟรช
export default function PageHeader({ title, subtitle, loadedAt, onReload }: PageHeaderProps) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-3 mb-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">{title}</h1>
        <p className="text-sm font-light text-slate-500 mt-0.5">{subtitle}</p>
      </div>
      <div className="flex items-center gap-3">
        {loadedAt > 0 && (
          <span className="text-xs font-light text-slate-400">
            อัปเดตหน้าจอ {formatDateTime(new Date(loadedAt).toISOString())} · รีเฟรชอัตโนมัติทุก 1 นาที
          </span>
        )}
        <button
          onClick={onReload}
          aria-label="รีเฟรชข้อมูล"
          className="w-9 h-9 rounded-lg border border-slate-200 bg-white text-slate-600 flex items-center justify-center cursor-pointer transition-colors hover:bg-emerald-50 hover:text-emerald-700"
        >
          <span className="material-symbols-outlined text-xl">refresh</span>
        </button>
      </div>
    </header>
  );
}

export function ErrorBanner({ message }: { message: string }) {
  if (!message) return null;
  return (
    <div role="alert" className="mb-6 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
      <span className="material-symbols-outlined text-lg">error</span>
      {message}
    </div>
  );
}

export function EmptyState({ icon, text }: { icon: string; text: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center">
      <span className="material-symbols-outlined text-4xl text-slate-300">{icon}</span>
      <p className="mt-2 text-sm font-light text-slate-500">{text}</p>
    </div>
  );
}
