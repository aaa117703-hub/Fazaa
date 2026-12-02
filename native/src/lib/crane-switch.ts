import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';

import { useAuth } from '@/lib/auth';
import { approxCoord, GeoError, geoAlert, getApproxFix } from '@/lib/geo';
import { useLive } from '@/lib/live';
import { supabase } from '@/lib/supabase';

export type CraneStatus = 'available' | 'busy';
type Row = { id: string; status: CraneStatus; lat: number | null; lng: number | null };
const COLS = 'id,status,lat,lng';

// مفتاح «متاح / مشغول» اللي يطلع فوق زر الرئيسية بالشريط.
// يتغيّر بنفس لحظة الضغط، والحفظ يصير بالخلفية، وآخر ضغطة هي اللي تنحفظ.
// إذا المستخدم ما عنده ونش (مو سائق) يرجع row = null ويختفي المفتاح.
export function useCraneSwitch() {
  const { session } = useAuth();
  const uid = session?.user.id;
  const [row, setRow] = useState<Row | null>(null);
  const [shown, setShown] = useState<CraneStatus | null>(null);
  const rowRef = useRef<Row | null>(null);
  const wantRef = useRef<CraneStatus | null>(null);
  const saving = useRef(false);
  const localAt = useRef(0);

  const apply = useCallback((r: Row | null) => {
    rowRef.current = r;
    setRow(r);
    setShown(r?.status ?? null);
  }, []);

  const load = useCallback(async () => {
    if (!uid) { apply(null); return; }
    const t0 = Date.now();
    const { data, error } = await supabase.from('cranes').select(COLS).eq('owner_id', uid).order('created_at', { ascending: true }).limit(1);
    if (error) return;
    // ما نكتب فوق حالة نحفظها الحين، ولا قراءة بدأت قبل آخر حفظ من عندنا
    if (wantRef.current || saving.current || t0 < localAt.current) return;
    apply((data?.[0] as Row | undefined) ?? null);
  }, [uid, apply]);

  useEffect(() => { void load(); }, [load]);
  useLive(() => { void load(); });

  const run = useCallback(async () => {
    if (saving.current) return; // الحلقة الجارية تلتقط أي ضغطة جديدة بعدها
    saving.current = true;
    try {
      while (wantRef.current) {
        const next = wantRef.current;
        wantRef.current = null;
        const cur = rowRef.current;
        if (!cur || next === cur.status) continue;
        try {
          let patch: { status: CraneStatus; lat?: number; lng?: number } = { status: next };
          if (next === 'available') {
            const saved = cur.lat != null && cur.lng != null ? { latitude: cur.lat, longitude: cur.lng } : null;
            const p = await getApproxFix(saved);
            patch = { status: 'available', lat: approxCoord(p.latitude), lng: approxCoord(p.longitude) };
          }
          const { data, error } = await supabase.from('cranes').update(patch).eq('id', cur.id).select(COLS).single();
          if (error) throw error;
          localAt.current = Date.now();
          rowRef.current = data as Row;
          setRow(data as Row);
          if (!wantRef.current) setShown((data as Row).status);
        } catch (e) {
          // رجوع للحالة المحفوظة آخر مرة
          wantRef.current = null;
          setShown(rowRef.current?.status ?? null);
          if (e instanceof GeoError) geoAlert(e, 'تحتاج موقعك حتى تظهر للزبائن.');
          else Alert.alert('تعذّر', 'ما كدرنا نحدّث حالتك. تأكد من الإنترنت وجرّب مرة ثانية.');
        }
      }
    } finally {
      saving.current = false;
    }
  }, []);

  const toggle = useCallback((next: CraneStatus) => {
    if (!rowRef.current) return;
    setShown(next);
    wantRef.current = next;
    void run();
  }, [run]);

  return { row, shown, toggle };
}
