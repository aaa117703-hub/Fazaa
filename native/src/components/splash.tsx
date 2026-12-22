import React, { useEffect, useRef, useState } from 'react';
import * as SplashScreen from 'expo-splash-screen';
import { Animated, Easing, StyleSheet, View, useColorScheme } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { usePrefs } from '@/lib/prefs';

// الافتتاحية: 3 ثواني. الشارع الأسفلتي يُبنى، ثم موجة ذهبية، ثم نقطة الوصول مع نبضتين هندسيتين، ثم كلمة «سند جايك».
// عناصر الـ SVG تتحرك بالـ JS (useNativeDriver: false) لأن react-native-svg ما يدعم النيتف لهذي الخصائص.
// ما تنتهي إلا بعد ما يكون التطبيق جاهز.
const AnimPath = Animated.createAnimatedComponent(Path);
const AnimCircle = Animated.createAnimatedComponent(Circle);

const LOGO_PATH = 'M50 78.5 L32.5 59.1 A22.8 22.8 0 1 1 72.8 44.5 C72.8 53 68.8 60.5 63.5 65.5';
const PATH_LEN = 185;
const GOLD = '#FFC93C';
const CX = 50;
const CY = 44.5;
const hideNative = () => { SplashScreen.hideAsync().catch(() => {}); };

export function Splash({ onDone, ready, fontsReady = true }: { onDone: () => void; ready: boolean; fontsReady?: boolean }) {
  const pr = usePrefs();
  const sys = useColorScheme();
  const isDark = pr.theme === 'dark' || (pr.theme === 'auto' && sys !== 'light');
  // لحد ما يجهز الخط: الخلفية ثابتة داكنة حتى ما تظهر الكلمة بخط مؤقت
  const bg = !fontsReady || isDark ? '#14171A' : '#FFFFFF';
  const roadColor = isDark ? '#2C333D' : '#1E242B';
  const sanColor = isDark ? '#F8FAFC' : '#111827';

  const roadOffset = useRef(new Animated.Value(PATH_LEN)).current;
  const dashOpacity = useRef(new Animated.Value(0.92)).current;
  const goldOffset = useRef(new Animated.Value(PATH_LEN)).current;
  const dotScale = useRef(new Animated.Value(0)).current;
  const dotOpacity = useRef(new Animated.Value(0)).current;
  const logoBreath = useRef(new Animated.Value(1)).current;
  const pulse1Scale = useRef(new Animated.Value(0.85)).current;
  const pulse1Opacity = useRef(new Animated.Value(0)).current;
  const pulse2Scale = useRef(new Animated.Value(0.95)).current;
  const pulse2Opacity = useRef(new Animated.Value(0)).current;
  // «سند» تدخل من اليمين، و«جايك» تدخل من اليسار بعدها، فيلتقون بالوسط
  const sanOpacity = useRef(new Animated.Value(0)).current;
  const sanX = useRef(new Animated.Value(26)).current;
  const jaekOpacity = useRef(new Animated.Value(0)).current;
  const jaekX = useRef(new Animated.Value(-22)).current;
  const splashOpacity = useRef(new Animated.Value(1)).current;
  const splashScale = useRef(new Animated.Value(1)).current;

  const [timeUp, setTimeUp] = useState(false);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    const easeDraw = Easing.bezier(0.35, 0.05, 0.25, 1);
    const easeOutCubic = Easing.bezier(0.22, 1, 0.36, 1);
    const easePulse = Easing.bezier(0.16, 1, 0.3, 1);
    const JS = false;    // عناصر الـ SVG
    const NATIVE = true; // الشعار والعنوان والتلاشي

    const anim = Animated.parallel([
      Animated.sequence([
        Animated.delay(100),
        Animated.timing(roadOffset, { toValue: 0, duration: 1200, easing: easeDraw, useNativeDriver: JS }),
      ]),
      Animated.sequence([
        Animated.delay(1050),
        Animated.timing(dashOpacity, { toValue: 0, duration: 380, easing: Easing.out(Easing.ease), useNativeDriver: JS }),
      ]),
      Animated.sequence([
        Animated.delay(950),
        Animated.timing(goldOffset, { toValue: 0, duration: 850, easing: easeDraw, useNativeDriver: JS }),
      ]),
      Animated.sequence([
        Animated.delay(1320),
        Animated.parallel([
          Animated.timing(dotOpacity, { toValue: 1, duration: 220, useNativeDriver: JS }),
          Animated.sequence([
            Animated.timing(dotScale, { toValue: 1.18, duration: 400, easing: easeOutCubic, useNativeDriver: JS }),
            Animated.timing(dotScale, { toValue: 1, duration: 220, easing: easeOutCubic, useNativeDriver: JS }),
          ]),
        ]),
      ]),
      Animated.sequence([
        Animated.delay(1420),
        Animated.timing(logoBreath, { toValue: 1.045, duration: 280, easing: easeOutCubic, useNativeDriver: NATIVE }),
        Animated.timing(logoBreath, { toValue: 1, duration: 340, easing: easeOutCubic, useNativeDriver: NATIVE }),
      ]),
      Animated.sequence([
        Animated.delay(1420),
        Animated.parallel([
          Animated.timing(pulse1Scale, { toValue: 3.4, duration: 880, easing: easePulse, useNativeDriver: JS }),
          Animated.sequence([
            Animated.timing(pulse1Opacity, { toValue: 0.9, duration: 80, useNativeDriver: JS }),
            Animated.timing(pulse1Opacity, { toValue: 0, duration: 800, easing: easePulse, useNativeDriver: JS }),
          ]),
        ]),
      ]),
      Animated.sequence([
        Animated.delay(1580),
        Animated.parallel([
          Animated.timing(pulse2Scale, { toValue: 2.55, duration: 820, easing: easePulse, useNativeDriver: JS }),
          Animated.sequence([
            Animated.timing(pulse2Opacity, { toValue: 0.65, duration: 80, useNativeDriver: JS }),
            Animated.timing(pulse2Opacity, { toValue: 0, duration: 740, easing: easePulse, useNativeDriver: JS }),
          ]),
        ]),
      ]),
      Animated.sequence([
        Animated.delay(2420),
        Animated.parallel([
          Animated.timing(splashOpacity, { toValue: 0, duration: 580, easing: Easing.out(Easing.ease), useNativeDriver: NATIVE }),
          Animated.timing(splashScale, { toValue: 1.04, duration: 580, easing: Easing.out(Easing.ease), useNativeDriver: NATIVE }),
        ]),
      ]),
    ]);

    anim.start(({ finished }) => { if (finished) setTimeUp(true); });
    return () => anim.stop();
  }, [roadOffset, dashOpacity, goldOffset, dotScale, dotOpacity, logoBreath, pulse1Scale, pulse1Opacity, pulse2Scale, pulse2Opacity, splashOpacity, splashScale]);

  // كلمة «سند جايك» تبدأ بعد ما يجهز الخط، فما تنقفز من خط مؤقت لخط Cairo
  useEffect(() => {
    if (!fontsReady) return;
    const easeOutCubic = Easing.bezier(0.22, 1, 0.36, 1);
    const words = Animated.parallel([
      Animated.sequence([
        Animated.delay(1480),
        Animated.parallel([
          Animated.timing(sanOpacity, { toValue: 1, duration: 580, easing: easeOutCubic, useNativeDriver: true }),
          Animated.timing(sanX, { toValue: 0, duration: 580, easing: easeOutCubic, useNativeDriver: true }),
        ]),
      ]),
      Animated.sequence([
        Animated.delay(1700),
        Animated.parallel([
          Animated.timing(jaekOpacity, { toValue: 1, duration: 580, easing: easeOutCubic, useNativeDriver: true }),
          Animated.timing(jaekX, { toValue: 0, duration: 580, easing: easeOutCubic, useNativeDriver: true }),
        ]),
      ]),
    ]);
    words.start();
    return () => words.stop();
  }, [fontsReady, sanOpacity, sanX, jaekOpacity, jaekX]);

  useEffect(() => {
    if (timeUp && ready) doneRef.current();
  }, [timeUp, ready]);

  return (
    <Animated.View
      onLayout={hideNative}
      pointerEvents="none"
      style={[styles.container, { backgroundColor: bg, opacity: splashOpacity, transform: [{ scale: splashScale }] }]}
    >
      <Animated.View style={[styles.logoStage, { transform: [{ scale: logoBreath }] }]}>
        <Svg width={136} height={136} viewBox="0 0 100 100">
          <AnimCircle cx={CX} cy={CY} r={Animated.multiply(pulse1Scale, 11)} fill="none" stroke={GOLD} strokeWidth={2.2} opacity={pulse1Opacity} />
          <AnimCircle cx={CX} cy={CY} r={Animated.multiply(pulse2Scale, 11)} fill="none" stroke={GOLD} strokeWidth={1.6} opacity={pulse2Opacity} />
          <AnimPath d={LOGO_PATH} fill="none" stroke={roadColor} strokeWidth={10.6} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${PATH_LEN}`} strokeDashoffset={roadOffset} />
          <AnimPath d={LOGO_PATH} fill="none" stroke={GOLD} strokeWidth={1.8} strokeLinecap="round" strokeDasharray="4.5, 5" strokeOpacity={dashOpacity} strokeDashoffset={roadOffset} />
          <AnimPath d={LOGO_PATH} fill="none" stroke={GOLD} strokeWidth={10.9} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${PATH_LEN}`} strokeDashoffset={goldOffset} />
          <AnimCircle cx={CX} cy={CY} r={Animated.multiply(dotScale, 10.3)} fill={GOLD} opacity={dotOpacity} />
        </Svg>
      </Animated.View>

      {/* ltr مثبّتة: «جايك» يسار و«سند» يمين، فيطلع «سند جايك» دائماً مهما كان RTL بالجهاز */}
      <View style={styles.titleRow}>
        <Animated.Text style={[styles.title, { color: GOLD, opacity: jaekOpacity, transform: [{ translateX: jaekX }] }]}>جايك</Animated.Text>
        <Animated.Text style={[styles.title, { color: sanColor, opacity: sanOpacity, transform: [{ translateX: sanX }] }]}>سند</Animated.Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', zIndex: 999 },
  logoStage: { width: 148, height: 148, alignItems: 'center', justifyContent: 'center' },
  titleRow: { direction: 'ltr', marginTop: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  // lineHeight أكبر من حجم الخط حتى ما تنقصّ نقاط الحروف
  title: { fontFamily: 'Cairo_700Bold', fontSize: 25, lineHeight: 46, paddingVertical: 8, paddingHorizontal: 4, includeFontPadding: true, letterSpacing: 0, textAlign: 'center' },
});
