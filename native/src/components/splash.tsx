import React, { useEffect, useRef, useState } from 'react';
import * as SplashScreen from 'expo-splash-screen';
import { Animated, Easing, StyleSheet, useColorScheme, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { T } from '@/components/ui';
import { usePrefs } from '@/lib/prefs';

// شاشة الدخول: ثانيتين بالضبط. الشارع يترسم، وموجة صفراء تمر عليه، ثم نبضة نقطة الوصول.
// 0.00–1.05s رسم الشارع · 1.05–1.50s الوميض الأصفر · 1.45–1.67s نقطة الوصول · 1.48–1.98s النبضة
// 1.75–2.00s تلاشي الشاشة. ما تنتهي إلا بعد ما يكون التطبيق جاهز.
const ROAD_D = 'M 25 105 C 60 105, 70 65, 115 65 C 160 65, 170 25, 205 25';
const ROAD_LEN = 360;
const YELLOW = '#FFC93C';
const hideNative = () => { SplashScreen.hideAsync().catch(() => {}); };

const AnimPath = Animated.createAnimatedComponent(Path);
const AnimCircle = Animated.createAnimatedComponent(Circle);

export function Splash({ onDone, ready }: { onDone: () => void; ready: boolean }) {
  const { width } = useWindowDimensions();
  const pr = usePrefs();
  const sys = useColorScheme();
  const dark = pr.theme === 'dark' || (pr.theme === 'auto' && sys !== 'light');
  const bg = dark ? '#0D0D0D' : '#FFFFFF';
  const roadBase = dark ? '#2A3038' : '#E5E7EB';
  const dashColor = dark ? '#FFFFFF' : '#9CA3AF';
  const dotInner = dark ? '#FFFFFF' : '#111827';

  const draw = useRef(new Animated.Value(0)).current;   // رسم الشارع
  const sweep = useRef(new Animated.Value(0)).current;  // الوميض الأصفر
  const dash = useRef(new Animated.Value(0)).current;   // ظهور الخطوط المتقطعة
  const dot = useRef(new Animated.Value(0)).current;    // نقطة الوصول
  const ring = useRef(new Animated.Value(0)).current;   // النبضة
  const text = useRef(new Animated.Value(0)).current;   // اسم التطبيق
  const out = useRef(new Animated.Value(0)).current;    // التلاشي
  const [timeUp, setTimeUp] = useState(false);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(draw, { toValue: 1, duration: 1050, easing: Easing.bezier(0.22, 1, 0.36, 1), useNativeDriver: false }),
      Animated.timing(dash, { toValue: 1, duration: 300, delay: 650, useNativeDriver: false }),
      Animated.timing(sweep, { toValue: 1, duration: 450, delay: 1050, easing: Easing.bezier(0.4, 0, 0.2, 1), useNativeDriver: false }),
      Animated.timing(text, { toValue: 1, duration: 350, delay: 1150, useNativeDriver: true }),
      Animated.timing(dot, { toValue: 1, duration: 220, delay: 1450, easing: Easing.bezier(0.34, 1.56, 0.64, 1), useNativeDriver: false }),
      Animated.timing(ring, { toValue: 1, duration: 500, delay: 1480, easing: Easing.out(Easing.ease), useNativeDriver: false }),
      Animated.timing(out, { toValue: 1, duration: 250, delay: 1750, easing: Easing.out(Easing.ease), useNativeDriver: true }),
    ]).start(() => setTimeUp(true));
  }, [draw, dash, sweep, text, dot, ring, out]);

  useEffect(() => {
    if (timeUp && ready) doneRef.current();
  }, [timeUp, ready]);

  const roadOffset = draw.interpolate({ inputRange: [0, 1], outputRange: [ROAD_LEN, 0] });
  const sweepOffset = sweep.interpolate({ inputRange: [0, 1], outputRange: [ROAD_LEN, 0] });
  const dashOpacity = dash.interpolate({ inputRange: [0, 1], outputRange: [0, 0.75] });
  const dotR = dot.interpolate({ inputRange: [0, 1], outputRange: [2, 9.5] });
  const innerR = dot.interpolate({ inputRange: [0, 1], outputRange: [1, 3.5] });
  const ringR = ring.interpolate({ inputRange: [0, 1], outputRange: [10, 40] });
  const ringOpacity = ring.interpolate({ inputRange: [0, 1], outputRange: [0.95, 0] });
  const overlayOpacity = out.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });

  return (
    <Animated.View
      pointerEvents="none"
      // الشاشة الأصلية تنطفئ فقط بعد رسم أول إطار من الافتتاحية: بدون ومضة بيضاء
      onLayout={hideNative}
      style={[StyleSheet.absoluteFill, { width, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', opacity: overlayOpacity }]}
    >
      <Svg width={230} height={130} viewBox="0 0 230 130">
        <AnimPath d={ROAD_D} fill="none" stroke={roadBase} strokeWidth={11} strokeLinecap="round" strokeDasharray={[ROAD_LEN, ROAD_LEN]} strokeDashoffset={roadOffset} />
        <AnimPath d={ROAD_D} fill="none" stroke={dashColor} strokeWidth={2} strokeLinecap="round" strokeDasharray={[7, 10]} opacity={dashOpacity} />
        <AnimPath d={ROAD_D} fill="none" stroke={YELLOW} strokeWidth={11} strokeLinecap="round" strokeDasharray={[ROAD_LEN, ROAD_LEN]} strokeDashoffset={sweepOffset} />
        <AnimCircle cx={115} cy={65} r={ringR} fill="none" stroke={YELLOW} strokeWidth={3} opacity={ringOpacity} />
        <AnimCircle cx={115} cy={65} r={dotR} fill={bg} stroke={YELLOW} strokeWidth={3.5} opacity={dot} />
        <AnimCircle cx={115} cy={65} r={innerR} fill={dotInner} opacity={dot} />
      </Svg>
      <Animated.View style={{ marginTop: 12, opacity: text, transform: [{ translateY: text.interpolate({ inputRange: [0, 1], outputRange: [6, 0] }) }] }}>
        <T style={{ fontSize: 22, fontWeight: '900', color: YELLOW }}>سند جايك</T>
      </Animated.View>
    </Animated.View>
  );
}
