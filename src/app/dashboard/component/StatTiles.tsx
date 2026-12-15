interface Stat {
  icon:  string;
  label: string;
  value: string;
  note?: string;
}

// แถบตัวเลขสรุปด้านบนของหน้า
export default function StatTiles({ stats }: { stats: Stat[] }) {
  return (
    <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
      {stats.map(s => (
        <div key={s.label} className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-4">
          <span className="w-11 h-11 shrink-0 rounded-xl bg-emerald-50 flex items-center justify-center">
            <span className="material-symbols-outlined text-emerald-600 text-2xl">{s.icon}</span>
          </span>
          <div className="min-w-0">
            <p className="text-xs font-light text-slate-500">{s.label}</p>
            <p className="text-2xl font-semibold text-slate-900 leading-tight">{s.value}</p>
            {s.note && <p className="text-xs font-light text-slate-400 truncate">{s.note}</p>}
          </div>
        </div>
      ))}
    </section>
  );
}
