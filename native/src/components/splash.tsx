import React, { useEffect, useRef, useState } from 'react';
import { Animated, Image, StyleSheet, useWindowDimensions } from 'react-native';

// افتتاحية ثابتة: أيقونة التطبيق بالمنتصف بدقة عالية، ثم تختفي بعد ثانيتين أو عند جهوزية التطبيق.
const BG = '#14171A';
const HOLD_MS = 2000;
const OUT_MS = 220;
const ICON = require('../../assets/images/icon.png');

export function Splash({ onDone, ready }: { onDone: () => void; ready: boolean }) {
  const { width } = useWindowDimensions();
  const [held, setHeld] = useState(false);
  const out = useRef(new Animated.Value(1)).current;
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  const size = Math.min(width * 0.5, 220);

  useEffect(() => {
    const id = setTimeout(() => setHeld(true), HOLD_MS);
    return () => clearTimeout(id);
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
      <Image
        source={ICON}
        style={{ width: size, height: size, borderRadius: size * 0.22 }}
        resizeMode="cover"
        fadeDuration={0}
      />
    </Animated.View>
  );
}
