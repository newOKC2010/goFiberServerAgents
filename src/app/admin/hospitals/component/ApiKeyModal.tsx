'use client';

import { useRef } from 'react';
import { Modal } from '@/components/modal/mainModal';
import { showToast } from '@/global/globalSwal';

export interface IssuedKey {
  code:   string;
  name:   string;
  apiKey: string;
}

// แสดง api_key ที่เพิ่งสร้าง — เห็นได้ครั้งเดียว ปิดแล้วดูซ้ำไม่ได้
export default function ApiKeyModal({ issued, onClose }: { issued: IssuedKey | null; onClose: () => void }) {
  const inputRef = useRef<HTMLInputElement>(null);

  // navigator.clipboard ใช้ได้เฉพาะ https/localhost — เข้าผ่าน IP ต้องใช้ execCommand แทน
  const copy = async () => {
    if (!issued) return;
    try {
      if (navigator.clipboard) await navigator.clipboard.writeText(issued.apiKey);
      else { inputRef.current?.select(); document.execCommand('copy'); }
      showToast('คัดลอก API key แล้ว', 'success');
    } catch {
      showToast('คัดลอกไม่สำเร็จ กรุณาเลือกข้อความแล้วคัดลอกเอง', 'error');
    }
  };

  return (
    <Modal isOpen={!!issued} onClose={onClose} title="API key ของโรงพยาบาล" wrapperClassName="max-w-lg">
      <div className="space-y-4">
        <p className="text-center text-sm text-slate-600">
          {issued?.code} {issued?.name}
        </p>

        <div className="flex gap-2">
          <input
            ref={inputRef}
            readOnly
            value={issued?.apiKey ?? ''}
            onFocus={e => e.target.select()}
            className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 outline-none focus:border-emerald-500"
          />
          <button
            onClick={copy}
            className="flex shrink-0 items-center gap-1 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white cursor-pointer transition-colors hover:bg-emerald-700"
          >
            <span className="material-symbols-outlined text-base">content_copy</span>
            คัดลอก
          </button>
        </div>

        <div role="alert" className="flex gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <span className="material-symbols-outlined text-lg">warning</span>
          <span>
            key นี้แสดงครั้งเดียว ปิดหน้าต่างแล้วจะดูซ้ำไม่ได้ ให้นำไปใส่ใน <code className="font-mono">API_KEY=</code> ของไฟล์
            env ฝั่ง agent ของโรงพยาบาล แล้ว restart agent
          </span>
        </div>
      </div>
    </Modal>
  );
}
