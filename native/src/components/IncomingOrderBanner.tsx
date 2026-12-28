import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

export interface IncomingOrderToast {
  id: string | number;
  orderNumber: string | number;
  customerName: string;
  customerAvatarUrl?: string | null;
  areaLabel?: string;
  distanceLabel?: string;
  isPlusPriority?: boolean;
}

interface IncomingOrderBannerProps {
  order: IncomingOrderToast | null;
  onPressView: (order: IncomingOrderToast) => void;
  onDismiss: () => void;
  topOffset?: number;
  durationMs?: number;
}

const GOLD = '#FFC93C';
const INK_ON_GOLD = '#14171A';

export function IncomingOrderBanner({
  order,
  onPressView,
  onDismiss,
  topOffset = 52,
  durationMs = 6000,
}: IncomingOrderBannerProps) {
  const translateY = useRef(new Animated.Value(-160)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const progress = useRef(new Animated.Value(1)).current;
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }

    if (!order) {
      Animated.parallel([
        Animated.timing(translateY, {
          toValue: -160,
          duration: 220,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0,
          duration: 180,
          useNativeDriver: true,
        }),
      ]).start();
      return;
    }

    progress.setValue(1);
    Animated.parallel([
      Animated.spring(translateY, {
        toValue: 0,
        damping: 18,
        stiffness: 180,
        mass: 0.85,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();

    Animated.timing(progress, {
      toValue: 0,
      duration: durationMs,
      useNativeDriver: true,
    }).start();

    hideTimerRef.current = setTimeout(() => {
      onDismiss();
    }, durationMs);

    return () => {
      if (hideTimerRef.current) {
        clearTimeout(hideTimerRef.current);
      }
    };
  }, [order, durationMs, onDismiss, opacity, progress, translateY]);

  if (!order) return null;

  const initial = (order.customerName || 'ز').trim().charAt(0);
  const subParts = [
    `#${order.orderNumber}`,
    'سحب سيارة',
    order.distanceLabel ? `يبعد ${order.distanceLabel}` : null,
    order.areaLabel || null,
  ].filter(Boolean);

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.wrapper,
        {
          top: topOffset,
          opacity,
          transform: [{ translateY }],
        },
      ]}
    >
      <View style={styles.card}>
        <View style={styles.mainRow}>
          <View style={styles.avatar}>
            {order.customerAvatarUrl ? (
              <Image
                source={{ uri: order.customerAvatarUrl }}
                style={styles.avatarImg}
              />
            ) : (
              <Text style={styles.avatarText}>{initial}</Text>
            )}
          </View>

          <View style={styles.infoCol}>
            <View style={styles.titleRow}>
              <Text style={styles.title} numberOfLines={1}>
                طلب سحب جديد من {order.customerName}
              </Text>
              {order.isPlusPriority && (
                <View style={styles.plusTag}>
                  <Text style={styles.plusTagText}>بلس</Text>
                </View>
              )}
            </View>
            <Text style={styles.subtitle} numberOfLines={1}>
              {subParts.join(' · ')}
            </Text>
          </View>

          <View style={styles.actions}>
            <Pressable
              onPress={() => onPressView(order)}
              style={styles.openBtn}
            >
              <Text style={styles.openBtnText}>عرض الطلب</Text>
            </Pressable>
            <Pressable onPress={onDismiss} style={styles.closeBtn} hitSlop={8}>
              <Text style={styles.closeBtnText}>×</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.track}>
          <Animated.View
            style={[
              styles.fill,
              { transform: [{ scaleX: progress }] },
            ]}
          />
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 12,
    right: 12,
    zIndex: 999,
  },
  card: {
    backgroundColor: 'rgba(24,28,34,0.97)',
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: 'rgba(255,201,60,0.65)',
    paddingHorizontal: 12,
    paddingTop: 11,
    paddingBottom: 9,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.4,
    shadowRadius: 18,
    elevation: 12,
  },
  mainRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 10,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 2,
    borderColor: GOLD,
    backgroundColor: '#262B33',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  avatarText: {
    fontFamily: 'Tajawal_700Bold',
    fontSize: 17,
    color: GOLD,
  },
  infoCol: {
    flex: 1,
    alignItems: 'flex-end',
  },
  titleRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 6,
  },
  title: {
    fontFamily: 'Tajawal_700Bold',
    fontSize: 13.5,
    color: '#FFFFFF',
    textAlign: 'right',
  },
  plusTag: {
    backgroundColor: 'rgba(255,201,60,0.18)',
    borderColor: 'rgba(255,201,60,0.45)',
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  plusTagText: {
    fontFamily: 'Tajawal_700Bold',
    fontSize: 9.5,
    color: GOLD,
  },
  subtitle: {
    fontFamily: 'Tajawal_400Regular',
    fontSize: 11,
    color: '#CBD5E1',
    textAlign: 'right',
    marginTop: 2,
  },
  actions: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 6,
  },
  openBtn: {
    backgroundColor: GOLD,
    borderRadius: 11,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  openBtnText: {
    fontFamily: 'Tajawal_700Bold',
    fontSize: 11.5,
    color: INK_ON_GOLD,
  },
  closeBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    color: '#CBD5E1',
    fontSize: 16,
    lineHeight: 18,
  },
  track: {
    height: 3.5,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.1)',
    overflow: 'hidden',
    marginTop: 9,
  },
  fill: {
    height: '100%',
    backgroundColor: GOLD,
  },
});
