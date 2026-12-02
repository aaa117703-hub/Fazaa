import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

import { C } from '@/lib/theme';

// أيقونات شريط التنقل: النموذج 1 (خطوط عريضة، تفاصيل صفراء)
export type TabIconName = 'settings' | 'membership' | 'home' | 'driver' | 'orders';

// ترس الإعدادات: نسخة مطابقة للصورة المرجعية (ثابتة بكل النماذج، ما تتأثر بالسماكة)
function gearPath(cx: number, cy: number, ro: number, ri: number, n: number): string {
  const T = (2 * Math.PI) / n;
  const tipW = T * 0.36, baseW = T * 0.62;
  const pt = (r: number, a: number) => `${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`;
  let d = '';
  for (let k = 0; k < n; k++) {
    const c = k * T - Math.PI / 2;
    d += (k === 0 ? 'M' : 'L') + pt(ri, c - baseW / 2);
    d += 'L' + pt(ro, c - tipW / 2);
    d += 'L' + pt(ro, c + tipW / 2);
    d += 'L' + pt(ri, c + baseW / 2);
  }
  return d + 'Z';
}
const GEAR = gearPath(14.8, 12, 7.9, 6.0, 8);

const WHITE = '#F5F5F0';

// mono: لون واحد للأيقونة كلها (يُستخدم وهي فوق الدائرة الصفراء المفعّلة)
// weight: معامل سماكة الخطوط (1 = النموذج 1 الأصلي)، الترس ثابت دايماً
export function TabIcon({ name, size, mono, weight = 1 }: { name: TabIconName; size: number; mono?: string; weight?: number }) {
  const W = mono ?? WHITE;
  const Y = mono ?? C.accent;
  const inner = mono ? C.accent : C.bg;
  const w1 = 2.2 * weight;
  const w2 = 2.4 * weight;
  let body: React.ReactNode = null;
  switch (name) {
    case 'settings':
      body = (
        <>
          <Path d={GEAR} fill="none" stroke={W} strokeWidth={2} strokeLinejoin="round" />
          <Path d="M14.8 8L18.1 10V14L14.8 16L11.5 14V10Z" fill={Y} />
          <Path d="M11.5 10L14.8 12L18.1 10M14.8 12V16" fill="none" stroke={inner} strokeWidth={1.1} strokeLinejoin="round" />
          <Path d="M1 6.4H3.6M1 11.9H4.4M1 16.3H3.9" fill="none" stroke={Y} strokeWidth={1.9} strokeLinecap="round" />
        </>
      );
      break;
    case 'membership':
      body = (
        <>
          <Path d="M6.5 4.2H17.5L21 9.2L12 20.2L3 9.2Z" fill="none" stroke={W} strokeWidth={w1} strokeLinejoin="round" />
          <Path d="M3 9.2H21M9.8 4.2L12 9.2L14.2 4.2" fill="none" stroke={Y} strokeWidth={w2} strokeLinejoin="round" strokeLinecap="round" />
        </>
      );
      break;
    case 'home':
      body = (
        <>
          <Path d="M3 11.2L12 3.8L21 11.2M5.4 9.2V20.2H18.6V9.2" fill="none" stroke={W} strokeWidth={w1} strokeLinejoin="round" strokeLinecap="round" />
          <Path d="M9.9 20.2V14.8Q9.9 13.6 11.1 13.6H12.9Q14.1 13.6 14.1 14.8V20.2" fill="none" stroke={Y} strokeWidth={w2} strokeLinejoin="round" />
        </>
      );
      break;
    case 'driver':
      body = (
        <>
          <Circle cx={12} cy={12} r={8.6} fill="none" stroke={W} strokeWidth={w1} />
          <Path d="M3.4 12H8.4M15.6 12H20.6M12 14.4V20.6" fill="none" stroke={Y} strokeWidth={w2} strokeLinecap="round" />
          <Circle cx={12} cy={12} r={1.6} fill={Y} />
        </>
      );
      break;
    case 'orders':
      body = (
        <>
          <Path d="M6.2 2.8H14.2L18.8 7.4V21.2H6.2Z M14.2 2.8V7.4H18.8" fill="none" stroke={W} strokeWidth={w1} strokeLinejoin="round" />
          <Path d="M9.2 12.4H15.8M9.2 16.4H15.8" fill="none" stroke={Y} strokeWidth={w2} strokeLinecap="round" />
        </>
      );
      break;
  }
  return <Svg width={size} height={size} viewBox="0 0 24 24">{body}</Svg>;
}
