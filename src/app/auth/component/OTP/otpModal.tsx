'use client';

import React, { useState, useEffect } from 'react';
import { Modal } from '@/components/modal/mainModal';
import { Button } from '@/components/buttonClick/mainButton';
import CidInput from '@/components/input/cid/cidInput';

const OTP_SECONDS = 120; // ตรงกับ OTP_EXPIRES_IN=2m ของ backend

interface OTPModalProps {
  isOpen:   boolean;
  onClose:  () => void;
  onVerify: (otp: string) => Promise<void>;
  email:    string;
  loading:  boolean;
}

export const OtpModal = ({ isOpen, onClose, onVerify, email, loading }: OTPModalProps) => {
  const [otp, setOtp]             = useState('');
  const [countdown, setCountdown] = useState(OTP_SECONDS);

  useEffect(() => {
    if (!isOpen) return;
    const timer = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) { clearInterval(timer); setTimeout(() => onClose(), 0); return 0; }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isOpen, onClose]);

  // reset ทุกครั้งที่เปิด modal ใหม่
  const [prevOpen, setPrevOpen] = useState(isOpen);
  if (isOpen !== prevOpen) {
    setPrevOpen(isOpen);
    if (isOpen) { setOtp(''); setCountdown(OTP_SECONDS); }
  }

  const handleClose  = () => { setOtp(''); setCountdown(OTP_SECONDS); onClose(); };
  const handleVerify = async () => { if (otp.length !== 6 || loading) return; await onVerify(otp); };
  const formatTime   = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="ยืนยันรหัส OTP"
      showCloseButton={true}
      icon={
        <div className="bg-emerald-50 rounded-full p-4">
          <span className="material-symbols-outlined text-emerald-600 text-2xl">lock_open</span>
        </div>
      }
    >
      <div className="space-y-6">
        <div className="text-center">
          <p className="text-slate-500 text-sm">
            กรอกรหัส 6 หลักที่ส่งไปยังอีเมล และ LINE หมอพร้อม
          </p>
          <p className="text-emerald-700 font-medium text-sm mt-1 break-all">{email}</p>
        </div>

        <div
          className="flex justify-center"
          onKeyDown={e => { if (e.key === 'Enter') handleVerify(); }}
        >
          <CidInput
            value={otp}
            onChange={setOtp}
            pattern={[1, 1, 1, 1, 1, 1]}
            size="lg"
            disabled={loading}
          />
        </div>

        <div className={`flex items-center justify-center gap-2 transition-colors duration-300 ${
          countdown <= 10 ? 'text-red-600 animate-pulse' : 'text-slate-500'
        }`}>
          <span className="material-symbols-outlined text-sm">timer</span>
          <span className="text-sm font-medium">เหลือเวลา {formatTime(countdown)}</span>
        </div>

        <div className="flex justify-center">
          <Button
            onClick={handleVerify}
            disabled={otp.length !== 6 || loading}
            loading={loading}
            variant="success"
            size="md"
            className="w-45"
            icon={!loading ? 'check_circle' : undefined}
          >
            ยืนยันรหัส OTP
          </Button>
        </div>
      </div>
    </Modal>
  );
};
