import React, { useEffect, useRef, useState } from 'react';
import {
  Dimensions,
  ImageBackground,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ImageSourcePropType,
} from 'react-native';

export type BannerActionKey = 'plus_plans' | 'request_tow' | 'store' | 'partner_wa' | 'restaurant_partner';

export interface PromoBannerItem {
  id: string;
  tag: string;
  title: string;
  subtitle: string;
  cta: string;
  action: BannerActionKey;
  image?: ImageSourcePropType;
}

interface PromoBannerCarouselProps {
  items: PromoBannerItem[];
  onPressAction: (action: BannerActionKey, item: PromoBannerItem) => void;
  autoPlayMs?: number;
  isDark?: boolean;
}

const GOLD = '#FFC93C';
const INK_ON_GOLD = '#14171A';
const SCREEN_W = Dimensions.get('window').width;
const CARD_GAP = 10;
const SIDE_PAD = 16;
const CARD_W = Math.round(SCREEN_W * 0.86);
const SNAP_INTERVAL = CARD_W + CARD_GAP;

export const DEFAULT_PROMO_BANNERS: PromoBannerItem[] = [
  {
    id: 'plus-driver',
    tag: 'سند بلس · خصم 40%',
    title: 'استلم أقرب الطلبات قبل الكل',
    subtitle: 'أولوية 20 ثانية + خصم 15% من المتجر لأهل الكرينات',
    cta: 'اشترك الآن',
    action: 'plus_plans',
    image: require('../../assets/banners/banner1.jpg'),
  },
  {
    id: 'emergency-247',
    tag: 'خدمة 24/7',
    title: 'سيارتك عاطلة؟ سند جايك!',
    subtitle: 'أقرب كرين يوصلك وين ما كنت بأسرع وقت',
    cta: 'اطلب سحب',
    action: 'request_tow',
    image: require('../../assets/banners/banner2.jpg'),
  },
  {
    id: 'emergency-kit',
    tag: 'متجر سند بلس',
    title: 'بكج الطوارئ لسيارتك',
    subtitle: 'وصلة بطارية ومثلث LED ومنفاخ · خصم 15% بلس',
    cta: 'تصفّح المتجر',
    action: 'store',
    image: require('../../assets/banners/banner3.jpg'),
  },
  {
    id: 'oil-partners',
    tag: 'شراكات الزيوت والورش',
    title: 'عندك محل تبديل زيوت أو ورشة؟',
    subtitle: 'اعرض خدماتك داخل سند جايك ووصل لآلاف الزبائن',
    cta: 'تعاقد ويانا',
    action: 'partner_wa',
    image: require('../../assets/banners/banner4.jpg'),
  },
  {
    id: 'restaurants-road',
    tag: 'مطاعم واستراحات الطريق',
    title: 'مطاعم واستراحات الطريق',
    subtitle: 'خصومات خاصة لأهل الكرينات · أظهر بطاقة سند بلس عند الدفع',
    cta: 'سجّل مطعمك كشريك',
    action: 'restaurant_partner',
    image: require('../../assets/banners/banner5.jpg'),
  },
];

const SCRIM_STEPS = [30, 40, 50, 60, 70, 80, 90];

export function PromoBannerCarousel({
  items,
  onPressAction,
  autoPlayMs = 4500,
  isDark = true,
}: PromoBannerCarouselProps) {
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView> | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const isDraggingRef = useRef(false);

  useEffect(() => {
    if (items.length <= 1) return;
    const id = setInterval(() => {
      if (isDraggingRef.current) return;
      setActiveIndex((prev) => {
        const next = (prev + 1) % items.length;
        scrollRef.current?.scrollTo({
          x: next * SNAP_INTERVAL,
          animated: true,
        });
        return next;
      });
    }, autoPlayMs);
    return () => clearInterval(id);
  }, [items.length, autoPlayMs]);

  const handleScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    isDraggingRef.current = false;
    const x = e.nativeEvent.contentOffset.x;
    const idx = Math.max(
      0,
      Math.min(items.length - 1, Math.round(x / SNAP_INTERVAL))
    );
    setActiveIndex(idx);
  };

  const handleDotPress = (idx: number) => {
    setActiveIndex(idx);
    scrollRef.current?.scrollTo({
      x: idx * SNAP_INTERVAL,
      animated: true,
    });
  };

  const dotInactive = isDark ? 'rgba(148,163,184,0.35)' : 'rgba(100,116,139,0.35)';

  return (
    <View style={styles.wrapper}>
      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={SNAP_INTERVAL}
        snapToAlignment="start"
        contentContainerStyle={styles.scrollContent}
        onScrollBeginDrag={() => {
          isDraggingRef.current = true;
        }}
        onMomentumScrollEnd={handleScrollEnd}
        onScrollEndDrag={handleScrollEnd}
      >
        {items.map((item) => {
          const content = (
            <View style={styles.overlayWrap}>
              {/* طبقة داكنة ناعمة خلف النص اليمين لضمان وضوح القراءة */}
              {SCRIM_STEPS.map((w) => (
                <View key={w} style={[styles.scrimStep, { width: `${w}%` }]} />
              ))}

              <View style={styles.body}>
                <View>
                  <View style={styles.tagPill}>
                    <Text style={styles.tagText}>{item.tag}</Text>
                  </View>
                  <Text style={styles.title} numberOfLines={2}>
                    {item.title}
                  </Text>
                  <Text style={styles.subtitle} numberOfLines={2}>
                    {item.subtitle}
                  </Text>
                </View>

                <Pressable
                  onPress={() => onPressAction(item.action, item)}
                  style={styles.ctaBtn}
                >
                  <Text style={styles.ctaText}>{item.cta}</Text>
                </Pressable>
              </View>
            </View>
          );

          return (
            <Pressable
              key={item.id}
              onPress={() => onPressAction(item.action, item)}
              style={[styles.card, { width: CARD_W }]}
            >
              {item.image ? (
                <ImageBackground
                  source={item.image}
                  style={styles.bgImg}
                  imageStyle={styles.bgImgRadius}
                  resizeMode="cover"
                >
                  {content}
                </ImageBackground>
              ) : (
                <View style={styles.fallbackBg}>{content}</View>
              )}
            </Pressable>
          );
        })}
      </ScrollView>

      {/* نقاط التبديل المستطيلة الذهبية */}
      <View style={styles.dotsRow}>
        {items.map((item, idx) => {
          const active = idx === activeIndex;
          return (
            <Pressable
              key={item.id}
              onPress={() => handleDotPress(idx)}
              hitSlop={6}
              style={[
                styles.dot,
                active
                  ? styles.dotActive
                  : { backgroundColor: dotInactive },
              ]}
            />
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    gap: 10,
  },
  scrollContent: {
    paddingHorizontal: SIDE_PAD,
    gap: CARD_GAP,
  },
  card: {
    height: 176,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,201,60,0.28)',
    backgroundColor: '#161A20',
  },
  bgImg: {
    flex: 1,
  },
  bgImgRadius: {
    borderRadius: 18,
  },
  fallbackBg: {
    flex: 1,
    backgroundColor: '#1B1F26',
  },
  overlayWrap: {
    flex: 1,
    position: 'relative',
  },
  // تدرّج ناعم بطبقات متدرجة الطول: كل طبقة أعرض من اللي قبلها بخطوة صغيرة، فما يبين فاصل حاد على الصورة
  scrimStep: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 0,
    backgroundColor: 'rgba(12,15,19,0.16)',
  },
  body: {
    flex: 1,
    width: '72%',
    alignSelf: 'flex-end',
    paddingHorizontal: 14,
    paddingVertical: 11,
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  tagPill: {
    alignSelf: 'flex-end',
    backgroundColor: 'rgba(255,201,60,0.18)',
    borderColor: 'rgba(255,201,60,0.45)',
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginBottom: 4,
  },
  tagText: {
    fontFamily: 'Tajawal_700Bold',
    fontSize: 9.5,
    color: GOLD,
  },
  title: {
    fontFamily: 'Tajawal_700Bold',
    fontSize: 15,
    lineHeight: 21,
    color: '#FFFFFF',
    textAlign: 'right',
    paddingHorizontal: 4,
  },
  subtitle: {
    fontFamily: 'Tajawal_400Regular',
    fontSize: 10.5,
    lineHeight: 15.5,
    color: '#CBD5E1',
    textAlign: 'right',
    marginTop: 2,
    paddingHorizontal: 4,
  },
  ctaBtn: {
    alignSelf: 'flex-end',
    backgroundColor: GOLD,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 6,
    marginTop: 6,
  },
  ctaText: {
    fontFamily: 'Tajawal_700Bold',
    fontSize: 11.5,
    lineHeight: 16,
    color: INK_ON_GOLD,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 999,
  },
  dotActive: {
    width: 24,
    backgroundColor: GOLD,
  },
});
