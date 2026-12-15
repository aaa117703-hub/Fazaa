import React, { useEffect, useRef, useState } from 'react';
import * as SplashScreen from 'expo-splash-screen';
import { Animated, Easing, StyleSheet, useColorScheme, useWindowDimensions, View } from 'react-native';

import { usePrefs } from '@/lib/prefs';

// أنميشن الدخول: ثانيتين بالضبط، بعلامة الدبوس الجديدة فقط.
// 0.10s ظهور الدبوس · 0.45s نبضة دائرية · 1.55s تلاشي الشاشة (تنتهي عند 2.00s).
const MARK = require('../../assets/images/brand-mark.png');
const hideNative = () => { SplashScreen.hideAsync().catch(() => {}); };
const YELLOW_RING = 'rgba(255,201,60,0.55)';
const BOX = 124;
const RING = BOX + 24;

export function Splash({ onDone, ready }: { onDone: () => void; ready: boolean }) {
  const { width } = useWindowDimensions();
  const pr = usePrefs();
  const sys = useColorScheme();
  const dark = pr.theme === 'dark' || (pr.theme === 'auto' && sys !== 'light');
  const bg = dark ? '#14171A' : '#FFFFFF';

  const pop = useRef(new Animated.Value(0)).current;   // الدبوس
  const ring = useRef(new Animated.Value(0)).current;  // النبضة
  const out = useRef(new Animated.Value(0)).current;   // التلاشي
  const [timeUp, setTimeUp] = useState(false);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(pop, { toValue: 1, duration: 900, delay: 100, easing: Easing.bezier(0.22, 1.32, 0.36, 1), useNativeDriver: true }),
      Animated.timing(ring, { toValue: 1, duration: 1050, delay: 450, easing: Easing.bezier(0.16, 1, 0.3, 1), useNativeDriver: true }),
      Animated.timing(out, { toValue: 1, duration: 450, delay: 1550, easing: Easing.out(Easing.ease), useNativeDriver: true }),
    ]).start(() => setTimeUp(true));
  }, [pop, ring, out]);

  // ننتهي عند 2.00s، أو بعدها إذا التطبيق ما جهز
  useEffect(() => {
    if (timeUp && ready) doneRef.current();
  }, [timeUp, ready]);

  const markScale = pop.interpolate({ inputRange: [0, 0.65, 1], outputRange: [0.55, 1.06, 1] });
  const markY = pop.interpolate({ inputRange: [0, 0.65, 1], outputRange: [14, -2, 0] });
  const markOpacity = pop.interpolate({ inputRange: [0, 0.65, 1], outputRange: [0, 1, 1] });
  const ringOpacity = ring.interpolate({ inputRange: [0, 1], outputRange: [0.85, 0] });
  const ringScale = ring.interpolate({ inputRange: [0, 1], outputRange: [0.75, 1.45] });
  const overlayOpacity = out.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });
  const overlayScale = out.interpolate({ inputRange: [0, 1], outputRange: [1, 1.04] });

  return (
    <Animated.View
      pointerEvents="none"
      // الشاشة الأصلية تنطفئ فقط بعد رسم أول إطار من الافتتاحية: بدون ومضة بيضاء
      onLayout={hideNative}
      style={[StyleSheet.absoluteFill, { width, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', opacity: overlayOpacity, transform: [{ scale: overlayScale }] }]}
    >
      <View style={{ width: RING, height: RING, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View
          style={{
            position: 'absolute', width: RING, height: RING, borderRadius: RING / 2,
            borderWidth: 2.5, borderColor: YELLOW_RING,
            opacity: ringOpacity, transform: [{ scale: ringScale }],
          }}
        />
        <Animated.Image
          source={MARK}
          resizeMode="contain"
          style={{ width: BOX, height: BOX, opacity: markOpacity, transform: [{ translateY: markY }, { scale: markScale }] }}
        />
      </View>
    </Animated.View>
  );
}
