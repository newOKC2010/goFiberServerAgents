import { loginRequest } from '@/app/auth/request/service/serviceReq';
import { showToast } from '@/global/globalSwal';

export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

export const handleLoginRequest = async (email: string) => {
  try {
    const data = await loginRequest(email);
    showToast(data.message, 'success');
    return { success: true, data };
  } catch (error) {
    const message = error instanceof TypeError
      ? 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้'
      : error instanceof Error ? error.message : 'ไม่สามารถส่งคำขอเข้าสู่ระบบได้';
    showToast(message, 'error');
    return { success: false, error: message };
  }
};
