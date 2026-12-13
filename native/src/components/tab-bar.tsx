import { TabIcon, type TabIconName } from '@/components/tab-icons';
import { router } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, LayoutChangeEvent, Pressable, StyleSheet, View } from 'react-native';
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
};

// ترتيب الشريط من اليمين لليسار (الشريط row-reverse): الإعدادات | العضوية | الرئيسية | سائق | الطلبات
const ORDER = ['orders', 'driver', 'index', 'packages', 'settings'];
// الزبون يشوف 3 تبويبات فقط، وصاحب الكرين يشوف الخمسة
const CUSTOMER_TABS = ['orders', 'index', 'settings'];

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
        <TabIcon name={icon} size={22} mono={active ? C.accent : undefined} />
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
  const isOwner = acct.type === 'owner';
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const insets = useSafeAreaInsets();
  const routes: { key: string; name: string }[] = state.routes;
  const allowed = isOwner ? ORDER : CUSTOMER_TABS;
  // الصفحات اللي مو بالشريط (مثل حسابي) تبقى متاحة بالتنقل لكن ما تنعرض كزر
  const sorted = routes.filter((r) => allowed.includes(r.name)).sort((a, b) => allowed.indexOf(a.name) - allowed.indexOf(b.name));
  const count = sorted.length;

  const [barW, setBarW] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => setBarW(e.nativeEvent.layout.width);
  const itemW = count ? (barW - 8) / count : 0;

  // المؤشر: كبسولة تنزلق بين التبويبات (من اليسار، لأن الترتيب معكوس بالـ row-reverse)
  const activeSlot = Math.max(0, sorted.findIndex((r) => routes.indexOf(r) === state.index));
  const visualSlot = count - 1 - activeSlot;
  const slide = useRef(new Animated.Value(visualSlot)).current;
  useEffect(() => {
    Animated.spring(slide, { toValue: visualSlot, useNativeDriver: true, friction: 9, tension: 120 }).start();
  }, [visualSlot, slide]);

  const cells: React.ReactNode[] = [];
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
      <View style={s.bar} onLayout={onLayout}>
        {count > 0 && itemW > 0 && (
          <Animated.View
            pointerEvents="none"
            style={[s.indicator, { width: itemW - 4, transform: [{ translateX: Animated.multiply(slide, itemW) }] }]}
          />
        )}
        {cells}
      </View>
    </View>
  );
}

const s = lazyStyles(() => StyleSheet.create({
  // شريط عائم بعيد عن حافة الشاشة، داخل التدفق حتى تبقى اللمسات داخل حدود الأب
  wrap: { paddingHorizontal: 14, paddingTop: 8, alignItems: 'center', backgroundColor: C.bg },
  bar: {
    flexDirection: 'row-reverse', width: '100%', maxWidth: 560, height: 64, borderRadius: 24, padding: 4,
    backgroundColor: C.bar, borderWidth: 1, borderColor: C.line,
    shadowColor: '#000', shadowOpacity: 0.45, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 10,
  },
  indicator: {
    position: 'absolute', top: 5, bottom: 5, left: 4, borderRadius: 19,
    backgroundColor: 'rgba(255,201,60,0.16)', borderWidth: 1, borderColor: 'rgba(255,201,60,0.38)',
  },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', zIndex: 1 },
  itemInner: { alignItems: 'center', justifyContent: 'center', gap: 2 },
  label: { fontSize: 10.5 },
  badge: { position: 'absolute', top: -6, right: -12, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, backgroundColor: C.danger, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: C.bar },
  badgeTxt: { color: '#fff', fontSize: 10.5, fontWeight: '800', lineHeight: 13 },
}));
