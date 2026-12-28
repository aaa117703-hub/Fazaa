import { StyleSheet } from 'react-native';

// هوية سند جايك v2: داكن (الأصلي) وفاتح. C يتبدّل بالذاكرة حسب الوضع المختار.
const DARK = {
  bg: '#14171A',
  surface: '#1C2026',
  surface2: '#252A2F',
  bar: '#1C2024',
  line: '#343A40',
  text: '#F8FAFC',
  muted: '#8C949B',
  silver: '#D9DADC',
  accent: '#FFC93C',
  accent2: '#FFD76A',
  accentPress: '#E5AE1F',
  onAccent: '#1B1E21',
  ok: '#3DD68C',
  warn: '#FFC93C',
  danger: '#F0463C',
  info: '#5AA9FF',
};

const LIGHT: typeof DARK = {
  bg: '#F6F7F9',
  surface: '#FFFFFF',
  surface2: '#EEF1F4',
  bar: '#FFFFFF',
  line: '#E5E7EB',
  text: '#111827',
  muted: '#6B7280',
  silver: '#4A5058',
  accent: '#D99A00',
  accent2: '#FFC93C',
  accentPress: '#B87F00',
  onAccent: '#14171A',
  ok: '#1F9D5C',
  warn: '#B87F00',
  danger: '#D92D20',
  info: '#1670D6',
};

export const C: typeof DARK = { ...DARK };

export type ThemeMode = 'auto' | 'dark' | 'light';
// يبدّل ألوان C في مكانها. الشاشات تُعاد رسمها عبر مفتاح الجذر في _layout.
export function applyTheme(mode: 'dark' | 'light') {
  Object.assign(C, mode === 'light' ? LIGHT : DARK);
}
// هل الوضع الحالي داكن (للشاشات اللي تحتاج قيم مختلفة للنص على الأصفر أو الخلفية)
export function isDarkTheme(): boolean {
  return C.bg === DARK.bg;
}

// أنماط StyleSheet تُعاد حسابها عند كل وصول، فتقرأ الألوان الحالية من C بدون إعادة تحميل التطبيق
export function lazyStyles<T extends object>(make: () => T): T {
  return new Proxy({} as T, {
    get: (_t, k) => (make() as Record<string | symbol, unknown>)[k],
  });
}

export const R = { sm: 16, md: 22, lg: 28, pill: 999 } as const;

// خط Tajawal (Google Fonts): عائلة لكل وزن (RN ما يركّب الأوزان لخط مخصص)
export function fontFor(weight?: string | number): string {
  const w = parseInt(String(weight ?? '400').replace('bold', '700').replace('normal', '400'), 10) || 400;
  if (w >= 700) return 'Tajawal_700Bold';
  if (w >= 600) return 'Tajawal_700Bold';
  if (w >= 500) return 'Tajawal_500Medium';
  return 'Tajawal_400Regular';
}
