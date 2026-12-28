import { lastUpdatedColor } from '@/lib/status-colors';
import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

interface DriverHeroCardProps {
  name: string;
  avatarUrl?: string | null;
  vehicleLabel: string; // e.g. 'سطحة عادية'
  cityLabel: string; // e.g. 'ذي قار'
  verified: boolean;
  isAvailable: boolean;
  lastUpdatedText?: string; // e.g. 'آخر تحديث: قبل 4 ث'
  dark?: boolean;
  onToggleStatus: (nextAvailable: boolean) => void;
  updating?: boolean;
}

export function DriverHeroCard({
  name,
  avatarUrl,
  vehicleLabel,
  cityLabel,
  verified,
  isAvailable,
  lastUpdatedText,
  dark = false,
  onToggleStatus,
  updating = false,
}: DriverHeroCardProps) {
  const cardBg = dark ? '#1C2026' : '#FFFFFF';
  const chipBg = dark ? '#242931' : '#EEF1F5';
  const borderCol = dark ? 'rgba(255,255,255,0.08)' : '#E5E7EB';
  const textPrimary = dark ? '#F8FAFC' : '#111827';
  const textMuted = dark ? '#94A3B8' : '#64748B';
  const green = dark ? '#34D399' : '#059669';
  const greenBg = dark ? 'rgba(52,211,153,0.14)' : 'rgba(16,185,129,0.12)';
  const red = dark ? '#F87171' : '#DC2626';

  const stateColor = isAvailable ? green : red;
  const initial = (name || 'س').trim().charAt(0);

  return (
    <View style={[styles.card, { backgroundColor: cardBg, borderColor: borderCol }]}>
      <View style={[styles.avatarRing, { borderColor: stateColor }]}>
        {avatarUrl ? (
          <Image source={{ uri: avatarUrl }} style={styles.avatarImg} />
        ) : (
          <View style={styles.avatarFallback}>
            <Text style={styles.avatarInitial}>{initial}</Text>
          </View>
        )}
        <View
          style={[
            styles.statusDot,
            { backgroundColor: stateColor, borderColor: cardBg },
          ]}
        />
      </View>

      <View style={styles.nameRow}>
        <Text style={[styles.name, { color: textPrimary }]} numberOfLines={1}>
          {name}
        </Text>
        {verified && (
          <View style={[styles.verifiedBadge, { backgroundColor: greenBg }]}>
            <Text style={[styles.verifiedText, { color: green }]}>موثق ✓</Text>
          </View>
        )}
      </View>

      <Text style={[styles.submeta, { color: textMuted }]}>
        {`${vehicleLabel} · ${cityLabel}`}
      </Text>

      <View style={[styles.divider, { backgroundColor: borderCol }]} />

      <Text style={[styles.statusTitle, { color: textPrimary }]}>حالتك الآن</Text>

      <View style={styles.toggleRow}>
        <TouchableOpacity
          activeOpacity={0.85}
          disabled={updating}
          onPress={() => onToggleStatus(true)}
          style={[
            styles.toggleBtn,
            { backgroundColor: isAvailable ? green : chipBg },
          ]}
        >
          <Text
            style={[
              styles.toggleText,
              { color: isAvailable ? '#FFFFFF' : textMuted },
            ]}
          >
            متاح
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.85}
          disabled={updating}
          onPress={() => onToggleStatus(false)}
          style={[
            styles.toggleBtn,
            { backgroundColor: !isAvailable ? red : chipBg },
          ]}
        >
          <Text
            style={[
              styles.toggleText,
              { color: !isAvailable ? '#FFFFFF' : textMuted },
            ]}
          >
            مشغول
          </Text>
        </TouchableOpacity>
      </View>

      {!!lastUpdatedText && (
        <Text style={[styles.updatedText, { color: lastUpdatedColor(dark) }]}>
          {lastUpdatedText}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: 22,
    paddingTop: 20,
    paddingBottom: 16,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  avatarRing: {
    width: 82,
    height: 82,
    borderRadius: 41,
    borderWidth: 3,
    padding: 3,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  avatarImg: {
    width: '100%',
    height: '100%',
    borderRadius: 36,
  },
  avatarFallback: {
    width: '100%',
    height: '100%',
    borderRadius: 36,
    backgroundColor: '#232A34',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    color: '#FFC93C',
    fontSize: 28,
    fontFamily: 'Tajawal_700Bold',
    lineHeight: 38,
  },
  statusDot: {
    position: 'absolute',
    bottom: 2,
    left: 2,
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 3,
  },
  nameRow: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  name: {
    fontSize: 19,
    fontFamily: 'Tajawal_700Bold',
    lineHeight: 28,
  },
  verifiedBadge: {
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 2,
  },
  verifiedText: {
    fontSize: 11,
    fontFamily: 'Tajawal_700Bold',
    lineHeight: 16,
  },
  submeta: {
    fontSize: 12,
    fontFamily: 'Tajawal_500Medium',
    lineHeight: 18,
    marginTop: 2,
  },
  divider: {
    width: '100%',
    height: 1,
    marginTop: 14,
    marginBottom: 12,
  },
  statusTitle: {
    fontSize: 13.5,
    fontFamily: 'Tajawal_700Bold',
    lineHeight: 20,
    marginBottom: 8,
  },
  toggleRow: {
    width: '100%',
    flexDirection: 'row',
    gap: 8,
  },
  toggleBtn: {
    flex: 1,
    height: 42,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleText: {
    fontSize: 14,
    fontFamily: 'Tajawal_700Bold',
    lineHeight: 22,
  },
  updatedText: {
    fontSize: 11,
    fontFamily: 'Tajawal_500Medium',
    lineHeight: 16,
    marginTop: 8,
  },
});
