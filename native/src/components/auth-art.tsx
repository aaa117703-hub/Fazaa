import React from 'react';
import { View } from 'react-native';

import { BrandTile } from '@/components/brand-mark';
import { T } from '@/components/ui';
import { C } from '@/lib/theme';

export function LogoMark({ size = 46 }: { size?: number }) {
  return <BrandTile size={size} />;
}

export function AuthBrand() {
  return (
    <View style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: 10 }}>
      <LogoMark />
      <T style={{ fontSize: 22, fontWeight: '700' }}>سند جايك</T>
    </View>
  );
}

// بطاقة الدخول: تتبع ألوان الوضع الحالي (فاتح أو داكن) بدل ألوان ثابتة
export const glassCard = () => ({ backgroundColor: C.surface, borderRadius: 34, borderWidth: 1, borderColor: C.line, padding: 22 });
