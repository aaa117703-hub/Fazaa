import React from 'react';
import { Image, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export type OrderCardStatus = 'completed' | 'cancelled' | 'active';

interface OrderHistoryCardProps {
  name: string;
  avatarUrl?: string | null;
  serviceLabel: string;
  timeAgoLabel: string; // e.g. 'قبل 4 أيام'
  orderNumber: string | number;
  priceLabel: string; // e.g. 'السعر المتفق' or 'السعر المعروض'
  priceText: string; // e.g. '250,000 د.ع'
  status: OrderCardStatus;
  statusText: string; // 'مكتمل' / 'ملغي' / 'نشط'
  dark?: boolean;
  onPress: () => void;
  onPressAvatar?: () => void; // فتح ملف الشخص (اختياري)
}

const AVATAR_BG = ['#2563EB', '#059669', '#64748B', '#D97706', '#0EA5E9'];

function getAvatarBg(name: string): string {
  const code = name ? name.charCodeAt(0) : 0;
  return AVATAR_BG[code % AVATAR_BG.length];
}

export function OrderHistoryCard({
  name,
  avatarUrl,
  serviceLabel,
  timeAgoLabel,
  orderNumber,
  priceLabel,
  priceText,
  status,
  statusText,
  dark = false,
  onPress,
  onPressAvatar,
}: OrderHistoryCardProps) {
  const isCancelled = status === 'cancelled';
  const isCompleted = status === 'completed';

  const cardBg = dark ? '#1C2026' : '#FFFFFF';
  const borderCol = dark ? 'rgba(255,255,255,0.08)' : '#E5E7EB';
  const textPrimary = dark ? '#F8FAFC' : '#111827';
  const textMuted = dark ? '#94A3B8' : '#64748B';
  const green = dark ? '#34D399' : '#10B981';
  const greenBg = dark ? 'rgba(52,211,153,0.14)' : 'rgba(16,185,129,0.12)';
  const red = dark ? '#F87171' : '#EF4444';
  const redBg = dark ? 'rgba(248,113,113,0.14)' : 'rgba(239,68,68,0.10)';
  const goldBg = 'rgba(255,201,60,0.18)';
  const goldText = dark ? '#FFC93C' : '#9A6B00';

  const badgeBg = isCompleted ? greenBg : isCancelled ? redBg : goldBg;
  const badgeColor = isCompleted ? green : isCancelled ? red : goldText;
  const initial = (name || '؟').trim().charAt(0);

  const avatar = avatarUrl ? (
    <Image source={{ uri: avatarUrl }} style={styles.avatar} />
  ) : (
    <View style={[styles.avatar, { backgroundColor: getAvatarBg(name) }]}>
      <Text style={styles.avatarText}>{initial}</Text>
    </View>
  );

  return (
    <TouchableOpacity
      activeOpacity={0.82}
      onPress={onPress}
      style={[styles.card, { backgroundColor: cardBg, borderColor: borderCol }]}
    >
      {onPressAvatar ? (
        <Pressable onPress={onPressAvatar} accessibilityRole="button" accessibilityLabel={'ملف ' + name}>
          {avatar}
        </Pressable>
      ) : (
        avatar
      )}

      <View style={styles.info}>
        <View style={styles.rowTop}>
          <Text style={[styles.name, { color: textPrimary }]} numberOfLines={1}>
            {name}
          </Text>
          <View style={[styles.badge, { backgroundColor: badgeBg }]}>
            <Text style={[styles.badgeText, { color: badgeColor }]}>{statusText}</Text>
          </View>
        </View>

        <Text style={[styles.subtitle, { color: textMuted }]} numberOfLines={1}>
          <Text style={{ color: goldText, fontFamily: 'Tajawal_700Bold' }}>{'#' + orderNumber}</Text>
          {` · ${serviceLabel} · ${timeAgoLabel}`}
        </Text>

        <View style={[styles.rowBottom, { borderTopColor: borderCol }]}>
          <Text style={[styles.priceLabel, { color: textMuted }]}>{priceLabel}</Text>
          <Text
            style={[
              styles.price,
              {
                color: isCancelled ? textMuted : green,
                textDecorationLine: isCancelled ? 'line-through' : 'none',
              },
            ]}
          >
            {priceText}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 18,
    padding: 12,
    gap: 12,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontFamily: 'Tajawal_700Bold',
  },
  info: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  rowTop: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  name: {
    flex: 1,
    fontSize: 15,
    fontFamily: 'Tajawal_700Bold',
    lineHeight: 22,
    textAlign: 'right',
  },
  badge: {
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  badgeText: {
    fontSize: 11,
    fontFamily: 'Tajawal_700Bold',
    lineHeight: 16,
  },
  subtitle: {
    fontSize: 11.5,
    fontFamily: 'Tajawal_500Medium',
    lineHeight: 17,
    textAlign: 'right',
  },
  rowBottom: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingTop: 6,
    marginTop: 2,
  },
  priceLabel: {
    fontSize: 11,
    fontFamily: 'Tajawal_500Medium',
    lineHeight: 16,
  },
  price: {
    fontSize: 13,
    fontFamily: 'Tajawal_700Bold',
    lineHeight: 19,
  },
});
