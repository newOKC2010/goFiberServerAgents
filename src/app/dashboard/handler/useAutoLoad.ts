'use client';

import { useCallback, useEffect, useState } from 'react';

const REFRESH_MS = 60_000; // ตรงกับรอบส่งข้อมูลปกติของ agent (1 นาที)

const errorMessage = (e: unknown) =>
  e instanceof TypeError ? 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้' : e instanceof Error ? e.message : 'โหลดข้อมูลไม่สำเร็จ';

// โหลดข้อมูลตอนเปิดหน้า + โหลดซ้ำทุก 1 นาที — loader คืน null = กำลังเด้งไป login
// โหลดซ้ำไม่สำเร็จจะคงข้อมูลเดิมไว้และแสดง error
export function useAutoLoad<T>(loader: () => Promise<T | null>) {
  const [state, setState] = useState<{ data: T | null; error: string; loadedAt: number }>({ data: null, error: '', loadedAt: 0 });
  const [round, setRound] = useState(0);

  useEffect(() => {
    let alive = true;
    const tick = () => loader()
      .then(data => { if (alive && data !== null) setState({ data, error: '', loadedAt: Date.now() }); })
      .catch(e => { if (alive) setState(prev => ({ data: prev.data, error: errorMessage(e), loadedAt: Date.now() })); });
    tick();
    const timer = setInterval(tick, REFRESH_MS);
    return () => { alive = false; clearInterval(timer); };
  }, [loader, round]);

  const reload = useCallback(() => setRound(r => r + 1), []);

  return { ...state, loading: state.loadedAt === 0, reload };
}
