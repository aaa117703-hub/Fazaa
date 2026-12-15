import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

// أيقونات شريط التنقل: من ملف الأيقونات المعتمد (خطوط 2px على شبكة 24×24).
// العادي: الخطوط الخارجية رمادية والتفاصيل بيضاء. المفعّل: كله بلون واحد (mono).
export type TabIconName = 'settings' | 'membership' | 'home' | 'driver' | 'orders' | 'sos' | 'services' | 'request';

const OUTLINE = '#8C949B';
const DETAIL = '#F5F5F0';

export function TabIcon({ name, size, mono, sw: strokeW = 2 }: { name: TabIconName; size: number; mono?: string; sw?: number }) {
  const O = mono ?? OUTLINE;
  const D = mono ?? DETAIL;
  const sw = strokeW;
  const cap = { strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  let body: React.ReactNode = null;
  switch (name) {
    case 'settings':
      body = (
        <>
          <Circle cx={12} cy={12} r={3} fill="none" stroke={D} strokeWidth={sw} {...cap} />
          <Path
            d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"
            fill="none" stroke={O} strokeWidth={sw} {...cap}
          />
        </>
      );
      break;
    case 'membership':
      body = (
        <>
          <Path d="M6.5 4H17.5L21 9.5L12 20.5L3 9.5L6.5 4Z" fill="none" stroke={O} strokeWidth={sw} {...cap} />
          <Path d="M3 9.5H21" fill="none" stroke={D} strokeWidth={sw} {...cap} />
        </>
      );
      break;
    case 'home':
      body = (
        <>
          <Path d="M3 10.25L12 3L21 10.25V19.5C21 20.3284 20.3284 21 19.5 21H4.5C3.67157 21 3 20.3284 3 19.5V10.25Z" fill="none" stroke={O} strokeWidth={sw} {...cap} />
          <Path d="M9.5 21V14.5C9.5 13.9477 9.94772 13.5 10.5 13.5H13.5C14.0523 13.5 14.5 13.9477 14.5 14.5V21" fill="none" stroke={D} strokeWidth={sw} {...cap} />
        </>
      );
      break;
    case 'driver':
      body = (
        <>
          <Circle cx={12} cy={12} r={9} fill="none" stroke={O} strokeWidth={sw} {...cap} />
          <Circle cx={12} cy={12} r={2.25} fill="none" stroke={D} strokeWidth={sw} {...cap} />
          <Path d="M3.5 10.5H9.75M14.25 10.5H20.5M12 14.25V21" fill="none" stroke={O} strokeWidth={sw} {...cap} />
        </>
      );
      break;
    case 'services':
      body = (
        <>
          <Rect x={4} y={4} width={6.5} height={6.5} rx={1.8} fill="none" stroke={O} strokeWidth={sw} {...cap} />
          <Rect x={13.5} y={4} width={6.5} height={6.5} rx={1.8} fill="none" stroke={O} strokeWidth={sw} {...cap} />
          <Rect x={4} y={13.5} width={6.5} height={6.5} rx={1.8} fill="none" stroke={O} strokeWidth={sw} {...cap} />
          <Rect x={13.5} y={13.5} width={6.5} height={6.5} rx={1.8} fill="none" stroke={D} strokeWidth={sw} {...cap} />
        </>
      );
      break;
    case 'request':
      body = (
        <>
          <Path d="M8 3V12.5A4 4 0 0 0 16 12.5V9" fill="none" stroke={D} strokeWidth={sw + 0.4} {...cap} />
          <Path d="M5 3H11" fill="none" stroke={D} strokeWidth={sw + 0.4} {...cap} />
        </>
      );
      break;
    case 'sos':
      body = (
        <>
          <Path d="M12 3.5L21.5 20H2.5Z" fill="none" stroke={O} strokeWidth={sw} {...cap} />
          <Path d="M12 9.5V14" fill="none" stroke={D} strokeWidth={sw} {...cap} />
          <Path d="M12 17.2H12.01" fill="none" stroke={D} strokeWidth={sw + 1} {...cap} />
        </>
      );
      break;
    case 'orders':
      body = (
        <>
          <Path d="M7 3H14.5L19 7.5V19.5C19 20.3284 18.3284 21 17.5 21H7C6.17157 21 5.5 20.3284 5.5 19.5V4.5C5.5 3.67157 6.17157 3 7 3Z" fill="none" stroke={O} strokeWidth={sw} {...cap} />
          <Path d="M14 3V8H19" fill="none" stroke={O} strokeWidth={sw} {...cap} />
          <Path d="M9 12.5H15M9 16.5H13" fill="none" stroke={D} strokeWidth={sw} {...cap} />
        </>
      );
      break;
  }
  return <Svg width={size} height={size} viewBox="0 0 24 24">{body}</Svg>;
}
