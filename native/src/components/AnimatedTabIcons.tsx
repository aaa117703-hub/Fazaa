import React, { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedRect = Animated.createAnimatedComponent(Rect);
const GOLD = '#FFC93C';
const INK = '#14171A';
const MUTED = '#64748B';
const REPLAY_MS = 5000;

interface TabIconProps {
  active: boolean;
  size?: number;
  activeColor?: string;
  inactiveColor?: string;
}

function useReplayTrigger(active: boolean, play: () => void) {
  useEffect(() => {
    if (!active) return;
    play();
    const id = setInterval(play, REPLAY_MS);
    return () => clearInterval(id);
  }, [active]);
}

export function HomeTabIcon({
  active,
  size = 22,
  activeColor = GOLD,
  inactiveColor = MUTED,
}: TabIconProps) {
  const lift = useRef(new Animated.Value(0)).current;
  const doorProgress = useRef(new Animated.Value(1)).current;
  const color = active ? activeColor : inactiveColor;

  useReplayTrigger(active, () => {
    lift.setValue(0);
    doorProgress.setValue(0.3);
    Animated.parallel([
      Animated.sequence([
        Animated.timing(lift, {
          toValue: -3.5,
          duration: 220,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.spring(lift, {
          toValue: 0,
          friction: 5,
          tension: 120,
          useNativeDriver: true,
        }),
      ]),
      Animated.timing(doorProgress, {
        toValue: 1,
        duration: 420,
        easing: Easing.out(Easing.quad),
        useNativeDriver: false,
      }),
    ]).start();
  });

  // الباب يكبر عمودياً من الأسفل عبر خصائص SVG نفسها (بدون Animated.View داخل Svg)
  const doorY = doorProgress.interpolate({ inputRange: [0, 1], outputRange: [20.5, 13.5] });
  const doorH = doorProgress.interpolate({ inputRange: [0, 1], outputRange: [0, 7] });

  return (
    <Animated.View style={{ transform: [{ translateY: lift }] }}>
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Path
          d="M3 10.5L12 3l9 7.5"
          stroke={color}
          strokeWidth={1.9}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d="M5 10v9.5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V10"
          stroke={color}
          strokeWidth={1.9}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <AnimatedRect
          x={9.5}
          y={doorY}
          width={5}
          height={doorH}
          rx={1}
          stroke={color}
          strokeWidth={1.6}
          fill={active ? GOLD : 'none'}
        />
      </Svg>
    </Animated.View>
  );
}

export function OrdersTabIcon({
  active,
  size = 22,
  activeColor = GOLD,
  inactiveColor = MUTED,
}: TabIconProps) {
  const tilt = useRef(new Animated.Value(0)).current;
  const lineAnim = useRef(new Animated.Value(1)).current;
  const color = active ? activeColor : inactiveColor;

  useReplayTrigger(active, () => {
    tilt.setValue(0);
    lineAnim.setValue(0);
    Animated.parallel([
      Animated.sequence([
        Animated.timing(tilt, { toValue: -1, duration: 150, useNativeDriver: true }),
        Animated.timing(tilt, { toValue: 0.5, duration: 150, useNativeDriver: true }),
        Animated.timing(tilt, { toValue: 0, duration: 160, useNativeDriver: true }),
      ]),
      Animated.timing(lineAnim, {
        toValue: 1,
        duration: 480,
        easing: Easing.out(Easing.ease),
        useNativeDriver: false,
      }),
    ]).start();
  });

  const rotate = tilt.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ['-7deg', '0deg', '7deg'],
  });
  const dashOffset = lineAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [8, 0],
  });

  return (
    <Animated.View style={{ transform: [{ rotate }] }}>
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Rect x={5} y={3.5} width={14} height={17} rx={2.5} stroke={color} strokeWidth={1.85} />
        <AnimatedPath
          d="M8.5 8.5h7"
          stroke={color}
          strokeWidth={1.85}
          strokeLinecap="round"
          strokeDasharray="8"
          strokeDashoffset={dashOffset}
        />
        <AnimatedPath
          d="M8.5 12.5h7"
          stroke={color}
          strokeWidth={1.85}
          strokeLinecap="round"
          strokeDasharray="8"
          strokeDashoffset={dashOffset}
        />
        <AnimatedPath
          d="M8.5 16.5h4.5"
          stroke={color}
          strokeWidth={1.85}
          strokeLinecap="round"
          strokeDasharray="8"
          strokeDashoffset={dashOffset}
        />
      </Svg>
    </Animated.View>
  );
}

export function DriverRoadPinIcon({ active, size = 34 }: { active: boolean; size?: number }) {
  const draw = useRef(new Animated.Value(1)).current;
  const dotScale = useRef(new Animated.Value(1)).current;

  useReplayTrigger(active, () => {
    draw.setValue(0);
    dotScale.setValue(0.2);
    Animated.parallel([
      Animated.timing(draw, {
        toValue: 1,
        duration: 1000,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
      Animated.sequence([
        Animated.delay(650),
        Animated.spring(dotScale, {
          toValue: 1,
          friction: 5,
          tension: 140,
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  });

  const roadOffset = draw.interpolate({
    inputRange: [0, 1],
    outputRange: [98, 0],
  });
  const dashOffset = draw.interpolate({
    inputRange: [0, 1],
    outputRange: [26, 0],
  });

  const pinPath =
    'M24 39 L13.5 27.2 C9.5 22.5 10 15.2 14.8 11.2 C19.8 7 27.6 7.4 32.1 12.4 C35.8 16.5 36.2 22.8 32.8 27.2 L24 39';

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
        <AnimatedPath
          d={pinPath}
          stroke={INK}
          strokeWidth={6.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="98"
          strokeDashoffset={roadOffset}
        />
        <AnimatedPath
          d={pinPath}
          stroke={GOLD}
          strokeWidth={1.9}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="4 4.5"
          strokeDashoffset={dashOffset}
        />
        <Circle cx={24} cy={20} r={3.4} fill={INK} />
      </Svg>
    </View>
  );
}

export function ServicesTabIcon({
  active,
  size = 22,
  activeColor = GOLD,
  inactiveColor = MUTED,
}: TabIconProps) {
  const spin = useRef(new Animated.Value(0)).current;
  const spread = useRef(new Animated.Value(0)).current;
  const color = active ? activeColor : inactiveColor;

  useReplayTrigger(active, () => {
    spin.setValue(0);
    spread.setValue(0);
    Animated.parallel([
      Animated.timing(spin, {
        toValue: 1,
        duration: 820,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.timing(spread, {
          toValue: 1.18,
          duration: 360,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.spring(spread, {
          toValue: 1,
          friction: 5,
          tension: 110,
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  });

  const rotate = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '90deg'],
  });
  const scale = spread.interpolate({
    inputRange: [0, 1, 1.18],
    outputRange: [1, 1, 1.18],
  });

  return (
    <Animated.View style={{ transform: [{ rotate }, { scale }] }}>
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <G stroke={color} strokeWidth={1.85} strokeLinejoin="round">
          <Rect x={4} y={4} width={6.5} height={6.5} rx={1.6} />
          <Rect x={13.5} y={4} width={6.5} height={6.5} rx={1.6} />
          <Rect x={4} y={13.5} width={6.5} height={6.5} rx={1.6} />
          <Rect x={13.5} y={13.5} width={6.5} height={6.5} rx={1.6} />
        </G>
      </Svg>
    </Animated.View>
  );
}

export function SettingsTabIcon({
  active,
  size = 22,
  activeColor = GOLD,
  inactiveColor = MUTED,
}: TabIconProps) {
  const spin = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(1)).current;
  const color = active ? activeColor : inactiveColor;

  useReplayTrigger(active, () => {
    spin.setValue(0);
    scale.setValue(1);
    Animated.parallel([
      Animated.timing(spin, {
        toValue: 1,
        duration: 850,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.timing(scale, { toValue: 1.12, duration: 300, useNativeDriver: true }),
        Animated.timing(scale, { toValue: 1, duration: 400, useNativeDriver: true }),
      ]),
    ]).start();
  });

  const rotate = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });

  return (
    <Animated.View style={{ transform: [{ rotate }, { scale }] }}>
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Circle cx={12} cy={12} r={3} stroke={color} strokeWidth={1.85} />
        <Path
          d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"
          stroke={color}
          strokeWidth={1.85}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </Animated.View>
  );
}
