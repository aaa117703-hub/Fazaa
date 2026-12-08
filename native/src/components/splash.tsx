import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { C, fontFor } from '@/lib/theme';

// افتتاحية سند جايك بنفس تسلسل فيديو المرجع:
// 0 → 0.9 ث: الخلفية تتضح
// 0.2 → 1.2 ث: صورة الكرين تطلع من الأسفل وتكبر وتستقر (مع منظور مائل خفيف)
// 1.1 → 1.7 ث: «سند جايك» تطلع من تحت
// 1.6 → 2.2 ث: الشعار الفرعي يتضح
// ثم يخفي الافتتاحية بعد ما يكون التطبيق جاهز.
const DUR_OUT = 380;

export function Splash({ onDone, ready }: { onDone: () => void; ready: boolean }) {
  const { width } = useWindowDimensions();
  const bg = useRef(new Animated.Value(0)).current;
  const truck = useRef(new Animated.Value(0)).current;
  const title = useRef(new Animated.Value(0)).current;
  const sub = useRef(new Animated.Value(0)).current;
  const out = useRef(new Animated.Value(1)).current;
  const [seqDone, setSeqDone] = useState(false);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  const imgW = Math.min(width * 0.9, 420);
  const imgH = imgW * 1.0;

  useEffect(() => {
    Animated.sequence([
      Animated.timing(bg, { toValue: 1, duration: 900, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.parallel([
        Animated.timing(truck, { toValue: 1, duration: 1000, easing: Easing.out(Easing.back(1.2)), useNativeDriver: true }),
      ]),
    ]).start();
    const t1 = setTimeout(() => {
      Animated.timing(title, { toValue: 1, duration: 600, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    }, 1100);
    const t2 = setTimeout(() => {
      Animated.timing(sub, { toValue: 1, duration: 500, useNativeDriver: true }).start(() => setSeqDone(true));
    }, 1600);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [bg, truck, title, sub]);

  useEffect(() => {
    if (!seqDone || !ready) return;
    Animated.timing(out, { toValue: 0, duration: DUR_OUT, useNativeDriver: true }).start(() => doneRef.current());
  }, [seqDone, ready, out]);

  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: C.bg, opacity: Animated.multiply(bg, out), alignItems: 'center', justifyContent: 'center' }]}>
      <Animated.View
        style={{
          width: imgW,
          height: imgH,
          borderRadius: 28,
          overflow: 'hidden',
          opacity: truck,
          transform: [
            { perspective: 900 },
            { rotateX: truck.interpolate({ inputRange: [0, 1], outputRange: ['14deg', '4deg'] }) },
            { translateY: truck.interpolate({ inputRange: [0, 1], outputRange: [60, 0] }) },
            { scale: truck.interpolate({ inputRange: [0, 1], outputRange: [0.86, 1] }) },
          ],
        }}
      >
        <Image source={require('../../assets/images/tow-truck.jpg')} style={{ width: imgW, height: imgH }} resizeMode="cover" accessibilityLabel="كرين سند جايك" />
      </Animated.View>
      <Animated.View style={{ marginTop: 28, opacity: title, transform: [{ translateY: title.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }] }}>
        <Text style={{ fontFamily: fontFor('800'), fontSize: 34, color: C.text, textAlign: 'center' }}>سند جايك.</Text>
      </Animated.View>
      <Animated.View style={{ marginTop: 8, opacity: sub }}>
        <Text style={{ fontFamily: fontFor('400'), fontSize: 15, color: C.muted, textAlign: 'center' }}>كرينك على طريقك</Text>
      </Animated.View>
    </Animated.View>
  );
}
