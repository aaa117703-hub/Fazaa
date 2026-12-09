import React from 'react';
import Svg, { ClipPath, Defs, G, Path, Rect } from 'react-native-svg';

// شعار سند جايك من حزمة الشعار. الشبكة 1024: الخطاف الأصفر + دبوس الموقع الأبيض.
export const HOOK_D = 'M 304 224 L 708 224 L 668 320 C 588 348, 418 428, 398 524 A 124 124 0 1 0 636 550 L 624 478 L 646 460 L 732 540 A 220 220 0 1 1 352 414 C 388 366, 476 330, 554 304 L 362 304 Z';
export const PIN_D = 'M 508 648 C 508 648 428 566 428 514 A 80 80 0 1 1 588 514 C 588 566 508 648 508 648 Z M 508 482 A 32 32 0 1 0 508 546 A 32 32 0 1 0 508 482 Z';
export const HOOK_TOP = 224;
export const HOOK_BOTTOM = 784;
export const YELLOW = '#FFC93C';
export const WHITE = '#FFFFFF';

export function Hook({ size, color = YELLOW }: { size: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 1024 1024">
      <Path d={HOOK_D} fill={color} />
    </Svg>
  );
}

export function Mark({ size, hook = YELLOW, dot = WHITE }: { size: number; hook?: string; dot?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 1024 1024">
      <Path d={HOOK_D} fill={hook} />
      <Path d={PIN_D} fill={dot} fillRule="evenodd" />
    </Svg>
  );
}

// لودر التحديث: الخطاف يمتلئ أصفر من تحت لفوق حسب النسبة، والدبوس يبقى أبيض.
export function HookLoader({ pct, size = 150 }: { pct: number; size?: number }) {
  const p = Math.max(0, Math.min(100, pct)) / 100;
  const top = HOOK_BOTTOM - (HOOK_BOTTOM - HOOK_TOP) * p;
  return (
    <Svg width={size} height={size} viewBox="0 0 1024 1024">
      <Defs>
        <ClipPath id="fill">
          <Rect x={0} y={top} width={1024} height={1024} />
        </ClipPath>
      </Defs>
      <Path d={HOOK_D} fill="rgba(255,255,255,0.14)" />
      <G clipPath="url(#fill)">
        <Path d={HOOK_D} fill={YELLOW} />
      </G>
      <Path d={PIN_D} fill={WHITE} fillRule="evenodd" />
    </Svg>
  );
}
