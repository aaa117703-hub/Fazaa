import React, { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import { LogoMark } from '@/components/auth-art';
import { C } from '@/lib/theme';

// افتتاحية بسيطة: لوكو التطبيق بالوسط ثانتين، وبعدين يفتح التطبيق بسرعة.
const HOLD_MS = 2000;
const OUT_MS = 220;

export function Splash({ onDone, ready }: { onDone: () => void; ready: boolean }) {
  const out = useRef(new Animated.Value(1)).current;
  const [held, setHeld] = useState(false);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    const t = setTimeout(() => setHeld(true), HOLD_MS);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!held || !ready) return;
    Animated.timing(out, { toValue: 0, duration: OUT_MS, useNativeDriver: true }).start(() => doneRef.current());
  }, [held, ready, out]);

  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', opacity: out }]}>
      <View>
        <LogoMark size={120} />
      </View>
    </Animated.View>
  );
}
