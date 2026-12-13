import { TabIcon, type TabIconName } from '@/components/tab-icons';
import { router } from 'expo-router';
import React, { useRef } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { T } from '@/components/ui';
import { evt } from '@/lib/debuglog';
import { useAttentionCount } from '@/lib/orders';
import { useAccount } from '@/lib/owner';
import { tap } from '@/lib/safe';
import { C, lazyStyles } from '@/lib/theme';

const META: Record<string, { label: string; icon: TabIconName }> = {
  index: { label: 'الرئيسية', icon: 'home' },
  driver: { label: 'سائق', icon: 'driver' },
  orders: { label: 'الطلبات', icon: 'orders' },
  packages: { label: 'العضوية', icon: 'membership' },
  settings: { label: 'الإعدادات', icon: 'settings' },
  sos: { label: 'SOS', icon: 'sos' },
};

// ترتيب الشريط من اليمين لليسار (الشريط row-reverse). من اليسار: الإعدادات | العضوية | الرئيسية | السائق | الطلبات
const ORDER = ['orders', 'driver', 'index', 'packages', 'settings'];
// الزبون: نفس الترتيب بس العضوية تنشال وينزل مكانها زر SOS
const CUSTOMER_ORDER = ['orders', 'driver', 'index', 'sos', 'settings'];

function Item({ label, icon, active, onPress, badge }: {
  label: string; icon: TabIconName; active: boolean; onPress: () => void; badge?: number;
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
        <TabIcon name={icon} size={26} mono={active ? C.accent : undefined} />
        <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[s.label, { color: active ? C.accent : '#8C949B', fontWeight: active ? '700' : '600' }]}>{label}</T>
        {!!badge && <View style={s.badge}><T style={s.badgeTxt}>{badge > 9 ? '9+' : String(badge)}</T></View>}
      </Animated.View>
    </Pressable>
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function TabBar(props: any) {
  const { state } = props;
  const attn = useAttentionCount();
  const acct = useAccount();
  const order = acct.type === 'owner' ? ORDER : CUSTOMER_ORDER;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const insets = useSafeAreaInsets();
  const routes: { key: string; name: string }[] = state.routes;
  const cells: React.ReactNode[] = [];
  // الصفحات اللي مو بالشريط (مثل حسابي) تبقى متاحة بالتنقل لكن ما تنعرض كزر
  const sorted = routes.filter((r) => order.includes(r.name)).sort((a, b) => order.indexOf(a.name) - order.indexOf(b.name));
  // زر SOS ما هو صفحة تبويب، ينفتح مباشرة كصفحة طوارئ
  const sosItem = order.includes('sos') ? (
    <Item key="sos" label="SOS" icon="sos" active={false} onPress={() => { tap(); router.push('/sos' as never); }} />
  ) : null;
  const ordered = order.map((name) => (name === 'sos' ? null : sorted.find((r) => r.name === name)));
  ordered.forEach((r, idx) => {
    if (!r) { if (order[idx] === 'sos') cells.push(sosItem); return; }
    const m = META[r.name];
    if (!m) return;
    const i = routes.indexOf(r);
    cells.push(
      <Item
        key={r.key}
        label={m.label}
        icon={m.icon}
        active={state.index === i}
        badge={r.name === 'orders' ? attn : 0}
        onPress={() => {
          evt('tab:', m.label);
          tap();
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

const s = lazyStyles(() => StyleSheet.create({
  // داخل التدفق (مو absolute) حتى تكون اللمسات داخل حدود الأب بالكامل على iOS
  wrap: { paddingHorizontal: 12, paddingTop: 10, alignItems: 'center', backgroundColor: C.bg },
  bar: {
    flexDirection: 'row-reverse', width: '100%', maxWidth: 560, height: 64, borderRadius: 24, backgroundColor: C.bar,
    borderWidth: 1, borderColor: C.line, shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 20, shadowOffset: { width: 0, height: 10 }, elevation: 12,
  },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  itemInner: { alignItems: 'center', justifyContent: 'center', gap: 3 },
  label: { fontSize: 11 },
  badge: { position: 'absolute', top: -6, right: -12, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, backgroundColor: C.danger, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: C.bar },
  badgeTxt: { color: '#fff', fontSize: 10.5, fontWeight: '800', lineHeight: 13 },
}));
