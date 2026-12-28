import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { MapPinIcon } from './icons-min';
import { arabicText } from '../theme/fonts';

type Props = {
  isDark: boolean;
  locationLabel?: string | null;
  loading?: boolean;
  onEditPress: () => void;
};

export function AutoLocationCard({ isDark, locationLabel, loading, onEditPress }: Props) {
  const cardBg = isDark ? '#1C2026' : '#FFFFFF';
  const borderColor = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.08)';
  const titleColor = isDark ? '#F8FAFC' : '#111827';
  const subColor = isDark ? '#94A3B8' : '#64748B';

  return (
    <View style={[styles.card, { backgroundColor: cardBg, borderColor }]}>
      <View style={styles.row}>
        <View style={styles.iconCircle}>
          <MapPinIcon size={18} color="#10B981" />
        </View>
        <View style={styles.info}>
          <Text textBreakStrategy="simple" style={arabicText(14, 'bold', { color: titleColor, textAlign: 'right' })}>
            {loading ? 'جاري تحديد موقعك تلقائياً…' : 'تم تحديد موقعك تلقائياً ✓'}
          </Text>
          {locationLabel ? (
            <Text textBreakStrategy="simple" style={arabicText(12, 'medium', { color: subColor, textAlign: 'right' })}>
              {locationLabel}
            </Text>
          ) : null}
        </View>
        <Pressable onPress={onEditPress} style={[styles.editBtn, { borderColor }]}>
          <Text textBreakStrategy="simple" style={arabicText(12, 'bold', { color: isDark ? '#FFC93C' : '#B77900', paddingHorizontal: 4 })}>
            تعديل الموقع
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 16, padding: 12 },
  row: { flexDirection: 'row-reverse', alignItems: 'center', gap: 10 },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 999,
    backgroundColor: 'rgba(16,185,129,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  info: { flex: 1, gap: 2 },
  editBtn: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
    flexShrink: 0,
  },
});
