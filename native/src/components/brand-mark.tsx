import React from 'react';
import { Image, View } from 'react-native';

// شعار سند جايك الجديد (الدبوس). نسخة صفراء للخلفيات الداكنة، ونسخة داكنة للأصفر.
const YELLOW = require('../../assets/images/brand-mark.png');
const DARK = require('../../assets/images/brand-mark-dark.png');

// الشعار بدون أي خلفية أو ظل: الصورة الشفافة فقط
export function BrandMark({ size = 46, dark = false }: { size?: number; dark?: boolean }) {
  return <Image source={dark ? DARK : YELLOW} style={{ width: size, height: size }} resizeMode="contain" accessibilityLabel="شعار سند جايك" />;
}

// الشعار داخل بلاطة داكنة (مثل أيقونة التطبيق) للشاشات الفاتحة والداكنة
export function BrandTile({ size = 46 }: { size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.28, backgroundColor: '#14171A', alignItems: 'center', justifyContent: 'center' }}>
      <BrandMark size={size * 0.62} />
    </View>
  );
}
