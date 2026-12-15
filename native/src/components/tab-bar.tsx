import { TabIcon, type TabIconName } from '@/components/tab-icons';
import { router } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, LayoutChangeEvent, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BrandMark } from '@/components/brand-mark';
import { T } from '@/components/ui';
import { evt } from '@/lib/debuglog';
import { useAttentionCount } from '@/lib/orders';
import { tap } from '@/lib/safe';
import { C, isDarkTheme, lazyStyles } from '@/lib/theme';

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
  const dark = isDarkTheme();
  const inactive = dark ? '#94A3B8' : '#6B7280';
  const activeColor = dark ? '#FFC93C' : '#111827';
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
        <TabIcon name={icon} size={20} sw={1.6} mono={active ? activeColor : inactive} />
        <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[s.label, { color: active ? activeColor : inactive }]}>{label}</T>
        {!!badge && <View style={s.badge}><T style={s.badgeTxt}>{badge > 9 ? '9+' : String(badge)}</T></View>}
      </Animated.View>
    </Pressable>
  );
}

// زر الوسط: دائرة صفراء 54pt بارزة 12pt فوق الشريط، والشعار الداكن داخلها بحجم 28pt
function CenterButton({ onPress }: { onPress: () => void }) {
  const dark = isDarkTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel="اطلب سحب" style={s.centerWrap} hitSlop={6}>
      <View style={[s.center, { borderColor: C.bg }]}>
        <BrandMark size={28} dark />
      </View>
      <T style={[s.label, { color: dark ? '#FFC93C' : '#111827', fontWeight: '700' }]}>اطلب سحب</T>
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
  const itemW = count ? (barW - 12) / count : 0;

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
            style={[s.indicator, { width: itemW - 14, transform: [{ translateX: Animated.multiply(slide, itemW) }] }]}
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
    flexDirection: 'row-reverse', width: '100%', maxWidth: 560, height: 64, borderRadius: 24, paddingHorizontal: 6, paddingVertical: 4,
    backgroundColor: C.bar, borderWidth: 1, borderColor: C.line,
    shadowColor: '#111827', shadowOpacity: isDarkTheme() ? 0.45 : 0.08, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 8,
  },
  // تمييز ناعم ومضغوط للتبويب المفعّل (ما يلامس الحواف)
  indicator: {
    position: 'absolute', top: 10, bottom: 10, left: 13, borderRadius: 14,
    backgroundColor: 'rgba(255,201,60,0.18)',
  },
  item: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 8, zIndex: 1 },
  itemInner: { alignItems: 'center', justifyContent: 'flex-end', gap: 3 },
  label: { fontSize: 11, fontWeight: '600', lineHeight: 14, textAlign: 'center' },
  // زر الوسط: بارز 12pt فوق الشريط، والتسمية على نفس خط باقي التبويبات
  centerWrap: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 8, zIndex: 2 },
  center: {
    position: 'absolute', top: -12, width: 54, height: 54, borderRadius: 27, backgroundColor: '#FFC93C',
    alignItems: 'center', justifyContent: 'center', borderWidth: 3,
    shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 6,
  },
  badge: { position: 'absolute', top: -6, right: -12, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, backgroundColor: C.danger, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: C.bar },
  badgeTxt: { color: '#fff', fontSize: 10.5, fontWeight: '800', lineHeight: 13 },
}));
