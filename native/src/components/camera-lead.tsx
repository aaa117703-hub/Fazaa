import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { C } from '@/lib/theme';

// قبل ما تفتح الكاميرا، نعرض نبضة خفيفة ثانية وحدة حتى ما يفاجئ المستخدم.
const LEAD_MS = 1000;

export function useCameraLead() {
  const [on, setOn] = useState(false);
  const run = async <T,>(open: () => Promise<T>): Promise<T> => {
    setOn(true);
    await new Promise((r) => setTimeout(r, LEAD_MS));
    try {
      return await open();
    } finally {
      setOn(false);
    }
  };
  const node = <CameraLeadOverlay visible={on} />;
  return { run, node };
}

export function CameraLeadOverlay({ visible }: { visible: boolean }) {
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!visible) { pulse.setValue(0); return; }
    const loop = Animated.loop(Animated.timing(pulse, { toValue: 1, duration: 800, easing: Easing.out(Easing.quad), useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [visible, pulse]);
  if (!visible) return null;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center' }]}>
      <Animated.View style={{ width: 96, height: 96, borderRadius: 48, borderWidth: 3, borderColor: C.accent, alignItems: 'center', justifyContent: 'center', transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1.35] }) }], opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) }} />
      <View style={{ position: 'absolute', width: 96, height: 96, borderRadius: 48, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={40} height={40} viewBox="0 0 24 24" fill="none" stroke="#14171A" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M3 8.5A2.5 2.5 0 0 1 5.5 6H7l1.5-2h7L17 6h1.5A2.5 2.5 0 0 1 21 8.5v9A2.5 2.5 0 0 1 18.5 20h-13A2.5 2.5 0 0 1 3 17.5z" />
          <Circle cx="12" cy="12.5" r="3.6" />
        </Svg>
      </View>
    </View>
  );
}
