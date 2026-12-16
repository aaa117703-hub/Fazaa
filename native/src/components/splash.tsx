import React, { useEffect, useRef, useState } from 'react';
import * as SplashScreen from 'expo-splash-screen';
import { Animated, Easing, StyleSheet, useColorScheme, View } from 'react-native';

import { BrandMark } from '@/components/brand-mark';
import { usePrefs } from '@/lib/prefs';

// الافتتاحية: الشعار الذهبي مع نبضة دائرية، ثانيتين بالضبط، على خلفية #FFFFFF (وفي الداكن #14171A).
// 0.00–0.40s ظهور الشعار · 0.25–1.25s نبضة واحدة · 1.75–2.00s تلاشي. ما تنتهي إلا بعد ما يكون التطبيق جاهز.
const YELLOW = '#FFC93C';
const hideNative = () => { SplashScreen.hideAsync().catch(() => {}); };

export function Splash({ onDone, ready }: { onDone: () => void; ready: boolean }) {
  const pr = usePrefs();
  const sys = useColorScheme();
  const dark = pr.theme === 'dark' || (pr.theme === 'auto' && sys !== 'light');
  const bg = dark ? '#14171A' : '#FFFFFF';

  const logo = useRef(new Animated.Value(0)).current;   // ظهور الشعار
  const pulse = useRef(new Animated.Value(0)).current;  // النبضة
  const out = useRef(new Animated.Value(0)).current;    // التلاشي
  const [timeUp, setTimeUp] = useState(false);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(logo, { toValue: 1, duration: 400, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 1, duration: 1000, delay: 250, easing: Easing.out(Easing.ease), useNativeDriver: true }),
      Animated.timing(out, { toValue: 1, duration: 250, delay: 1750, easing: Easing.out(Easing.ease), useNativeDriver: true }),
    ]).start(() => setTimeUp(true));
  }, [logo, pulse, out]);

  useEffect(() => {
    if (timeUp && ready) doneRef.current();
  }, [timeUp, ready]);

  const logoScale = logo.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] });
  const ringScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 2.2] });
  const ringOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.6, 0] });
  const overlayOpacity = out.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });

  return (
    <Animated.View
      pointerEvents="none"
      // الشاشة الأصلية تنطفئ فقط بعد رسم أول إطار: بدون ومضة
      onLayout={hideNative}
      style={[StyleSheet.absoluteFill, { backgroundColor: bg, alignItems: 'center', justifyContent: 'center', opacity: overlayOpacity }]}
    >
      <View style={{ width: 150, height: 150, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View pointerEvents="none" style={{ position: 'absolute', width: 124, height: 124, borderRadius: 62, borderWidth: 2.5, borderColor: YELLOW, opacity: ringOpacity, transform: [{ scale: ringScale }] }} />
        <Animated.View style={{ opacity: logo, transform: [{ scale: logoScale }] }}>
          <BrandMark size={124} />
        </Animated.View>
      </View>
    </Animated.View>
  );
}
