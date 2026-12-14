'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/buttonClick/mainButton';
import { InputText } from '@/components/input/text/mainInputText';
import { OtpModal } from '@/app/auth/component/OTP/otpModal';
import { handleLoginRequest, isEmail } from '@/app/auth/request/handler/handlerReq';
import { handleVerifyOtp } from '@/app/auth/verify/handler/handlerVerify';
import { useErrorAlert } from '@/hooks/useErrorAlert';
import { getHomePath } from '@/global/globalAuth';
import Loading from '@/components/loading/mainLoading';

// แท่งกราฟตกแต่งหัวการ์ด — สื่อว่าเป็นระบบดูข้อมูล
const BARS = [40, 65, 50, 80, 60, 95, 75];

const FEATURES = [
  { icon: 'monitoring',     text: 'รายงานล่าสุดทุก รพ.' },
  { icon: 'calendar_month', text: 'ข้อมูลย้อนหลังรายวัน' },
  { icon: 'sensors',        text: 'สถานะการเชื่อมต่อ' },
];

export default function AuthPage() {
  useErrorAlert();
  const router = useRouter();
  const [email, setEmail]                 = useState('');
  const [loading, setLoading]             = useState(false);
  const [showOtpModal, setShowOtpModal]   = useState(false);
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [showLoginSuccess, setShowLoginSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const result = await handleLoginRequest(email);
    if (result.success) setShowOtpModal(true);
    setLoading(false);
  };

  const handleOtpVerify = async (otp: string) => {
    setVerifyLoading(true);
    const result = await handleVerifyOtp(email, otp);
    if (result.success) {
      setShowOtpModal(false);
      setShowLoginSuccess(true);
      setTimeout(() => router.push(getHomePath()), 800);
      return;
    }
    setVerifyLoading(false);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-4 animate-dm-fade-in">

      <main className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden animate-dm-slide-up">

        {/* หัวการ์ด — ชื่อระบบ + กราฟแท่ง */}
        <div className="px-8 pt-8 pb-6 border-b border-slate-100 flex items-end justify-between gap-4">
          <div>
            <div className="w-11 h-11 rounded-xl bg-emerald-600 flex items-center justify-center mb-4">
              <span className="material-symbols-outlined text-white text-2xl">monitoring</span>
            </div>
            <h1 className="text-xl font-semibold text-slate-900">Go Query</h1>
            <p className="text-sm font-light text-slate-500 mt-0.5">ระบบติดตามข้อมูลรายงานโรงพยาบาล</p>
          </div>
          <div className="flex items-end gap-1 h-14 shrink-0" aria-hidden="true">
            {BARS.map((h, i) => (
              <span
                key={i}
                className={`w-1.5 rounded-full ${i === BARS.length - 2 ? 'bg-emerald-500' : 'bg-emerald-100'}`}
                style={{ height: `${h}%` }}
              />
            ))}
          </div>
        </div>

        {/* ฟอร์ม */}
        <form onSubmit={handleSubmit} className="px-8 py-7 space-y-5">
          <div>
            <h2 className="text-base font-medium text-slate-800">เข้าสู่ระบบ</h2>
            <p className="text-sm font-light text-slate-500 mt-0.5">กรอกอีเมลเพื่อรับรหัส OTP</p>
          </div>

          <InputText
            type="email"
            autoComplete="email"
            autoFocus
            value={email}
            onChange={e => setEmail(e.target.value.trim())}
            placeholder="อีเมลที่ลงทะเบียนไว้"
            maxWidth="full"
            icon="mail"
          />

          <Button
            type="submit"
            variant="success"
            size="md"
            fullWidth
            loading={loading}
            disabled={loading || !isEmail(email)}
            icon="login"
          >
            รับรหัส OTP
          </Button>

          <p className="text-center text-xs font-light text-slate-400">
            บัญชีผู้ใช้สร้างโดยผู้ดูแลระบบเท่านั้น
          </p>
        </form>
      </main>

      {/* สิ่งที่ดูได้ในระบบ */}
      <ul className="mt-6 flex flex-wrap justify-center gap-x-5 gap-y-2">
        {FEATURES.map(f => (
          <li key={f.icon} className="flex items-center gap-1.5 text-xs font-light text-slate-500">
            <span className="material-symbols-outlined text-emerald-600 text-base">{f.icon}</span>
            {f.text}
          </li>
        ))}
      </ul>

      <OtpModal
        isOpen={showOtpModal}
        onClose={() => setShowOtpModal(false)}
        email={email}
        onVerify={handleOtpVerify}
        loading={verifyLoading}
      />

      {showLoginSuccess && (
        <div className="fixed inset-0 bg-white/60 backdrop-blur-sm z-50 flex items-center justify-center animate-dm-fade-in">
          <Loading message="กำลังเข้าสู่ระบบ" delay={800} fullScreen={false} />
        </div>
      )}
    </div>
  );
}
