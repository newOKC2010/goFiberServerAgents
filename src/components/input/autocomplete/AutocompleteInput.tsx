'use client';
import { useEffect, useRef, useState } from 'react';

export interface Suggestion {
  id:    string;
  label: string;
  sub?:  string;
}

interface Props {
  label?:        string;
  icon?:         string;
  value:         string;
  onChange:      (val: string) => void;
  onSelect?:     (item: Suggestion) => void;
  suggestions?:  Suggestion[];
  placeholder?:  string;
}

export default function AutocompleteInput({
  label, icon, value, onChange, onSelect, suggestions = [], placeholder
}: Props) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const filtered = suggestions.filter(s =>
    s.label.toLowerCase().includes(value.toLowerCase()) ||
    s.sub?.toLowerCase().includes(value.toLowerCase())
  ).slice(0, 6);

  return (
    <div ref={wrapRef} className="w-full max-w-full mx-auto relative">
      {label && <label className="block text-sm font-bold text-gray-700 mb-2">{label}</label>}
      <div className="relative hover:scale-105 transition-all duration-300">
        {icon && (
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-lg sm:text-xl"
            style={{ fontVariationSettings: "'wght' 700" }}>
            {icon}
          </span>
        )}
        <input
          value={value}
          onChange={e => { onChange(e.target.value); setOpen(true); }}
          onKeyDown={e => e.key === 'Escape' && setOpen(false)}
          placeholder={placeholder}
          className={`w-full ${icon ? 'pl-10' : 'pl-3'} pr-3 py-2 text-center font-bold text-black bg-transparent border border-gray-300 rounded-lg focus:outline-none focus:border-emerald-500 placeholder:text-gray-600`}
          autoComplete="off"
        />
      </div>

      {open && filtered.length > 0 && (
        <ul className="absolute z-50 mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-lg overflow-hidden">
          {filtered.map(item => (
            <li key={item.id}
              onMouseDown={() => { onChange(item.label); setOpen(false); onSelect?.(item); }}
              className="px-4 py-2.5 cursor-pointer hover:bg-indigo-50 border-b border-gray-50 last:border-0">
              <p className="text-sm font-bold text-gray-800">{item.label}</p>
              {item.sub && <p className="text-xs font-bold text-gray-400">{item.sub}</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
