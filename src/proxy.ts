import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// routes ที่ต้อง login ก่อนเข้า
const PROTECTED = ['/dashboard', '/admin'];
const ADMIN_ONLY = ['/admin'];
const HOME = '/dashboard';

export function proxy(request: NextRequest) {
  const token = request.cookies.get('auth_token')?.value;
  const { pathname } = request.nextUrl;

  // หน้าแรก → ไป dashboard (ถ้า login แล้ว) หรือ /auth
  if (pathname === '/') {
    return NextResponse.redirect(new URL(token ? HOME : '/auth', request.url));
  }

  const isProtected = PROTECTED.some(p => pathname.startsWith(p));

  // ไม่มี token พยายามเข้าหน้า protected → redirect /auth
  if (isProtected && !token) {
    const url = new URL('/auth', request.url);
    url.searchParams.set('error', 'no_token');
    return NextResponse.redirect(url);
  }

  // หน้า admin แต่ role ไม่ใช่ admin → redirect หน้าหลัก (สิทธิ์จริงตรวจที่ backend อีกชั้น)
  if (ADMIN_ONLY.some(p => pathname.startsWith(p)) && request.cookies.get('query_role')?.value !== 'admin') {
    return NextResponse.redirect(new URL(HOME, request.url));
  }

  // มี token อยู่หน้า /auth → redirect หน้าหลัก
  if (pathname === '/auth' && token) {
    return NextResponse.redirect(new URL(HOME, request.url));
  }

  // ป้องกัน cache หน้า protected
  if (isProtected) {
    const res = NextResponse.next();
    res.headers.set('Cache-Control', 'private, no-cache, no-store, max-age=0, must-revalidate');
    res.headers.set('Pragma', 'no-cache');
    res.headers.set('Expires', '-1');
    return res;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/', '/dashboard/:path*', '/admin/:path*', '/auth'],
};
