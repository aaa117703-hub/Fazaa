import React from 'react';
import { Pressable, View } from 'react-native';
import { clearGeoNotice, useGeoNotice } from '@/lib/geo';
import { T } from '@/components/ui';
import { C, R } from '@/lib/theme';

// شريط تنبيه هادئ لمشكلة الموقع: يختفي تلقائياً عند نجاح تحديد الموقع
export function GeoBanner({ onRetry }: { onRetry?: () => void }) {
  const n = useGeoNotice();
  if (!n) return null;
  return (
    <View accessibilityLiveRegion="polite" style={{ borderRadius: R.md, borderWidth: 1, borderColor: C.line, backgroundColor: C.surface, padding: 12, gap: 8 }}>
      <T style={{ fontSize: 13, lineHeight: 20, color: C.muted }}>{n.text}</T>
      <View style={{ flexDirection: 'row-reverse', gap: 14, flexWrap: 'wrap' }}>
        {!!onRetry && (
          <Pressable accessibilityRole="button" onPress={() => { clearGeoNotice(); onRetry(); }} hitSlop={8}>
            <T style={{ fontWeight: '800', color: C.accent }}>إعادة المحاولة</T>
          </Pressable>
        )}
        <Pressable accessibilityRole="button" onPress={() => clearGeoNotice()} hitSlop={8}>
          <T style={{ fontWeight: '700' }}>حسناً</T>
        </Pressable>
      </View>
    </View>
  );
}
