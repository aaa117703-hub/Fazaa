
import React, { useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

export type PlusFilter = 'all' | 'driver' | 'car';

export interface PlusProduct {
  id: string;
  type: 'driver' | 'car';
  title: string;
  subtitle: string;
  priceText: string;
  discountText: string;
  icon: 'tow_wire' | 'ratchet' | 'battery' | 'oil' | 'led' | 'pump';
}

interface SanadPlusScreenProps {
  topSlot?: React.ReactNode;
  dark?: boolean;
  points?: number;
  products?: PlusProduct[];
  onPressPlans: () => void;
  onPressBundle: () => void;
  onPressProduct: (product: PlusProduct) => void;
  onPressPartnerPerk?: () => void;
  onPressRestaurantPartner?: () => void;
}

const GOLD = '#FFC93C';
const INK = '#14171A';

const DEFAULT_PRODUCTS: PlusProduct[] = [
  {
    id: 'wire-10t',
    type: 'driver',
    title: 'واير سحب ثقيل 10 طن',
    subtitle: 'طول 5 متر · فولاذ مضفور',
    priceText: '28,000 د.ع',
    discountText: '-15% بلس',
    icon: 'tow_wire',
  },
  {
    id: 'ratchet-2',
    type: 'driver',
    title: 'أحزمة تثبيت راشيت (×2)',
    subtitle: 'شدّ قوي للسيارات على السطحة',
    priceText: '22,000 د.ع',
    discountText: '-15% بلس',
    icon: 'ratchet',
  },
  {
    id: 'battery-1',
    type: 'car',
    title: 'بطارية سيارة أصلية',
    subtitle: 'ضمان سنة مع توصيل وتركيب',
    priceText: '95,000 د.ع',
    discountText: '-10% بلس',
    icon: 'battery',
  },
  {
    id: 'oil-5w30',
    type: 'car',
    title: 'زيت محرك أصلي + فلتر',
    subtitle: '5W-30 تخليقي · 4 لتر',
    priceText: '38,000 د.ع',
    discountText: '-15% بلس',
    icon: 'oil',
  },
  {
    id: 'led-beacon',
    type: 'driver',
    title: 'لمبة تحذير LED صفراء',
    subtitle: 'مغناطيس قوي للسطحة ليلاً',
    priceText: '18,000 د.ع',
    discountText: '-15% بلس',
    icon: 'led',
  },
  {
    id: 'air-pump',
    type: 'car',
    title: 'منفاخ إطارات رقمي',
    subtitle: 'يعمل على ولاعة السيارة 12V',
    priceText: '24,000 د.ع',
    discountText: '-10% بلس',
    icon: 'pump',
  },
];

function ProductIcon({
  kind,
  color,
}: {
  kind: PlusProduct['icon'];
  color: string;
}) {
  switch (kind) {
    case 'tow_wire':
      return (
        <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
          <Path
            d="M4 16c4 0 4-8 8-8s4 8 8 8"
            stroke={color}
            strokeWidth={1.9}
            strokeLinecap="round"
          />
          <Circle cx={4} cy={16} r={1.8} fill={color} />
          <Circle cx={20} cy={16} r={1.8} fill={color} />
        </Svg>
      );
    case 'ratchet':
      return (
        <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
          <Rect x={4} y={6} width={16} height={12} rx={2} stroke={color} strokeWidth={1.8} />
          <Path d="M4 12h16M12 6v12" stroke={color} strokeWidth={1.8} />
        </Svg>
      );
    case 'battery':
      return (
        <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
          <Rect x={3} y={7} width={18} height={12} rx={2} stroke={color} strokeWidth={1.8} />
          <Path d="M7 7V5h3v2M14 7V5h3v2" stroke={color} strokeWidth={1.7} strokeLinecap="round" />
          <Path d="M12.5 10l-2 3.5h3l-2 3.5" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      );
    case 'oil':
      return (
        <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
          <Path
            d="M3.5 13.5l2.5-1.2h5.2l1.6 1.4 5.5-2.2 1.2 1.6-6.2 4.9H6l-2.5-4.5z"
            stroke={color}
            strokeWidth={1.8}
            strokeLinejoin="round"
          />
          <Path d="M8.5 9.5v2.8M6.8 9.5h3.4" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
        </Svg>
      );
    case 'led':
      return (
        <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
          <Path d="M12 3v2M4.9 6.9l1.4 1.4M19.1 6.9l-1.4 1.4" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
          <Path d="M7 17h10l-1-6a4 4 0 0 0-8 0l-1 6z" stroke={color} strokeWidth={1.8} />
          <Path d="M5 20h14" stroke={color} strokeWidth={1.9} strokeLinecap="round" />
        </Svg>
      );
    case 'pump':
      return (
        <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
          <Circle cx={12} cy={12} r={8} stroke={color} strokeWidth={1.8} />
          <Path d="M12 12l4-3" stroke={color} strokeWidth={1.9} strokeLinecap="round" />
          <Circle cx={12} cy={12} r={1.6} fill={color} />
        </Svg>
      );
  }
}

export function SanadPlusScreen({
  topSlot,
  dark = false,
  points = 0,
  products = DEFAULT_PRODUCTS,
  onPressPlans,
  onPressBundle,
  onPressProduct,
  onPressPartnerPerk,
  onPressRestaurantPartner,
}: SanadPlusScreenProps) {
  const [filter, setFilter] = useState<PlusFilter>('all');

  const bg = dark ? '#14171A' : '#F6F7F9';
  const cardBg = dark ? '#1C2026' : '#FFFFFF';
  const chipBg = dark ? '#242931' : '#EEF1F5';
  const borderCol = dark ? 'rgba(255,255,255,0.08)' : '#E5E7EB';
  const textPrimary = dark ? '#F8FAFC' : '#111827';
  const textMuted = dark ? '#94A3B8' : '#64748B';
  const green = dark ? '#34D399' : '#059669';
  const greenBg = dark ? 'rgba(52,211,153,0.14)' : 'rgba(16,185,129,0.12)';
  const goldTagText = dark ? GOLD : '#9A6B00';

  const visibleProducts = useMemo(
    () => (filter === 'all' ? products : products.filter((p) => p.type === filter)),
    [filter, products]
  );

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: bg }}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={[styles.brand, { color: textPrimary }]}>
            سند <Text style={{ color: GOLD }}>بلس</Text>
          </Text>
          <Text style={[styles.headerSub, { color: textMuted }]}>
            متجر غراض السيارات ومزايا المشتركين
          </Text>
        </View>
        <View style={[styles.pointsPill, { backgroundColor: cardBg }]}>
          <Text style={[styles.pointsText, { color: GOLD }]}>
            {`${points} نقطة`}
          </Text>
        </View>
      </View>

      {/* شريط البنرات الترويجية (اختياري) */}
      {topSlot}

      {/* Gold Subscription Hero */}
      <View style={styles.proCard}>
        <View style={styles.proTag}>
          <Text style={styles.proTagText}>لأهل الكرينات والزبائن</Text>
        </View>
        <Text style={styles.proTitle}>
          اشترك بسند بلس — واكسب أولوية وخصومات
        </Text>
        <View style={styles.perksWrap}>
          <Text style={styles.perkLine}>✓ تطلع أول سائق بالخريطة وقائمة العروض</Text>
          <Text style={styles.perkLine}>✓ شارة «مميز» ذهبية ترفع ثقة الزبائن</Text>
          <Text style={styles.perkLine}>✓ خصم 15% على كل الغراض والورش المتعاقدة</Text>
        </View>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={onPressPlans}
          style={styles.proBtn}
        >
          <Text style={styles.proBtnText}>اكتشف الباقات</Text>
        </TouchableOpacity>
      </View>

      {/* Emergency Bundle */}
      <TouchableOpacity
        activeOpacity={0.84}
        onPress={onPressBundle}
        style={[styles.bundleCard, { backgroundColor: cardBg, borderColor: borderCol }]}
      >
        <View style={styles.bundleIcon}>
          <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
            <Rect x={3} y={7} width={18} height={13} rx={2.5} stroke={GOLD} strokeWidth={1.9} />
            <Path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" stroke={GOLD} strokeWidth={1.9} />
            <Path d="M12 10.5v6M9 13.5h6" stroke={GOLD} strokeWidth={1.9} strokeLinecap="round" />
          </Svg>
        </View>
        <View style={styles.bundleInfo}>
          <Text style={[styles.bundleTitle, { color: textPrimary }]}>
            بكج الطوارئ الشامل للسيارة
          </Text>
          <Text style={[styles.bundleSub, { color: textMuted }]}>
            كابل اشتراك + منفاخ + مثلث + طفاية
          </Text>
          <View style={styles.bundlePriceRow}>
            <Text style={[styles.newPrice, { color: green }]}>35,000 د.ع</Text>
            <Text style={[styles.oldPrice, { color: textMuted }]}>45,000 د.ع</Text>
          </View>
        </View>
      </TouchableOpacity>

      {/* Filters */}
      <View style={styles.filtersRow}>
        {(
          [
            { key: 'all', label: 'الكل' },
            { key: 'driver', label: 'لأهل الكرينات' },
            { key: 'car', label: 'للزبون' },
          ] as { key: PlusFilter; label: string }[]
        ).map((item) => {
          const active = filter === item.key;
          return (
            <TouchableOpacity
              key={item.key}
              activeOpacity={0.82}
              onPress={() => setFilter(item.key)}
              style={[
                styles.filterChip,
                {
                  backgroundColor: active ? GOLD : cardBg,
                  borderColor: active ? GOLD : borderCol,
                },
              ]}
            >
              <Text
                style={[
                  styles.filterText,
                  { color: active ? INK : textMuted },
                ]}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* 2-Column Products Grid */}
      <View style={styles.grid}>
        {visibleProducts.map((product) => (
          <View
            key={product.id}
            style={[styles.productCard, { backgroundColor: cardBg, borderColor: borderCol }]}
          >
            <View style={styles.productTop}>
              <View style={[styles.productIconBox, { backgroundColor: chipBg }]}>
                <ProductIcon kind={product.icon} color={textPrimary} />
              </View>
              <View style={[styles.discBadge, { backgroundColor: greenBg }]}>
                <Text style={[styles.discText, { color: green }]}>
                  {product.discountText}
                </Text>
              </View>
            </View>

            <Text style={[styles.productTitle, { color: textPrimary }]} numberOfLines={2}>
              {product.title}
            </Text>
            <Text style={[styles.productSub, { color: textMuted }]} numberOfLines={2}>
              {product.subtitle}
            </Text>

            <View style={[styles.productBot, { borderTopColor: borderCol }]}>
              <Text style={[styles.productPrice, { color: textPrimary }]}>
                {product.priceText}
              </Text>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => onPressProduct(product)}
                style={styles.addBtn}
              >
                <Text style={styles.addBtnText}>+</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </View>

      {/* Partner Workshop Perk */}
      <TouchableOpacity
        activeOpacity={0.82}
        onPress={onPressPartnerPerk}
        style={[styles.partnerCard, { backgroundColor: cardBg }]}
      >
        <View style={styles.partnerInfo}>
          <Text style={[styles.partnerTitle, { color: textPrimary }]}>
            عرض شريك: مركز النخيل للدهون
          </Text>
          <Text style={[styles.partnerSub, { color: textMuted }]}>
            خصم خاص لمشتركي سند بلس عند تبديل الدهن
          </Text>
        </View>
        <View style={styles.partnerTag}>
          <Text style={[styles.partnerTagText, { color: goldTagText }]}>-15%</Text>
        </View>
      </TouchableOpacity>

      {/* مطاعم واستراحات الطريق */}
      <View style={[styles.restSection, { backgroundColor: cardBg, borderColor: 'rgba(255,201,60,0.4)' }]}>
        <Text style={[styles.restSectionTitle, { color: textPrimary }]}>مطاعم واستراحات الطريق</Text>
        <Text style={[styles.restSectionSub, { color: textMuted }]}>
          خصومات خاصة لأهل الكرينات على السريع الدولي — أظهر بطاقة سند بلس عند الدفع.
        </Text>
        <View style={[styles.restRow, { backgroundColor: dark ? '#242931' : '#EEF1F5' }]}>
          <View style={styles.restInfo}>
            <Text style={[styles.restName, { color: textPrimary }]}>استراحة ومطعم السريع الدولي</Text>
            <Text style={[styles.restMeta, { color: textMuted }]}>طريق الناصرية ↔ بغداد · خصم يصل إلى 20% لأعضاء بلس</Text>
          </View>
        </View>
        <TouchableOpacity activeOpacity={0.85} onPress={onPressRestaurantPartner} style={styles.restCta}>
          <Text style={styles.restCtaText}>سجّل مطعمك كشريك</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  restSection: { borderRadius: 18, borderWidth: 1, padding: 15, gap: 10 },
  restSectionTitle: { fontFamily: 'Cairo_700Bold', fontSize: 15, textAlign: 'right' },
  restSectionSub: { fontFamily: 'Cairo_400Regular', fontSize: 12, lineHeight: 19, textAlign: 'right' },
  restRow: { borderRadius: 14, padding: 12, flexDirection: 'row-reverse' },
  restInfo: { flex: 1, alignItems: 'flex-end', gap: 3 },
  restName: { fontFamily: 'Cairo_700Bold', fontSize: 13.5, lineHeight: 20, textAlign: 'right' },
  restMeta: { fontFamily: 'Cairo_400Regular', fontSize: 11.5, lineHeight: 18, textAlign: 'right' },
  restCta: { backgroundColor: '#FFC93C', borderRadius: 14, paddingVertical: 12, alignItems: 'center' },
  restCtaText: { fontFamily: 'Cairo_700Bold', fontSize: 13, color: '#14171A' },
  content: {
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 110,
    gap: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brand: {
    fontSize: 22,
    fontFamily: 'Cairo_700Bold',
    lineHeight: 30,
  },
  headerSub: {
    fontSize: 11.5,
    fontFamily: 'Cairo_500Medium',
    lineHeight: 17,
  },
  pointsPill: {
    borderWidth: 1,
    borderColor: 'rgba(255,201,60,0.4)',
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 4,
  },
  pointsText: {
    fontSize: 11.5,
    fontFamily: 'Cairo_700Bold',
    lineHeight: 17,
  },
  proCard: {
    backgroundColor: GOLD,
    borderRadius: 20,
    padding: 15,
    gap: 8,
  },
  proTag: {
    alignSelf: 'flex-start',
    backgroundColor: INK,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 2,
  },
  proTagText: {
    color: GOLD,
    fontSize: 10.5,
    fontFamily: 'Cairo_700Bold',
    lineHeight: 16,
  },
  proTitle: {
    color: INK,
    fontSize: 16.5,
    fontFamily: 'Cairo_700Bold',
    lineHeight: 24,
  },
  perksWrap: {
    gap: 2,
  },
  perkLine: {
    color: 'rgba(20,23,26,0.88)',
    fontSize: 11.5,
    fontFamily: 'Cairo_600SemiBold',
    lineHeight: 18,
  },
  proBtn: {
    alignSelf: 'flex-start',
    marginTop: 2,
    backgroundColor: INK,
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 7,
  },
  proBtnText: {
    color: GOLD,
    fontSize: 12.5,
    fontFamily: 'Cairo_700Bold',
    lineHeight: 19,
  },
  bundleCard: {
    borderWidth: 1,
    borderRadius: 17,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  bundleIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: 'rgba(255,201,60,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bundleInfo: {
    flex: 1,
    minWidth: 0,
  },
  bundleTitle: {
    fontSize: 13.5,
    fontFamily: 'Cairo_700Bold',
    lineHeight: 20,
  },
  bundleSub: {
    fontSize: 11,
    fontFamily: 'Cairo_500Medium',
    lineHeight: 16,
  },
  bundlePriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 3,
  },
  newPrice: {
    fontSize: 13,
    fontFamily: 'Cairo_700Bold',
    lineHeight: 19,
  },
  oldPrice: {
    fontSize: 11,
    fontFamily: 'Cairo_500Medium',
    lineHeight: 16,
    textDecorationLine: 'line-through',
  },
  filtersRow: {
    flexDirection: 'row',
    gap: 7,
  },
  filterChip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  filterText: {
    fontSize: 12,
    fontFamily: 'Cairo_700Bold',
    lineHeight: 18,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
  },
  productCard: {
    width: '48.6%',
    borderWidth: 1,
    borderRadius: 16,
    padding: 11,
    gap: 6,
  },
  productTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  productIconBox: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  discBadge: {
    borderRadius: 999,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  discText: {
    fontSize: 9.5,
    fontFamily: 'Cairo_700Bold',
    lineHeight: 14,
  },
  productTitle: {
    fontSize: 12.5,
    fontFamily: 'Cairo_700Bold',
    lineHeight: 18,
  },
  productSub: {
    fontSize: 10.5,
    fontFamily: 'Cairo_500Medium',
    lineHeight: 15,
  },
  productBot: {
    marginTop: 'auto',
    paddingTop: 7,
    borderTopWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  productPrice: {
    fontSize: 12.5,
    fontFamily: 'Cairo_700Bold',
    lineHeight: 18,
  },
  addBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: GOLD,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtnText: {
    color: INK,
    fontSize: 16,
    fontFamily: 'Cairo_700Bold',
    lineHeight: 20,
  },
  partnerCard: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: 'rgba(255,201,60,0.45)',
    borderRadius: 16,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  partnerInfo: {
    flex: 1,
  },
  partnerTitle: {
    fontSize: 12.5,
    fontFamily: 'Cairo_700Bold',
    lineHeight: 18,
  },
  partnerSub: {
    fontSize: 11,
    fontFamily: 'Cairo_500Medium',
    lineHeight: 16,
  },
  partnerTag: {
    backgroundColor: 'rgba(255,201,60,0.16)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  partnerTagText: {
    fontSize: 11,
    fontFamily: 'Cairo_700Bold',
    lineHeight: 16,
  },
});

