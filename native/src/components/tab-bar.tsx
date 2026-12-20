import { router } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, I18nManager, LayoutChangeEvent, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';

import { BrandMark } from '@/components/brand-mark';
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
  { name: 'services', label: 'الخدمات' },
  { name: 'settings', label: 'الإعدادات' },
];
const CENTER = 'request';

const THEME = {
  light: { barBg: '#FFFFFF', barBorder: '#E5E7EB', inactive: '#6B7280', active: '#111827', shadow: '#111827', shadowOpacity: 0.06 },
  dark: { barBg: '#1C2026', barBorder: 'rgba(255,255,255,0.08)', inactive: '#94A3B8', active: '#FFC93C', shadow: '#000000', shadowOpacity: 0.45 },
};

// أيقونات خطية 24pt بسمك 1.6
function TabIconSvg({ name, color }: { name: string; color: string }) {
  const p = { stroke: color, strokeWidth: 1.6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  const box = { width: 24, height: 24, viewBox: '0 0 24 24' };
  switch (name) {
    case 'index':
      return (<Svg {...box}><Path d="M3 10.5L12 3l9 7.5V20a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 20v-9.5z" {...p} /><Path d="M9.5 21.5V14h5v7.5" {...p} /></Svg>);
    case 'orders':
      return (<Svg {...box}><Path d="M7 3.5h10A1.5 1.5 0 0 1 18.5 5v14a1.5 1.5 0 0 1-1.5 1.5H7A1.5 1.5 0 0 1 5.5 19V5A1.5 1.5 0 0 1 7 3.5z" {...p} /><Path d="M9 8.5h6M9 12.5h6M9 16.5h4" {...p} /></Svg>);
    case 'services':
      return (<Svg {...box}><Path d="M4 4h6.5v6.5H4V4zm9.5 0H20v6.5h-6.5V4zM4 13.5h6.5V20H4v-6.5zm9.5 0H20V20h-6.5v-6.5z" {...p} /></Svg>);
    default:
      return (<Svg {...box}><Circle cx="12" cy="12" r="3" {...p} /><Path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" {...p} /></Svg>);
  }
}

function SideTab({ name, label, active, badge, onPress }: { name: string; label: string; active: boolean; badge?: number; onPress: () => void }) {
  const t = isDarkTheme() ? THEME.dark : THEME.light;
  const color = active ? t.active : t.inactive;
  return (
    <Pressable onPress={onPress} hitSlop={6} style={s.tabItem} accessibilityRole="button" accessibilityState={{ selected: active }} accessibilityLabel={label}>
      {active && <View style={s.topActiveLine} />}
      <TabIconSvg name={name} color={color} />
      <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[s.tabLabel, { color }]}>{label}</T>
      {!!badge && <View style={s.badge}><T style={s.badgeTxt}>{badge > 9 ? '9+' : String(badge)}</T></View>}
    </Pressable>
  );
}

// زر الوسط: دائرة صفراء 54pt بارزة 12pt فوق الشريط، والشعار الداكن الرسمي بحجم 28pt
function CenterTab({ active, onPress, driver }: { active: boolean; onPress: () => void; driver: boolean }) {
  const t = isDarkTheme() ? THEME.dark : THEME.light;
  return (
    <Pressable onPress={onPress} hitSlop={6} style={s.centerSlot} accessibilityRole="button" accessibilityLabel="اطلب سحب" accessibilityState={{ selected: active }}>
      <View style={[s.centerCircle, { borderColor: C.bg }]}>
        <BrandMark size={28} dark />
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
            <SideTab key={tab.name} name={tab.name} label={tab.label} active={activeName === tab.name} badge={tab.name === 'orders' ? attn : 0} onPress={() => go(tab.name)} />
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
}));
