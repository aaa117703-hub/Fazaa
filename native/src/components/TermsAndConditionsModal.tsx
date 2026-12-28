import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  LayoutChangeEvent,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';

interface TermsAndConditionsModalProps {
  visible: boolean;
  onClose: () => void;
  isDark?: boolean;
}

const GOLD = '#FFC93C';
const INK_ON_GOLD = '#14171A';

const TERMS_SECTIONS: { title: string; body: string }[] = [
  {
    title: 'أهلاً بك في سند جايك',
    body: 'باستخدامك تطبيق «سند جايك» كزبون أو كسائق كرين، فإنك توافق على الشروط والأحكام الموضحة أدناه لضمان تجربة آمنة وعادلة للجميع داخل العراق.',
  },
  {
    title: '1. دور المنصة',
    body: 'يعمل «سند جايك» كمنصة تقنية ذكية تربط بين أصحاب السيارات المتعطلة ومقدّمي خدمات السحب (أهل الكرينات) والورش المتعاونة، ويسهّل التواصل وتحديد الموقع وعرض الأسعار.',
  },
  {
    title: '2. التزامات السائق (أبو الكرين)',
    body: 'يلتزم السائق بتقديم معلومات حقيقية وتوثيق هويته ومركبته، والالتزام بالموعد والموقع المحدد، والمحافظة على سلامة سيارة الزبون أثناء التحميل والنقل والتنزيل.',
  },
  {
    title: '3. التزامات الزبون',
    body: 'يلتزم الزبون بتحديد موقع العطل بدقة، وتوضيح نوع السيارة وحالتها، والتعامل باحترام مع السائق، ودفع الأجرة المتفق عليها بعد إتمام الخدمة.',
  },
  {
    title: '4. الأسعار والإلغاء',
    body: 'يتم الاتفاق على سعر السحب بوضوح داخل التطبيق قبل تحرّك الكرين. في حال الرغبة بإلغاء الطلب، يُرجى الإلغاء مبكراً قبل وصول السائق حفاظاً على وقت الطرفين.',
  },
  {
    title: '5. عضوية «سند بلس» والمتجر',
    body: 'تمنح عضوية «سند بلس» مزايا إضافية مثل أولوية استلام أقرب الطلبات للسائقين وخصومات حصرية على منتجات المتجر والورش الشريكة. تُفعَّل العضوية وتُجدَّد حسب الخطة المختارة (شهري أو سنوي).',
  },
  {
    title: '6. الخصوصية وحماية البيانات',
    body: 'نحترم خصوصيتك ونستخدم رقم الهاتف والموقع فقط لإتمام طلبات السحب وتقديم الدعم الفني، ولا نعرض بياناتك الشخصية الحساسة للعامة.',
  },
  {
    title: '7. الدعم وحل النزاعات',
    body: 'في حال حدوث أي مشكلة أو خلاف، يمكنك التواصل مباشرة مع فريق دعم «سند جايك» عبر التطبيق وسنعمل على معالجته بأسرع وقت وبإنصاف.',
  },
  {
    title: '8. تحديث الشروط',
    body: 'قد نقوم بتحديث هذه الشروط مستقبلاً لتحسين جودة الخدمة، وسيتم إشعار المستخدمين بأي تغييرات جوهرية داخل التطبيق.',
  },
];

const PIXELS_PER_SECOND = 38;

export function TermsAndConditionsModal({
  visible,
  onClose,
  isDark = true,
}: TermsAndConditionsModalProps) {
  const [viewportH, setViewportH] = useState(0);
  const [contentH, setContentH] = useState(0);
  const [paused, setPaused] = useState(false);

  const translateY = useRef(new Animated.Value(0)).current;
  const currentYRef = useRef(0);
  const animRef = useRef<Animated.CompositeAnimation | null>(null);
  const startedRef = useRef(false);

  const colors = isDark
    ? {
        bg: '#14171A',
        card: '#1C2026',
        chip: '#242931',
        border: 'rgba(255,255,255,0.09)',
        text: '#F8FAFC',
        muted: '#CBD5E1',
        heading: GOLD,
      }
    : {
        bg: '#F6F7F9',
        card: '#FFFFFF',
        chip: '#EEF1F5',
        border: '#E5E7EB',
        text: '#111827',
        muted: '#475569',
        heading: '#B77900',
      };

  useEffect(() => {
    const sub = translateY.addListener(({ value }) => {
      currentYRef.current = value;
    });
    return () => translateY.removeListener(sub);
  }, [translateY]);

  const stopAnim = () => {
    if (animRef.current) {
      animRef.current.stop();
      animRef.current = null;
    }
  };

  const runScrollFrom = (startY: number) => {
    if (viewportH <= 0 || contentH <= 0) return;
    stopAnim();
    const endY = -contentH - 40;
    const distance = Math.max(0, startY - endY);
    if (distance <= 2) return;

    const duration = (distance / PIXELS_PER_SECOND) * 1000;
    translateY.setValue(startY);
    const anim = Animated.timing(translateY, {
      toValue: endY,
      duration,
      easing: Easing.linear,
      useNativeDriver: true,
    });
    animRef.current = anim;
    anim.start(({ finished }) => {
      if (finished) {
        startedRef.current = false;
      }
    });
  };

  const restartScroll = () => {
    setPaused(false);
    startedRef.current = true;
    runScrollFrom(viewportH);
  };

  useEffect(() => {
    if (!visible) {
      stopAnim();
      startedRef.current = false;
      setPaused(false);
      return;
    }
    if (viewportH > 0 && contentH > 0 && !startedRef.current && !paused) {
      startedRef.current = true;
      runScrollFrom(viewportH);
    }
    return () => stopAnim();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, viewportH, contentH]);

  const handleTogglePause = () => {
    if (paused) {
      setPaused(false);
      runScrollFrom(currentYRef.current);
    } else {
      setPaused(true);
      stopAnim();
    }
  };

  const onViewportLayout = (e: LayoutChangeEvent) => {
    setViewportH(e.nativeEvent.layout.height);
  };

  const onContentLayout = (e: LayoutChangeEvent) => {
    setContentH(e.nativeEvent.layout.height);
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.screen, { backgroundColor: colors.bg }]}>
        {/* Header */}
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <Pressable
            onPress={onClose}
            style={[
              styles.headerBtn,
              { backgroundColor: colors.chip, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.headerBtnText, { color: colors.text }]}>إغلاق</Text>
          </Pressable>
          <View style={styles.titleRow}>
            <Text style={[styles.title, { color: colors.text }]}>
              الشروط والأحكام
            </Text>
            <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
              <Path
                d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"
                stroke={colors.heading}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <Path
                d="M14 2v6h6M8 13h8M8 17h5"
                stroke={colors.heading}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
          </View>
        </View>

        {/* Auto-scrolling Credits Viewport */}
        <Pressable
          onPress={handleTogglePause}
          style={styles.viewport}
          onLayout={onViewportLayout}
        >
          <Animated.View
            onLayout={onContentLayout}
            style={[
              styles.creditsContainer,
              { transform: [{ translateY }] },
            ]}
          >
            <View style={styles.brandIntro}>
              <Text style={[styles.brandWord, { color: colors.text }]}>
                سند <Text style={{ color: GOLD }}>جايك</Text>
              </Text>
              <Text style={[styles.brandSub, { color: colors.muted }]}>
                اتفاقية الاستخدام وسياسة الخدمة
              </Text>
            </View>

            {TERMS_SECTIONS.map((sec, idx) => (
              <View
                key={idx}
                style={[
                  styles.sectionBox,
                  { backgroundColor: colors.card, borderColor: colors.border },
                ]}
              >
                <Text style={[styles.secTitle, { color: colors.heading }]}>
                  {sec.title}
                </Text>
                <Text style={[styles.secBody, { color: colors.muted }]}>
                  {sec.body}
                </Text>
              </View>
            ))}

            <Text style={[styles.footerNote, { color: colors.muted }]}>
              آخر تحديث · تطبيق سند جايك — العراق
            </Text>
          </Animated.View>
        </Pressable>

        {/* Bottom Controls */}
        <View
          style={[
            styles.controlsBar,
            { backgroundColor: colors.card, borderTopColor: colors.border },
          ]}
        >
          <Pressable
            onPress={restartScroll}
            style={[
              styles.ctrlSecondary,
              { backgroundColor: colors.chip, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.ctrlSecondaryText, { color: colors.text }]}>
              إعادة من الأسفل
            </Text>
          </Pressable>

          <Pressable onPress={handleTogglePause} style={styles.ctrlPrimary}>
            <Text style={styles.ctrlPrimaryText}>
              {paused ? 'متابعة التمرير' : 'إيقاف مؤقت'}
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 52,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  headerBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  headerBtnText: { fontFamily: 'Tajawal_700Bold', fontSize: 13 },
  titleRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8 },
  title: { fontFamily: 'Tajawal_700Bold', fontSize: 18 },

  viewport: {
    flex: 1,
    overflow: 'hidden',
    paddingHorizontal: 16,
  },
  creditsContainer: {
    gap: 14,
    paddingBottom: 60,
  },
  brandIntro: {
    alignItems: 'center',
    paddingVertical: 14,
  },
  brandWord: {
    fontFamily: 'Tajawal_700Bold',
    fontSize: 28,
  },
  brandSub: {
    fontFamily: 'Tajawal_700Bold',
    fontSize: 13,
    marginTop: 4,
  },
  sectionBox: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 15,
    gap: 6,
  },
  secTitle: {
    fontFamily: 'Tajawal_700Bold',
    fontSize: 15.5,
    textAlign: 'right',
  },
  secBody: {
    fontFamily: 'Tajawal_400Regular',
    fontSize: 14,
    lineHeight: 24,
    textAlign: 'right',
  },
  footerNote: {
    fontFamily: 'Tajawal_700Bold',
    fontSize: 12.5,
    textAlign: 'center',
    paddingVertical: 20,
  },

  controlsBar: {
    flexDirection: 'row-reverse',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 30,
    borderTopWidth: 1,
  },
  ctrlSecondary: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 13,
    alignItems: 'center',
  },
  ctrlSecondaryText: { fontFamily: 'Tajawal_700Bold', fontSize: 13.5 },
  ctrlPrimary: {
    flex: 1.4,
    borderRadius: 14,
    backgroundColor: GOLD,
    paddingVertical: 13,
    alignItems: 'center',
  },
  ctrlPrimaryText: { fontFamily: 'Tajawal_700Bold', fontSize: 14, color: INK_ON_GOLD },
});
