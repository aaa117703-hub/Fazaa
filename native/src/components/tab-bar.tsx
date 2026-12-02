import { TabIcon, type TabIconName } from '@/components/tab-icons';
import { router } from 'expo-router';
import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { T } from '@/components/ui';
import { evt } from '@/lib/debuglog';
import { type CraneStatus, useCraneSwitch } from '@/lib/crane-switch';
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

// ترتيب الشريط من اليمين لليسار (الشريط row-reverse): الإعدادات | العضوية | الرئيسية | سائق | الطلبات
const ORDER = ['orders', 'driver', 'index', 'packages', 'settings'];

// مفتاح صغير بشكل زر الآيفون: أخضر = متاح، أحمر = مشغول
function StatusSwitch({ status, onChange }: { status: CraneStatus; onChange: (n: CraneStatus) => void }) {
  const on = status === 'available';
  const x = useRef(new Animated.Value(on ? 1 : 0)).current;
  useEffect(() => {
    Animated.spring(x, { toValue: on ? 1 : 0, useNativeDriver: true, friction: 7, tension: 180 }).start();
  }, [on, x]);
  const tx = x.interpolate({ inputRange: [0, 1], outputRange: [0, 18] });
  return (
    <Pressable
      onPress={() => { tap(); onChange(on ? 'busy' : 'available'); }}
      hitSlop={8}
      accessibilityRole="switch"
      accessibilityState={{ checked: on }}
      accessibilityLabel={on ? 'متاح' : 'مشغول'}
      style={[s.sw, { backgroundColor: on ? '#34C759' : '#FF453A' }]}>
      <Animated.View style={[s.swKnob, { transform: [{ translateX: tx }] }]} />
    </Pressable>
  );
}

function Item({ label, icon, active, onPress, badge, sw }: {
  label: string; icon: TabIconName; active: boolean; onPress: () => void; badge?: number;
  sw?: { status: CraneStatus; onChange: (n: CraneStatus) => void };
}) {
  // ضغطة ناعمة: الزر يصغر شوي ويرجع بنابض
  const press = useRef(new Animated.Value(1)).current;
  const pressIn = () => Animated.spring(press, { toValue: 0.9, useNativeDriver: true, friction: 6, tension: 300 }).start();
  const pressOut = () => Animated.spring(press, { toValue: 1, useNativeDriver: true, friction: 5, tension: 220 }).start();
  return (
    <Pressable
      onPress={onPress}
      onPressIn={pressIn}
      onPressOut={pressOut}
      hitSlop={6}
      style={s.item}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      accessibilityLabel={label}>
      <Animated.View style={[s.itemInner, { transform: [{ scale: press }] }]}>
        <TabIcon name={icon} size={26} weight={1.2} mono={active ? C.accent : undefined} />
        <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[s.label, { color: active ? C.accent : '#9AA1A8', fontWeight: active ? '700' : '600' }]}>{label}</T>
        {!!badge && <View style={s.badge}><T style={s.badgeTxt}>{badge > 9 ? '9+' : String(badge)}</T></View>}
      </Animated.View>
      {sw && (
        <View style={s.swWrap}>
          <StatusSwitch status={sw.status} onChange={sw.onChange} />
        </View>
      )}
    </Pressable>
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function TabBar(props: any) {
  const { state } = props;
  const attn = useAttentionCount();
  const crane = useCraneSwitch();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const insets = useSafeAreaInsets();
  const routes: { key: string; name: string }[] = state.routes;
  const cells: React.ReactNode[] = [];
  // الصفحات اللي مو بالشريط (مثل حسابي) تبقى متاحة بالتنقل لكن ما تنعرض كزر
  const sorted = routes.filter((r) => ORDER.includes(r.name)).sort((a, b) => ORDER.indexOf(a.name) - ORDER.indexOf(b.name));
  sorted.forEach((r) => {
    const m = META[r.name];
    if (!m) return;
    const i = routes.indexOf(r);
    const isHome = r.name === 'index';
    cells.push(
      <Item
        key={r.key}
        label={m.label}
        icon={m.icon}
        active={state.index === i}
        badge={r.name === 'orders' ? attn : 0}
        sw={isHome && crane.row && crane.shown ? { status: crane.shown, onChange: crane.toggle } : undefined}
        onPress={() => {
          evt('tab:', m.label);
          tap();
          // التنقل عبر expo-router مباشرة (بعض إصدارات React Navigation ما تمرّر navigation لشريط مخصص)
          if (state.index === i) return;
          try { router.navigate((isHome ? '/' : '/' + r.name) as never); }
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
    flexDirection: 'row-reverse', width: '100%', maxWidth: 560, height: 64, borderRadius: 24, backgroundColor: 'rgba(28,32,36,0.98)',
    borderWidth: 1, borderColor: C.line, shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 20, shadowOffset: { width: 0, height: 10 }, elevation: 12,
  },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  itemInner: { alignItems: 'center', justifyContent: 'center', gap: 3 },
  label: { fontSize: 11 },
  badge: { position: 'absolute', top: -6, right: -12, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, backgroundColor: C.danger, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'rgba(28,32,36,0.98)' },
  badgeTxt: { color: '#fff', fontSize: 10.5, fontWeight: '800', lineHeight: 13 },
  // المفتاح فوق طرف زر الرئيسية، يطلع فوق حافة الشريط شوي
  swWrap: { position: 'absolute', top: -14, left: 0, right: 0, alignItems: 'center' },
  sw: { width: 44, height: 26, borderRadius: 13, padding: 2, justifyContent: 'center' },
  swKnob: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#FFFFFF', shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 2, shadowOffset: { width: 0, height: 1 }, elevation: 2 },
});
