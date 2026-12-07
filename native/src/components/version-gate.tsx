import Constants from 'expo-constants';
import { useEffect, useState } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';

import { supabase } from '@/lib/supabase';
import { C, lazyStyles } from '@/lib/theme';

/** true إذا الإصدار a أقل من b (مثال: 1.0.2 أقل من 1.1.0) */
export function versionLower(a: string, b: string): boolean {
  const pa = a.split('.').map((x) => parseInt(x, 10) || 0);
  const pb = b.split('.').map((x) => parseInt(x, 10) || 0);
  const n = Math.max(pa.length, pb.length);
  for (let i = 0; i < n; i++) {
    const x = pa[i] ?? 0;
    const y = pb[i] ?? 0;
    if (x !== y) return x < y;
  }
  return false;
}

/**
 * حد أدنى للإصدار من app_settings (المفتاح min_app_version).
 * إذا نسخة التطبيق أقدم منه، نعرض شاشة تحديث إجبارية.
 * يفشل بهدوء: إذا ما قدرنا نجيب الحد (بدون إنترنت أو خطأ)، ما نمنع أحد.
 */
export function VersionGate() {
  const [min, setMin] = useState<string | null>(null);
  const current = Constants.expoConfig?.version ?? '';

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const { data } = await supabase.from('app_settings').select('value').eq('key', 'min_app_version').maybeSingle();
        const v = (data as { value?: unknown } | null)?.value;
        if (live && typeof v === 'string' && v) setMin(v);
      } catch { /* fail-open: ما نمنع أحد إذا ما قدرنا نتحقق */ }
    })();
    return () => { live = false; };
  }, []);

  const blocked = !!current && !!min && versionLower(current, min);
  return (
    <Modal visible={blocked} transparent animationType="fade" onRequestClose={() => {}}>
      <View style={s.back}>
        <View style={s.card}>
          <Text style={s.h}>يلزم تحديث التطبيق</Text>
          <Text style={s.p}>نسخة تطبيقك ({current}) قديمة وما تشتغل مع الخدمة الحالية. حدّث التطبيق لأحدث نسخة من المكان اللي نزّلته منه، وبعدين افتحه من جديد.</Text>
        </View>
      </View>
    </Modal>
  );
}

const s = lazyStyles(() => StyleSheet.create({
  back: { flex: 1, backgroundColor: 'rgba(6,8,10,0.85)', alignItems: 'center', justifyContent: 'center', padding: 18 },
  card: { width: '100%', maxWidth: 400, borderRadius: 24, padding: 20, gap: 12, backgroundColor: C.surface, borderWidth: 1, borderColor: 'rgba(255,201,60,0.35)' },
  h: { color: C.text, fontSize: 20, fontWeight: '800', textAlign: 'right' },
  p: { color: C.muted, fontSize: 15, lineHeight: 24, textAlign: 'right' },
}));
