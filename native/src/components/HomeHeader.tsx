import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Path, Circle } from 'react-native-svg';

interface HomeHeaderProps {
  isDark: boolean;
  isDriver: boolean;
  /** للزبون: عدد الكرينات المتاحة حوله */
  nearbyCranesCount?: number | null;
  /** للزبون: عدد الكرينات المشغولة القريبة (تظهر إذا ما في متاح) */
  nearbyBusyCount?: number | null;
  /** للزبون: اسم المحافظة احتياطاً إذا ماكو عدد */
  cityName?: string | null;
  onPressCustomerChip?: () => void;
  /** للسائق: حالة التوفر */
  driverAvailable?: boolean;
  driverToggling?: boolean;
  onToggleDriverStatus?: () => void;
}

export function HomeHeader({
  isDark,
  isDriver,
  nearbyCranesCount,
  nearbyBusyCount,
  cityName,
  onPressCustomerChip,
  driverAvailable = true,
  driverToggling = false,
  onToggleDriverStatus,
}: HomeHeaderProps) {
  const pulseScale = useRef(new Animated.Value(1)).current;
  const pulseOpacity = useRef(new Animated.Value(0.75)).current;

  const availN = typeof nearbyCranesCount === 'number' ? nearbyCranesCount : 0;
  const busyN = typeof nearbyBusyCount === 'number' ? nearbyBusyCount : 0;
  const hasAvail = availN > 0;
  const showCranesChip = !isDriver && (hasAvail || busyN > 0);

  useEffect(() => {
    if (!showCranesChip) return;
    const loop = Animated.loop(
      Animated.parallel([
        Animated.timing(pulseScale, {
          toValue: 2.0,
          duration: 1500,
          useNativeDriver: true,
        }),
        Animated.timing(pulseOpacity, {
          toValue: 0,
          duration: 1500,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [showCranesChip, pulseScale, pulseOpacity]);

  const colors = isDark
    ? {
        bg: '#14171A',
        border: 'rgba(255,255,255,0.08)',
        firstWord: '#F8FAFC',
        secondWord: '#FFC93C',
        chipBg: '#22272F',
        chipText: '#F8FAFC',
        greenText: '#34D399',
        amberText: '#FBBF24',
        redText: '#F87171',
        pinColor: '#FFC93C',
      }
    : {
        bg: '#F6F7F9',
        border: '#E5E7EB',
        firstWord: '#111827',
        secondWord: '#D99B00',
        chipBg: '#EEF1F5',
        chipText: '#111827',
        greenText: '#059669',
        amberText: '#B45309',
        redText: '#DC2626',
        pinColor: '#D99B00',
      };

  // المتاحة فقط تنحسب باللون الأخضر؛ إذا كلهم مشغولين نعرض عدد المشغولين بلون برتقالي
  const craneLabel = hasAvail
    ? availN === 1
      ? 'كرين متاح الآن'
      : availN === 2
      ? 'كرينين متاحين قريبين'
      : availN <= 10
      ? `${availN} كرينات متاحة قريبة`
      : `${availN} كرين متاح قريب`
    : busyN === 1
    ? '1 مشغول · لا متاح'
    : `${busyN} مشغولين · لا متاح`;

  return (
    <View
      style={[
        styles.header,
        { backgroundColor: colors.bg, borderBottomColor: colors.border },
      ]}
    >
      {/* يمين (RTL start): كلمة «سند جايك» بلونين ومرتبة دائماً بدون عكس */}
      <View style={styles.wordmark}>
        <Text style={[styles.wordmarkText, { color: colors.secondWord }]}>
          جايك
        </Text>
        <Text style={[styles.wordmarkText, { color: colors.firstWord }]}>
          سند
        </Text>
      </View>

      {/* وسط فاضي تماماً للراحة البصرية */}
      <View style={styles.spacer} />

      {/* يسار (RTL end): شريحة واحدة نظيفة حسب الدور */}
      {isDriver ? (
        <Pressable
          onPress={onToggleDriverStatus}
          disabled={driverToggling}
          style={[
            styles.statusPill,
            driverAvailable ? styles.statusOnline : styles.statusBusy,
            driverToggling && { opacity: 0.6 },
          ]}
        >
          <View
            style={[
              styles.solidDot,
              { backgroundColor: driverAvailable ? '#10B981' : '#EF4444' },
            ]}
          />
          <Text
            style={[
              styles.statusText,
              { color: driverAvailable ? colors.greenText : colors.redText },
            ]}
          >
            {driverAvailable ? 'متاح' : 'مشغول'}
          </Text>
        </Pressable>
      ) : showCranesChip ? (
        <Pressable
          onPress={onPressCustomerChip}
          style={[styles.liveChip, styles.cranesChip]}
        >
          <View style={styles.pulseWrap}>
            <Animated.View
              style={[
                styles.pulseRing,
                {
                  opacity: pulseOpacity,
                  transform: [{ scale: pulseScale }],
                },
              ]}
            />
            <View style={styles.pulseCore} />
          </View>
          <Text style={[styles.chipText, { color: hasAvail ? colors.greenText : colors.amberText }]}>
            {craneLabel}
          </Text>
        </Pressable>
      ) : (
        <Pressable
          onPress={onPressCustomerChip}
          style={[
            styles.liveChip,
            { backgroundColor: colors.chipBg, borderColor: colors.border },
          ]}
        >
          <Svg width={13} height={13} viewBox="0 0 24 24" fill="none">
            <Path
              d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"
              stroke={colors.pinColor}
              strokeWidth={2.2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Circle
              cx="12"
              cy="10"
              r="3"
              stroke={colors.pinColor}
              strokeWidth={2.2}
            />
          </Svg>
          <Text style={[styles.chipText, { color: colors.chipText }]}>
            {cityName || 'الناصرية'}
          </Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    minHeight: 58,
    paddingHorizontal: 16,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
  },
  wordmark: {
    direction: 'ltr',
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
    gap: 5,
  },
  wordmarkText: {
    fontFamily: 'Tajawal_700Bold',
    fontSize: 22,
    lineHeight: 34,
    flexShrink: 0,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  spacer: {
    flex: 1,
  },
  liveChip: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 7,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  cranesChip: {
    backgroundColor: 'rgba(16,185,129,0.13)',
    borderColor: 'rgba(16,185,129,0.36)',
    maxWidth: '56%',
    flexShrink: 1,
  },
  chipText: {
    fontFamily: 'Tajawal_700Bold',
    fontSize: 12,
    lineHeight: 18,
    paddingHorizontal: 4,
    flexShrink: 1,
  },
  pulseWrap: {
    width: 10,
    height: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulseRing: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#10B981',
  },
  pulseCore: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#10B981',
  },
  statusPill: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 7,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 6,
  },
  statusOnline: {
    backgroundColor: 'rgba(16,185,129,0.15)',
    borderColor: 'rgba(16,185,129,0.42)',
  },
  statusBusy: {
    backgroundColor: 'rgba(239,68,68,0.14)',
    borderColor: 'rgba(239,68,68,0.42)',
  },
  solidDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    fontFamily: 'Tajawal_700Bold',
    fontSize: 12.5,
  },
});
