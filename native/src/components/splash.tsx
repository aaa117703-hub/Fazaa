import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { WHITE, YELLOW } from '@/components/logo-mark';
import { fontFor } from '@/lib/theme';

// افتتاحية 3 ثواني: الجيم يتبنى من تحت لفوق، بعدين تظهر كلمة «سند»، وبالنهاية ينبض دبوس الموقع.
// الهندسة من الشعار الكامل بالحزمة (شبكة 1024). الخلفية ثابتة فحمية حتى تطابق الشعار.
const BG = '#14171A';
const W = 260; // عرض اللوكو بالنقاط
const HOOK_FULL_D = 'M 316 332 L 692 332 L 654 422 C 580 448, 422 522, 404 612 A 114 114 0 1 0 624 636 L 614 568 L 634 552 L 714 626 A 204 204 0 1 1 360 510 C 394 466, 476 432, 548 408 L 370 408 Z';
const PIN_FULL_D = 'M 508 726 C 508 726 434 650 434 602 A 74 74 0 1 1 582 602 C 582 650 508 726 508 726 Z M 508 572 A 30 30 0 1 0 508 632 A 30 30 0 1 0 508 572 Z';
const HOOK_BOTTOM = 824; // أسفل الجيم بالشبكة
const PIN_BOX = { x: 434, y: 528, w: 148, h: 198 };

const DRAW_MS = 1600;
const WORD_AT = 1500;
const WORD_MS = 600;
const PIN_AT = 2100;
const PIN_MS = 300;
const PULSE_MS = 600;
const OUT_MS = 220;

export function Splash({ onDone, ready }: { onDone: () => void; ready: boolean }) {
  const reveal = useRef(new Animated.Value(0)).current;
  const word = useRef(new Animated.Value(0)).current;
  const pin = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(1)).current;
  const out = useRef(new Animated.Value(1)).current;
  const [held, setHeld] = useState(false);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    const anim = Animated.parallel([
      Animated.timing(reveal, { toValue: 1, duration: DRAW_MS, easing: Easing.out(Easing.cubic), useNativeDriver: false }),
      Animated.sequence([
        Animated.delay(WORD_AT),
        Animated.timing(word, { toValue: 1, duration: WORD_MS, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      ]),
      Animated.sequence([
        Animated.delay(PIN_AT),
        Animated.timing(pin, { toValue: 1, duration: PIN_MS, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1.14, duration: PULSE_MS / 2, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: PULSE_MS / 2, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    ]);
    anim.start(() => setHeld(true));
    return () => anim.stop();
  }, [reveal, word, pin, pulse]);

  useEffect(() => {
    if (!held || !ready) return;
    Animated.timing(out, { toValue: 0, duration: OUT_MS, useNativeDriver: true }).start(() => doneRef.current());
  }, [held, ready, out]);

  const hookHeight = reveal.interpolate({ inputRange: [0, 1], outputRange: [0, W * (HOOK_BOTTOM / 1024)] });
  const wordShift = word.interpolate({ inputRange: [0, 1], outputRange: [10, 0] });
  const below = W * ((1024 - HOOK_BOTTOM) / 1024);

  return (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { backgroundColor: BG, alignItems: 'center', justifyContent: 'center', opacity: out }]}
    >
      <View style={{ width: W, height: W }}>
        {/* الجيم: يظهر من تحت لفوق عن طريق قص الحاوية */}
        <Animated.View style={{ position: 'absolute', left: 0, right: 0, bottom: below, height: hookHeight, overflow: 'hidden' }}>
          <View style={{ position: 'absolute', left: 0, width: W, height: W, bottom: -below }}>
            <Svg width={W} height={W} viewBox="0 0 1024 1024">
              <Path d={HOOK_FULL_D} fill={YELLOW} />
            </Svg>
          </View>
        </Animated.View>

        {/* كلمة «سند» */}
        <Animated.Text
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: W * (120 / 1024),
            textAlign: 'center',
            fontFamily: fontFor('800'),
            fontSize: W * (146 / 1024),
            lineHeight: W * (200 / 1024),
            color: WHITE,
            opacity: word,
            transform: [{ translateY: wordShift }],
          }}
        >
          سند
        </Animated.Text>

        {/* دبوس الموقع: يظهر ثم ينبض مرة */}
        <Animated.View
          style={{
            position: 'absolute',
            left: W * (PIN_BOX.x / 1024),
            top: W * (PIN_BOX.y / 1024),
            width: W * (PIN_BOX.w / 1024),
            height: W * (PIN_BOX.h / 1024),
            opacity: pin,
            transform: [{ scale: pulse }],
          }}
        >
          <Svg width="100%" height="100%" viewBox={`${PIN_BOX.x} ${PIN_BOX.y} ${PIN_BOX.w} ${PIN_BOX.h}`}>
            <Path d={PIN_FULL_D} fill={WHITE} fillRule="evenodd" />
          </Svg>
        </Animated.View>
      </View>
    </Animated.View>
  );
}
