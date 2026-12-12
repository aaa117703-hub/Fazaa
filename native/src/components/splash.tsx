import React, { useEffect, useRef, useState } from 'react';
import { Animated, Image, StyleSheet, useWindowDimensions } from 'react-native';

import { SPLASH_FRAMES } from '@/components/splash-frames';

// افتتاحية 4.5 ثانية: إطارات مصدّرة من أنيميشن الخطاف والموقع (24 إطار بالثانية).
// الخلفية فحمية ثابتة. الإطار الأخير يبقى ظاهر لحد ما التطبيق يجهز.
const BG = '#14171A';
const FPS = 24;
const OUT_MS = 220;
const LAST = SPLASH_FRAMES.length - 1;

export function Splash({ onDone, ready }: { onDone: () => void; ready: boolean }) {
  const { width } = useWindowDimensions();
  const size = Math.min(width * 0.86, 480);
  const [frame, setFrame] = useState(0);
  const [held, setHeld] = useState(false);
  const out = useRef(new Animated.Value(1)).current;
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    let i = 0;
    const id = setInterval(() => {
      i += 1;
      if (i >= LAST) {
        clearInterval(id);
        setFrame(LAST);
        setHeld(true);
        return;
      }
      setFrame(i);
    }, 1000 / FPS);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!held || !ready) return;
    Animated.timing(out, { toValue: 0, duration: OUT_MS, useNativeDriver: true }).start(() => doneRef.current());
  }, [held, ready, out]);

  return (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { backgroundColor: BG, alignItems: 'center', justifyContent: 'center', opacity: out }]}
    >
      <Image source={SPLASH_FRAMES[frame]} style={{ width: size, height: size }} resizeMode="contain" fadeDuration={0} />
    </Animated.View>
  );
}
