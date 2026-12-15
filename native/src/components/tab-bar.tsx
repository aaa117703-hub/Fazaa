import { TabIcon, type TabIconName } from '@/components/tab-icons';
import { router } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, LayoutChangeEvent, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { T } from '@/components/ui';
import { evt } from '@/lib/debuglog';
import { useAttentionCount } from '@/lib/orders';
import { tap } from '@/lib/safe';
import { C, lazyStyles } from '@/lib/theme';

// الترتيب من اليمين لليسار (الشريط row-reverse): الرئيسية | الطلبات | اطلب سحب | الخدمات | الإعدادات
const TABS: { name: string; label: string; icon: TabIconName }[] = [
  { name: 'index', label: 'الرئيسية', icon: 'home' },
  { name: 'orders', label: 'الطلبات', icon: 'orders' },
  { name: 'request', label: 'اطلب سحب', icon: 'request' },
  { name: 'services', label: 'الخدمات', icon: 'services' },
  { name: 'settings', label: 'الإعدادات', icon: 'settings' },
];
const CENTER = 'request';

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

// زر الوسط: دائري أصفر بارز للأعلى، يفتح طلب السحب مباشرة
function CenterButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel="اطلب سحب" style={s.centerWrap} hitSlop={6}>
      <View style={s.center}>
        <TabIcon name="request" size={26} mono={C.bg} />
      </View>
      <T style={[s.label, { color: C.accent, fontWeight: '700', marginTop: 2 }]}>اطلب سحب</T>
    </Pressable>
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function TabBar(props: any) {
  const { state } = props;
  const attn = useAttentionCount();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const insets = useSafeAreaInsets();
  const routes: { key: string; name: string }[] = state.routes;
  // زر الوسط ما هو تبويب حقيقي، فيظهر دائماً
  const shown = TABS.filter((t) => t.name === CENTER || routes.some((r) => r.name === t.name));
  const count = shown.length;

  const [barW, setBarW] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => setBarW(e.nativeEvent.layout.width);
  const itemW = count ? (barW - 8) / count : 0;

  // المؤشر: كبسولة تنزلق بين التبويبات (زر الوسط ما له مؤشر)
  const activeName = routes[state.index]?.name;
  const activeSlot = Math.max(0, shown.findIndex((t) => t.name === activeName));
  const visualSlot = count - 1 - activeSlot;
  const slide = useRef(new Animated.Value(visualSlot)).current;
  useEffect(() => {
    Animated.spring(slide, { toValue: visualSlot, useNativeDriver: true, friction: 9, tension: 120 }).start();
  }, [visualSlot, slide]);

  const go = (name: string) => {
    if (name === CENTER) { tap(); router.push('/request' as never); return; }
    const i = routes.findIndex((r) => r.name === name);
    evt('tab:', name);
    tap();
    if (state.index === i) return;
    try { router.navigate((name === 'index' ? '/' : '/' + name) as never); }
    catch (e) { evt('tab nav failed', e); props.navigation?.navigate?.(name); }
  };

  return (
    <View style={[s.wrap, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      <View style={s.bar} onLayout={onLayout}>
        {count > 0 && itemW > 0 && activeName !== CENTER && (
          <Animated.View
            pointerEvents="none"
            style={[s.indicator, { width: itemW - 4, transform: [{ translateX: Animated.multiply(slide, itemW) }] }]}
          />
        )}
        {shown.map((t) =>
          t.name === CENTER ? (
            <CenterButton key={t.name} onPress={() => go(t.name)} />
          ) : (
            <Item
              key={t.name}
              label={t.label}
              icon={t.icon}
              active={activeName === t.name}
              badge={t.name === 'orders' ? attn : 0}
              onPress={() => go(t.name)}
            />
          ),
        )}
      </View>
    </View>
  );
}

const s = lazyStyles(() => StyleSheet.create({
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
  // زر الوسط: بارز فوق الشريط بشكل دائري أصفر
  centerWrap: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', zIndex: 2 },
  center: {
    position: 'absolute', top: -22, width: 56, height: 56, borderRadius: 28, backgroundColor: C.accent,
    alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: C.bg,
    shadowColor: C.accent, shadowOpacity: 0.4, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 8,
  },
  badge: { position: 'absolute', top: -6, right: -12, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, backgroundColor: C.danger, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: C.bar },
  badgeTxt: { color: '#fff', fontSize: 10.5, fontWeight: '800', lineHeight: 13 },
}));
