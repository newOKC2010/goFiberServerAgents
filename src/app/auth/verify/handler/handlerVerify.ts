import { verifyOtp } from '@/app/auth/verify/service/serviceVerify';
import { showToast } from '@/global/globalSwal';
import { AuthToken, AuthUser } from '@/global/globalAuth';

export const handleVerifyOtp = async (email: string, otp: string) => {
  try {
    const data = await verifyOtp(email, otp);
    if (data.token) {
      AuthToken.store(data.token);
      AuthUser.store(data.role, email);
    }
    showToast(data.message || 'ยืนยัน OTP สำเร็จ', 'success');
    return { success: true, role: data.role as string };
  } catch (error) {
    const message = error instanceof TypeError
      ? 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้'
      : error instanceof Error ? error.message : 'ไม่สามารถยืนยัน OTP ได้';
    showToast(message, 'error');
    return { success: false, role: '' };
  }
};
