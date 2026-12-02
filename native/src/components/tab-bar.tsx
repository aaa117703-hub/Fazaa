import { TabIcon, type TabIconName } from '@/components/tab-icons';
import { router } from 'expo-router';
import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { T } from '@/components/ui';
import { evt } from '@/lib/debuglog';
import { useAttentionCount } from '@/lib/orders';
import { tap } from '@/lib/safe';
import { C } from '@/lib/theme';

const META: Record<string, { label: string; icon: TabIconName }> = {
  index: { label: 'الرئيسية', icon: 'home' },
  driver: { label: 'سائق', icon: 'driver' },
  orders: { label: 'الطلبات', icon: 'orders' },
  packages: { label: 'العضوية', icon: 'membership' },
  settings: { label: 'الإعدادات', icon: 'settings' },
};

// ترتيب الشريط من اليمين لليسار (الشريط row-reverse): الإعدادات بدل حسابي، والرئيسية بالنص
const ORDER = ['orders', 'driver', 'index', 'packages', 'settings'];

function Item({ label, icon, active, onPress, badge, center }: { label: string; icon: TabIconName; active: boolean; onPress: () => void; badge?: number; center?: boolean }) {
  // زر الوسط (الرئيسية): دائرته ظاهرة دايماً، أكبر وطالعة فوق الشريط
  const on = active || !!center;
  const lift = useRef(new Animated.Value(on ? 1 : 0)).current;
  useEffect(() => {
    Animated.spring(lift, { toValue: on ? 1 : 0, useNativeDriver: true, friction: 6, tension: 120 }).start();
  }, [on, lift]);
  const y = lift.interpolate({ inputRange: [0, 1], outputRange: [0, -20] });
  const orb = lift.interpolate({ inputRange: [0, 1], outputRange: [0.2, 1] });
  return (
    <Pressable onPress={onPress} hitSlop={6} style={s.item} accessibilityRole="button" accessibilityLabel={label}>
      <Animated.View style={[center ? s.orbCenter : s.orb, { opacity: lift, transform: [{ translateY: center ? -23.5 : -18.5 }, { scale: orb }] }]} />
      <Animated.View style={{ transform: [{ translateY: y }] }}>
        <TabIcon name={icon} size={center ? 30 : 28} weight={1.2} {...(on ? { mono: C.onAccent } : {})} />
        {!!badge && <View style={s.badge}><T style={s.badgeTxt}>{badge > 9 ? '9+' : String(badge)}</T></View>}
      </Animated.View>
      <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={[s.label, { color: active ? C.accent : '#C9CDD2', fontWeight: active ? '800' : '700' }]}>{label}</T>
    </Pressable>
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function TabBar(props: any) {
  const { state } = props;
  const attn = useAttentionCount();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const insets = useSafeAreaInsets();
  if (!(globalThis as any).__tbLogged) { (globalThis as any).__tbLogged = 1; evt('tabbar props:', Object.keys(props).join(',')); }
  const routes: { key: string; name: string }[] = state.routes;
  const cells: React.ReactNode[] = [];
  // الصفحات اللي مو بالشريط (مثل حسابي) تبقى متاحة بالتنقل لكن ما تنعرض كزر
  const sorted = routes.filter((r) => ORDER.includes(r.name)).sort((a, b) => ORDER.indexOf(a.name) - ORDER.indexOf(b.name));
  sorted.forEach((r) => {
    const m = META[r.name];
    if (!m) return;
    const i = routes.indexOf(r);
    cells.push(
      <Item
        key={r.key}
        label={m.label}
        icon={m.icon}
        active={state.index === i}
        center={r.name === 'index'}
        badge={r.name === 'orders' ? attn : 0}
        onPress={() => {
          evt('tab:', m.label);
          tap();
          // التنقل عبر expo-router مباشرة (بعض إصدارات React Navigation ما تمرّر navigation لشريط مخصص)
          if (state.index === i) return;
          try { router.navigate((r.name === 'index' ? '/' : '/' + r.name) as never); }
          catch (e) { evt('tab nav failed', e); props.navigation?.navigate?.(r.name); }
        }}
      />,
    );
  });
  return (
    <View style={[s.wrap, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      <View style={s.bar}>{cells}</View>
    </View>
  );
}

const s = StyleSheet.create({
  // داخل التدفق (مو absolute) حتى تكون اللمسات داخل حدود الأب بالكامل على iOS
  wrap: { paddingHorizontal: 12, paddingTop: 22, alignItems: 'center', backgroundColor: C.bg },
  bar: {
    flexDirection: 'row-reverse', width: '100%', maxWidth: 560, height: 72, borderRadius: 26, backgroundColor: 'rgba(28,32,36,0.98)',
    borderWidth: 1, borderColor: C.line, shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 20, shadowOffset: { width: 0, height: 10 }, elevation: 12,
  },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3, paddingTop: 4 },
  // بدون إطار داكن: الدائرة الصفراء صافية، ومركزها على خط واحد مع الأيقونة المرفوعة
  orb: {
    position: 'absolute', top: 0, width: 54, height: 54, borderRadius: 27, backgroundColor: C.accent,
    shadowColor: C.accent, shadowOpacity: 0.45, shadowRadius: 12, shadowOffset: { width: 0, height: 8 }, elevation: 8,
  },
  orbCenter: {
    position: 'absolute', top: 0, width: 64, height: 64, borderRadius: 32, backgroundColor: C.accent,
    shadowColor: C.accent, shadowOpacity: 0.45, shadowRadius: 14, shadowOffset: { width: 0, height: 8 }, elevation: 10,
  },
  label: { fontSize: 13 },
  badge: { position: 'absolute', top: -6, right: -10, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, backgroundColor: C.danger, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'rgba(28,32,36,0.98)' },
  badgeTxt: { color: '#fff', fontSize: 10.5, fontWeight: '800', lineHeight: 13 },
});
