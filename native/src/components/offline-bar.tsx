import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useOffline } from '@/lib/net';
import { C, lazyStyles } from '@/lib/theme';

/** شريط صغير فوق كل الشاشات لما ما في اتصال: يعرف المستخدم إن البيانات المعروضة ممكن تكون قديمة. */
export function OfflineBar() {
  const off = useOffline();
  const insets = useSafeAreaInsets();
  if (!off) return null;
  return (
    <View pointerEvents="none" style={[s.bar, { top: insets.top }]}>
      <Text style={s.t}>لا يوجد اتصال بالإنترنت · تظهر آخر بيانات محفوظة</Text>
    </View>
  );
}

const s = lazyStyles(() => StyleSheet.create({
  bar: { position: 'absolute', left: 0, right: 0, zIndex: 999, paddingVertical: 6, paddingHorizontal: 12, backgroundColor: C.warn },
  t: { color: '#1B1E21', fontSize: 12.5, fontWeight: '700', textAlign: 'center' },
}));
