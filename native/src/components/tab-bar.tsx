import { router } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, I18nManager, LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BrandMark } from '@/components/brand-mark';
import { DriverRoadPinIcon, HomeTabIcon, OrdersTabIcon, ServicesTabIcon, SettingsTabIcon } from '@/components/AnimatedTabIcons';
import { T } from '@/components/ui';
import { evt } from '@/lib/debuglog';
import { useAccount } from '@/lib/owner';
import { useAttentionCount } from '@/lib/orders';
import { tap } from '@/lib/safe';
import { C, isDarkTheme, lazyStyles } from '@/lib/theme';

// الشريط المثبت بالأسفل (Docked). الترتيب RTL من اليمين: الرئيسية | الطلبات | اطلب سحب | الخدمات | الإعدادات
const TABS: { name: string; label: string }[] = [
  { name: 'index', label: 'الرئيسية' },
  { name: 'orders', label: 'الطلبات' },
  { name: 'request', label: 'اطلب سحب' },
  { name: 'services', label: 'سند بلس' },
  { name: 'settings', label: 'الإعدادات' },
];
const CENTER = 'request';

const THEME = {
  light: { barBg: '#FFFFFF', barBorder: '#E5E7EB', inactive: '#6B7280', active: '#111827', shadow: '#111827', shadowOpacity: 0.06 },
  dark: { barBg: '#1C2026', barBorder: 'rgba(255,255,255,0.08)', inactive: '#94A3B8', active: '#FFC93C', shadow: '#000000', shadowOpacity: 0.45 },
};

// أيقونات متحركة: كل تبويب نشط يعيد حركته كل 5 ثوانٍ (انظر AnimatedTabIcons)
function TabIcon({ name, active, activeColor, inactiveColor }: { name: string; active: boolean; activeColor: string; inactiveColor: string }) {
  const props = { active, size: 24, activeColor, inactiveColor };
  switch (name) {
    case 'index':
      return <HomeTabIcon {...props} />;
    case 'orders':
      return <OrdersTabIcon {...props} />;
    case 'services':
      return <ServicesTabIcon {...props} />;
    default:
      return <SettingsTabIcon {...props} />;
  }
}

function SideTab({ name, label, active, badge, gold, onPress }: { name: string; label: string; active: boolean; badge?: number; gold?: boolean; onPress: () => void }) {
  const t = isDarkTheme() ? THEME.dark : THEME.light;
  const color = active ? t.active : t.inactive;
  return (
    <Pressable onPress={onPress} hitSlop={6} style={s.tabItem} accessibilityRole="button" accessibilityState={{ selected: active }} accessibilityLabel={label}>
      {active && <View style={s.topActiveLine} />}
      <TabIcon name={name} active={active} activeColor={t.active} inactiveColor={t.inactive} />
      <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[s.tabLabel, { color }]}>{label}</T>
      {!!badge && (gold ? (
        <View style={[s.goldBadge, { borderColor: t.barBg }]}><Text style={s.goldBadgeTxt}>{badge > 9 ? '9+' : String(badge)}</Text></View>
      ) : (
        <View style={s.badge}><T style={s.badgeTxt}>{badge > 9 ? '9+' : String(badge)}</T></View>
      ))}
    </Pressable>
  );
}

// زر الوسط: دائرة صفراء 54pt بارزة 12pt فوق الشريط، والشعار الداكن الرسمي بحجم 28pt
function CenterTab({ active, onPress, driver }: { active: boolean; onPress: () => void; driver: boolean }) {
  const t = isDarkTheme() ? THEME.dark : THEME.light;
  return (
    <Pressable onPress={onPress} hitSlop={6} style={s.centerSlot} accessibilityRole="button" accessibilityLabel="اطلب سحب" accessibilityState={{ selected: active }}>
      <View style={[s.centerCircle, { borderColor: C.bg }]}>
        {driver ? <DriverRoadPinIcon active={active} size={34} /> : <BrandMark size={28} dark />}
      </View>
      <T numberOfLines={1} style={[s.tabLabel, { color: isDarkTheme() ? '#FFC93C' : t.active, fontWeight: '700' }]}>{driver ? 'لوحة السائق' : 'اطلب سحب'}</T>
    </Pressable>
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function TabBar(props: any) {
  const { state } = props;
  const attn = useAttentionCount();
  const acct = useAccount();
  const driver = acct.type === 'owner';
  const insets = useSafeAreaInsets();
  const routes: { key: string; name: string }[] = state.routes;
  const activeName = routes[state.index]?.name;
  const t = isDarkTheme() ? THEME.dark : THEME.light;
  const bottomPad = Math.max(insets.bottom, 10);

  const go = (name: string) => {
    if (name === CENTER) { tap(); if (driver) router.navigate('/driver' as never); else router.push('/request' as never); return; }
    const i = routes.findIndex((r) => r.name === name);
    evt('tab:', name);
    tap();
    if (state.index === i) return;
    try { router.navigate((name === 'index' ? '/' : '/' + name) as never); }
    catch (e) { evt('tab nav failed', e); props.navigation?.navigate?.(name); }
  };

  return (
    <View pointerEvents="box-none" style={s.wrapper}>
      <View style={[s.bar, { height: 60 + bottomPad, paddingBottom: bottomPad, backgroundColor: t.barBg, borderTopColor: t.barBorder, shadowColor: t.shadow, shadowOpacity: t.shadowOpacity }]}>
        {/* الترتيب البصري من اليمين: الرئيسية | الطلبات | الوسط | الخدمات | الإعدادات. نعكس المصفوفة لأن الشريط LTR */}
        {(I18nManager.isRTL ? TABS : [...TABS].reverse()).map((tab) =>
          tab.name === CENTER ? (
            <CenterTab key={tab.name} active={activeName === CENTER} driver={driver} onPress={() => go(CENTER)} />
          ) : (
            <SideTab key={tab.name} name={tab.name} label={tab.label} active={activeName === tab.name} badge={tab.name === 'orders' ? attn : 0} gold={tab.name === 'orders'} onPress={() => go(tab.name)} />
          ),
        )}
      </View>
    </View>
  );
}

const s = lazyStyles(() => StyleSheet.create({
  wrapper: { position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 50 },
  bar: {
    borderTopLeftRadius: 22, borderTopRightRadius: 22, borderTopWidth: 1,
    flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around', paddingHorizontal: 8,
    shadowRadius: 20, shadowOffset: { width: 0, height: -6 }, elevation: 12,
    overflow: 'visible',
  },
  tabItem: { flex: 1, height: 60, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 2, position: 'relative' },
  // في وسط الخانة بالضبط (left 50% ناقص نص العرض)
  topActiveLine: { position: 'absolute', top: 0, left: '50%', marginLeft: -12, width: 24, height: 3, backgroundColor: '#FFC93C', borderBottomLeftRadius: 4, borderBottomRightRadius: 4 },
  tabLabel: { fontSize: 11, fontWeight: '600', lineHeight: 14, marginTop: 4, textAlign: 'center' },
  centerSlot: { flex: 1.15, height: 60, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 2, overflow: 'visible' },
  // الدائرة تبرز 12pt فوق الحافة العلوية: أسفلها 2pt فوق التسمية
  centerCircle: {
    width: 54, height: 54, borderRadius: 27, borderWidth: 3, backgroundColor: '#FFC93C',
    alignItems: 'center', justifyContent: 'center', marginBottom: 2,
    shadowColor: '#000000', shadowOpacity: 0.12, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 6,
  },
  badge: { position: 'absolute', top: -2, right: 8, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, backgroundColor: C.danger, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: C.bar },
  badgeTxt: { color: '#fff', fontSize: 10.5, fontWeight: '800', lineHeight: 13 },
  // شارة ذهبية حادة للطلبات: cutout بلون خلفية الشريط
  goldBadge: { position: 'absolute', top: -2, right: 8, minWidth: 19, height: 19, borderRadius: 10, paddingHorizontal: 4, backgroundColor: '#FFC93C', alignItems: 'center', justifyContent: 'center', borderWidth: 2 },
  goldBadgeTxt: { color: '#14171A', fontFamily: 'Cairo_700Bold', fontSize: 10.5, lineHeight: 13 },
}));
