'use client';

import { useEffect, useRef, useState } from 'react';
import { Modal } from '@/components/modal/mainModal';
import { InputText } from '@/components/input/text/mainInputText';
import { fetchAgentRelease, uploadAgent, AgentRelease } from '@/app/admin/hospitals/service/serviceHospitals';
import { showToast } from '@/global/globalSwal';

// อัปโหลด agent.exe เวอร์ชันใหม่ — agent ทุก รพ. จะเช็คเวอร์ชันเองแล้วดึงไปอัปเดตตัวเอง
export default function AgentUploadModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [version, setVersion] = useState('');
  const [file, setFile]       = useState<File | null>(null);
  const [latest, setLatest]   = useState<AgentRelease | null>(null);
  const [saving, setSaving]   = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => { if (isOpen) fetchAgentRelease().then(r => r && setLatest(r)); }, [isOpen]);

  const valid = /^\d+\.\d+\.\d+$/.test(version.trim()) && file !== null;

  const submit = async () => {
    setSaving(true);
    const { error } = await uploadAgent(version.trim(), file!);
    setSaving(false);
    if (error) { showToast(error, 'error'); return; }
    showToast(`อัปโหลด agent ${version.trim()} สำเร็จ — รพ. จะอัปเดตตัวเองใน ~10 นาที`, 'success');
    setVersion(''); setFile(null);
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="อัปโหลด agent เวอร์ชันใหม่">
      <div className="space-y-4">
        {latest && (
          <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs font-light text-slate-500">
            เวอร์ชันล่าสุดบน server: <span className="font-medium text-slate-700">{latest.version}</span>
          </p>
        )}
        <InputText
          label="เวอร์ชัน (x.y.z)" placeholder="เช่น 1.0.4" required
          value={version} onChange={e => setVersion(e.target.value)} maxWidth="full"
        />
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">ไฟล์ agent.exe <span className="text-red-500">*</span></label>
          <input
            ref={fileRef} type="file" accept=".exe"
            onChange={e => setFile(e.target.files?.[0] ?? null)}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-emerald-50 file:px-3 file:py-1.5 file:text-xs file:text-emerald-700"
          />
          {file && <p className="mt-1 text-xs font-light text-slate-400">{file.name} — {(file.size / 1024 / 1024).toFixed(1)} MB</p>}
        </div>
        <p className="text-xs font-light text-slate-400">
          หลังอัปโหลด agent ทุก รพ. จะเห็นเวอร์ชันใหม่ภายใน ~10 นาที แล้วดาวน์โหลด + restart ตัวเองอัตโนมัติ
        </p>
        <button
          onClick={submit} disabled={!valid || saving}
          className="w-full rounded-lg bg-emerald-600 py-2.5 text-sm font-medium text-white cursor-pointer transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? 'กำลังอัปโหลด...' : 'อัปโหลด'}
        </button>
      </div>
    </Modal>
  );
}
