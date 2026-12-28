import React, { useEffect, useRef, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Path, Polyline, Line, Circle } from 'react-native-svg';
import { supabase } from '@/lib/supabase';
import {
  buildSanadPlusWhatsAppMessage,
  SANAD_PLUS_PLANS,
  SANAD_PLUS_PRIORITY_SECONDS,
  formatPlusPrice,
  type PlusAudience,
  type PlusBilling,
} from '../config/sanadPlusPlans';

interface SanadPlusPlansModalProps {
  visible: boolean;
  onClose: () => void;
  onSubscribeWhatsApp: (message: string) => void;
  initialAudience?: PlusAudience;
  isDark?: boolean;
  memberName?: string;
  memberInitial?: string;
}

const GOLD = '#FFC93C';
const INK_ON_GOLD = '#14171A';
const GREEN = '#10B981';

export function SanadPlusPlansModal({
  visible,
  onClose,
  onSubscribeWhatsApp,
  initialAudience = 'driver',
  isDark = true,
  memberName,
  memberInitial,
}: SanadPlusPlansModalProps) {
  const [audience, setAudience] = useState<PlusAudience>(initialAudience);
  const [billing, setBilling] = useState<PlusBilling>('monthly');
  const [simSeconds, setSimSeconds] = useState<number>(SANAD_PLUS_PRIORITY_SECONDS);
  const [simRunning, setSimRunning] = useState(false);
  const [simDone, setSimDone] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (visible) {
      setAudience(initialAudience);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [visible, initialAudience]);

  const colors = isDark
    ? {
        bg: '#14171A',
        card: '#1C2026',
        chip: '#242931',
        border: 'rgba(255,255,255,0.09)',
        text: '#F8FAFC',
        muted: '#94A3B8',
      }
    : {
        bg: '#F6F7F9',
        card: '#FFFFFF',
        chip: '#EEF1F5',
        border: '#E5E7EB',
        text: '#111827',
        muted: '#64748B',
      };

  // بيانات العضو المسجّل (تنجلب تلقائياً لرسالة الاشتراك)
  const [member, setMember] = useState<{ fullName: string | null; phone: string | null; city: string | null; userId: string | null }>({ fullName: null, phone: null, city: null, userId: null });
  useEffect(() => {
    if (!visible) return;
    let alive = true;
    (async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user || !alive) return;
        const { data } = await supabase.from('profiles').select('full_name,phone,governorate').eq('id', user.id).maybeSingle();
        const pr = data as { full_name?: string | null; phone?: string | null; governorate?: string | null } | null;
        if (alive) setMember({ fullName: pr?.full_name ?? null, phone: pr?.phone ?? null, city: pr?.governorate ?? null, userId: user.id });
      } catch { /* ما نوقف المودال إذا فشل الجلب */ }
    })();
    return () => { alive = false; };
  }, [visible]);

  const plan = SANAD_PLUS_PLANS[audience];
  const currentPrice =
    billing === 'yearly' ? plan.yearlyPriceIQD : plan.monthlyPriceIQD;
  const priceLabel = formatPlusPrice(currentPrice, billing);
  const displayName = memberName?.trim() || plan.sampleName;
  const displayInitial =
    memberInitial?.trim() || displayName.charAt(0) || plan.sampleInitial;

  const startPriorityDemo = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setSimSeconds(SANAD_PLUS_PRIORITY_SECONDS);
    setSimRunning(true);
    setSimDone(false);

    timerRef.current = setInterval(() => {
      setSimSeconds((prev) => {
        if (prev <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          timerRef.current = null;
          setSimRunning(false);
          setSimDone(true);
          return 0;
        }
        return prev - 1;
      });
    }, 250);
  };

  const handleSubscribe = () => {
    const msg = buildSanadPlusWhatsAppMessage({
      fullName: memberName || member.fullName,
      phone: member.phone,
      city: member.city,
      audience,
      billing,
      priceLabel,
      userId: member.userId,
    });
    onSubscribeWhatsApp(msg);
  };

  const progressPct = simDone
    ? 100
    : Math.max(0, (simSeconds / SANAD_PLUS_PRIORITY_SECONDS) * 100);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.screen, { backgroundColor: colors.bg }]}>
        {/* Header */}
        <View style={styles.header}>
          <Pressable
            onPress={onClose}
            style={[styles.closeBtn, { backgroundColor: colors.chip, borderColor: colors.border }]}
          >
            <Text style={[styles.closeBtnText, { color: colors.text }]}>إغلاق</Text>
          </Pressable>
          {/* ltr مثبّتة: «بلس» يسار و«سند» يمين، فيطلع «سند بلس» دائماً */}
          <View style={styles.brandRow}>
            <Text style={[styles.brandText, { color: GOLD }]}>بلس</Text>
            <Text style={[styles.brandText, { color: colors.text }]}> سند</Text>
          </View>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Hero Promotional Banner */}
          <View style={styles.heroBanner}>
            <View style={styles.heroTopRow}>
              <View style={styles.heroTextCol}>
                <View style={styles.eyebrowPill}>
                  <Text style={styles.eyebrowText}>{plan.eyebrow}</Text>
                </View>
                <Text style={styles.heroTitle}>
                  {plan.titlePrefix}
                  <Text style={{ color: GOLD }}>{plan.titleHighlight}</Text>
                  {plan.titleSuffix}
                </Text>
                <Text style={styles.heroSub}>{plan.subtitle}</Text>
              </View>
              <View style={styles.heroEmblem}>
                <Svg width={26} height={26} viewBox="0 0 24 24" fill="none">
                  <Path
                    d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"
                    stroke={INK_ON_GOLD}
                    strokeWidth={2.2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </Svg>
              </View>
            </View>
            <View style={styles.heroProofRow}>
              <Svg width={15} height={15} viewBox="0 0 24 24" fill="none">
                <Circle cx="12" cy="12" r="10" stroke={GOLD} strokeWidth={2} />
                <Polyline
                  points="8 12.5 11 15.5 16.5 9.5"
                  stroke={GOLD}
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
              <Text style={styles.heroProofText}>{plan.proof}</Text>
            </View>
          </View>

          {/* Audience Switch */}
          <View
            style={[
              styles.segment,
              { backgroundColor: colors.chip, borderColor: colors.border },
            ]}
          >
            {(['driver', 'customer'] as PlusAudience[]).map((role) => {
              const active = audience === role;
              return (
                <Pressable
                  key={role}
                  onPress={() => setAudience(role)}
                  style={[styles.segmentBtn, active && styles.segmentBtnActive]}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      { color: active ? INK_ON_GOLD : colors.muted },
                    ]}
                  >
                    {role === 'driver' ? 'أهل الكرينات' : 'الزبائن'}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Subscriber Digital Card / Banner */}
          <Text style={[styles.sectionLabel, { color: colors.muted }]}>
            شكل بنر / بطاقة المشترك
          </Text>
          <View style={styles.memberCard}>
            <View style={styles.mcRoadWrap} pointerEvents="none">
              <Svg width={140} height={60} viewBox="0 0 160 72" fill="none">
                <Path
                  d="M0 64 Q 70 10, 160 22"
                  stroke={GOLD}
                  strokeWidth={10}
                  strokeLinecap="round"
                  opacity={0.14}
                />
                <Path
                  d="M0 64 Q 70 10, 160 22"
                  stroke="#14171A"
                  strokeWidth={2.5}
                  strokeDasharray="9 9"
                  opacity={0.35}
                />
              </Svg>
            </View>

            <View style={styles.mcHeader}>
              <View style={styles.mcProfile}>
                <View style={styles.mcAvatar}>
                  <Text style={styles.mcAvatarText}>{displayInitial}</Text>
                  <View style={styles.mcOnlineDot} />
                </View>
                <View style={styles.mcNameBlock}>
                  <View style={styles.mcBadgesRow}>
                    <Text style={styles.mcName}>{displayName}</Text>
                    <View style={styles.verifiedBadge}>
                      <Text style={styles.verifiedText}>{plan.sampleVerified}</Text>
                    </View>
                    <View style={styles.plusBadge}>
                      <Text style={styles.plusBadgeText}>بلس</Text>
                    </View>
                  </View>
                  <Text style={styles.mcMeta}>{plan.sampleMeta}</Text>
                </View>
              </View>

              <View style={styles.discountBox}>
                <Text style={styles.discountBig}>-15%</Text>
                <Text style={styles.discountSmall}>متجر سند</Text>
              </View>
            </View>

            <View style={styles.mcFooter}>
              <Text style={styles.mcValidity}>
                {billing === 'yearly'
                  ? 'فعّالة · اشتراك سنوي (وفّر شهرين)'
                  : 'فعّالة · تجدد شهرياً'}
              </Text>
              <Text style={styles.mcId}>{plan.sampleId}</Text>
            </View>
          </View>

          {/* 20-Second Priority Demo (Driver Only) */}
          {audience === 'driver' && (
            <View
              style={[
                styles.priorityBox,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <View style={styles.priorityTop}>
                <Text style={[styles.priorityTitle, { color: colors.text }]}>
                  تجربة أولوية الـ 20 ثانية
                </Text>
                <Pressable
                  onPress={startPriorityDemo}
                  style={[
                    styles.simBtn,
                    { backgroundColor: colors.chip, borderColor: colors.border },
                  ]}
                >
                  <Text style={[styles.simBtnText, { color: colors.text }]}>
                    {simRunning || simDone ? 'إعادة التجربة' : 'جرّب طلب جديد'}
                  </Text>
                </Pressable>
              </View>
              <Text style={[styles.priorityDesc, { color: colors.muted }]}>
                لما ينزل طلب قريب، يوصل أول 20 ثانية لمشتركين «سند بلس» فقط؛ وبعدها
                ينفتح لباقي السائقين إذا محد قبله.
              </Text>
              <View style={[styles.track, { backgroundColor: colors.chip }]}>
                <View
                  style={[
                    styles.trackFill,
                    {
                      width: `${progressPct}%`,
                      backgroundColor: simDone ? GREEN : GOLD,
                    },
                  ]}
                />
              </View>
              <View style={styles.priorityStatusRow}>
                <Text
                  style={[
                    styles.priorityStatus,
                    { color: simDone || !simRunning ? GREEN : GOLD },
                  ]}
                >
                  {simDone
                    ? 'انتهت الـ 20 ثانية — انفتح الطلب للكل'
                    : simRunning
                    ? 'الطلب ظاهر الآن لمشتركين «سند بلس» فقط...'
                    : 'جاهز للتجربة — اضغط الزر فوق'}
                </Text>
                <Text style={styles.priorityTimer}>
                  {simDone ? 'الكل' : `${simSeconds}s`}
                </Text>
              </View>
            </View>
          )}

          {/* Billing Toggle */}
          <View
            style={[
              styles.billingRow,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <View style={styles.billingPills}>
              {(['monthly', 'yearly'] as PlusBilling[]).map((b) => {
                const active = billing === b;
                return (
                  <Pressable
                    key={b}
                    onPress={() => setBilling(b)}
                    style={[
                      styles.billBtn,
                      active && styles.billBtnActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.billBtnText,
                        { color: active ? (isDark ? GOLD : '#9A6B00') : colors.muted },
                      ]}
                    >
                      {b === 'monthly' ? 'شهري' : 'سنوي'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <View style={styles.saveBadge}>
              <Text style={styles.saveBadgeText}>السنوي: وفّر شهرين مجاناً</Text>
            </View>
          </View>

          {/* 2-Tier Comparison */}
          <View style={styles.planGrid}>
            <View
              style={[
                styles.planCard,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.planName, { color: colors.text }]}>المجاني</Text>
              <Text style={[styles.planPrice, { color: colors.text }]}>0 د.ع</Text>
              {plan.freePerks.map((p, i) => (
                <View key={i} style={styles.perkRow}>
                  <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
                    {p.ok ? (
                      <Polyline
                        points="20 6 9 17 4 12"
                        stroke={GREEN}
                        strokeWidth={2.6}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    ) : (
                      <>
                        <Line x1="18" y1="6" x2="6" y2="18" stroke="#64748B" strokeWidth={2.4} strokeLinecap="round" />
                        <Line x1="6" y1="6" x2="18" y2="18" stroke="#64748B" strokeWidth={2.4} strokeLinecap="round" />
                      </>
                    )}
                  </Svg>
                  <Text
                    style={[
                      styles.perkText,
                      { color: p.ok ? colors.text : colors.muted },
                    ]}
                  >
                    {p.text}
                  </Text>
                </View>
              ))}
            </View>

            <View
              style={[
                styles.planCard,
                styles.planCardPlus,
                { backgroundColor: isDark ? '#211F17' : '#FFFBEF' },
              ]}
            >
              <View style={styles.bestTag}>
                <Text style={styles.bestTagText}>الأنسب إلك</Text>
              </View>
              <Text style={[styles.planName, { color: isDark ? GOLD : '#9A6B00' }]}>
                سند بلس
              </Text>
              <Text style={[styles.planPriceSmall, { color: colors.text }]}>
                {priceLabel}
              </Text>
              {billing === 'monthly' && plan.monthlyRegularPriceIQD ? (
                <Text style={{ fontFamily: 'Tajawal_500Medium', fontSize: 11, color: colors.muted, textAlign: 'right', textDecorationLine: 'line-through' }}>
                  السعر الأساسي: {formatPlusPrice(plan.monthlyRegularPriceIQD, 'monthly')}
                </Text>
              ) : null}
              {billing === 'monthly' && plan.launchNote ? (
                <Text style={{ fontFamily: 'Tajawal_700Bold', fontSize: 11, color: GREEN, textAlign: 'right' }}>{plan.launchNote}</Text>
              ) : null}
              {plan.plusPerks.map((p, i) => (
                <View key={i} style={styles.perkRow}>
                  <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
                    <Polyline
                      points="20 6 9 17 4 12"
                      stroke={GREEN}
                      strokeWidth={2.6}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </Svg>
                  <Text style={[styles.perkText, { color: colors.text }]}>{p.text}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* CTA */}
          <Pressable onPress={handleSubscribe} style={styles.ctaBtn}>
            <Text style={styles.ctaText}>{plan.ctaLabel}</Text>
          </Pressable>
        </ScrollView>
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
    paddingBottom: 12,
  },
  brandRow: { direction: 'ltr', flexDirection: 'row', alignItems: 'center' },
  brandText: { fontFamily: 'Tajawal_700Bold', fontSize: 21 },
  closeBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  closeBtnText: { fontFamily: 'Tajawal_700Bold', fontSize: 13 },
  scrollContent: { paddingHorizontal: 14, paddingBottom: 34, gap: 13 },

  heroBanner: {
    backgroundColor: '#171A20',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,201,60,0.38)',
    padding: 16,
  },
  heroTopRow: { flexDirection: 'row-reverse', alignItems: 'flex-start', gap: 10 },
  heroTextCol: { flex: 1 },
  eyebrowPill: {
    alignSelf: 'flex-end',
    backgroundColor: 'rgba(255,201,60,0.16)',
    borderColor: 'rgba(255,201,60,0.4)',
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
    marginBottom: 7,
  },
  eyebrowText: { fontFamily: 'Tajawal_700Bold', fontSize: 11, color: GOLD },
  heroTitle: {
    fontFamily: 'Tajawal_700Bold',
    fontSize: 18,
    lineHeight: 26,
    color: '#F8FAFC',
    textAlign: 'right',
  },
  heroSub: {
    fontFamily: 'Tajawal_400Regular',
    fontSize: 12.5,
    lineHeight: 20,
    color: '#CBD5E1',
    textAlign: 'right',
    marginTop: 5,
  },
  heroEmblem: {
    width: 52,
    height: 52,
    borderRadius: 15,
    backgroundColor: GOLD,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroProofRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 7,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,201,60,0.22)',
  },
  heroProofText: { fontFamily: 'Tajawal_700Bold', fontSize: 12, color: '#FFE494' },

  segment: {
    flexDirection: 'row-reverse',
    borderRadius: 14,
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  segmentBtn: { flex: 1, paddingVertical: 9, borderRadius: 10, alignItems: 'center' },
  segmentBtnActive: { backgroundColor: GOLD },
  segmentText: { fontFamily: 'Tajawal_700Bold', fontSize: 13 },

  sectionLabel: {
    fontFamily: 'Tajawal_700Bold',
    fontSize: 12.5,
    textAlign: 'right',
    marginBottom: -5,
  },

  memberCard: {
    position: 'relative',
    backgroundColor: '#1B1D1B',
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: 'rgba(255,201,60,0.58)',
    padding: 15,
    overflow: 'hidden',
  },
  mcRoadWrap: { position: 'absolute', left: -6, bottom: -8 },
  mcHeader: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  mcProfile: { flexDirection: 'row-reverse', alignItems: 'center', gap: 10, flex: 1 },
  mcAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: GOLD,
    backgroundColor: '#262B33',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mcAvatarText: { fontFamily: 'Tajawal_700Bold', fontSize: 18, color: GOLD },
  mcOnlineDot: {
    position: 'absolute',
    bottom: -1,
    left: -1,
    width: 13,
    height: 13,
    borderRadius: 7,
    backgroundColor: GREEN,
    borderWidth: 2,
    borderColor: '#1B1D1B',
  },
  mcNameBlock: { flex: 1, alignItems: 'flex-end' },
  mcBadgesRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 5, flexWrap: 'wrap' },
  mcName: { fontFamily: 'Tajawal_700Bold', fontSize: 15.5, color: '#FFFFFF' },
  verifiedBadge: {
    backgroundColor: 'rgba(16,185,129,0.18)',
    borderColor: 'rgba(16,185,129,0.45)',
    borderWidth: 1,
    paddingHorizontal: 7,
    paddingVertical: 1,
    borderRadius: 999,
  },
  verifiedText: { fontFamily: 'Tajawal_700Bold', fontSize: 10, color: '#34D399' },
  plusBadge: {
    backgroundColor: GOLD,
    paddingHorizontal: 8,
    paddingVertical: 1,
    borderRadius: 999,
  },
  plusBadgeText: { fontFamily: 'Tajawal_700Bold', fontSize: 10, color: INK_ON_GOLD },
  mcMeta: { fontFamily: 'Tajawal_400Regular', fontSize: 11, color: '#CBD5E1', marginTop: 2 },
  discountBox: {
    backgroundColor: 'rgba(255,201,60,0.14)',
    borderColor: 'rgba(255,201,60,0.45)',
    borderWidth: 1,
    borderRadius: 13,
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignItems: 'center',
  },
  discountBig: { fontFamily: 'Tajawal_700Bold', fontSize: 16, color: GOLD },
  discountSmall: { fontFamily: 'Tajawal_700Bold', fontSize: 10, color: '#FFE494' },
  mcFooter: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 9,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.09)',
  },
  mcValidity: { fontFamily: 'Tajawal_400Regular', fontSize: 11, color: '#CBD5E1' },
  mcId: { fontFamily: 'Tajawal_700Bold', fontSize: 11, color: GOLD },

  priorityBox: { borderRadius: 16, borderWidth: 1, padding: 13 },
  priorityTop: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  priorityTitle: { fontFamily: 'Tajawal_700Bold', fontSize: 13.5 },
  simBtn: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  simBtnText: { fontFamily: 'Tajawal_700Bold', fontSize: 11.5 },
  priorityDesc: {
    fontFamily: 'Tajawal_400Regular',
    fontSize: 11.5,
    lineHeight: 18,
    textAlign: 'right',
    marginTop: 5,
    marginBottom: 9,
  },
  track: { height: 9, borderRadius: 999, overflow: 'hidden', alignItems: 'flex-end' },
  trackFill: { height: '100%', borderRadius: 999 },
  priorityStatusRow: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    marginTop: 7,
  },
  priorityStatus: { fontFamily: 'Tajawal_700Bold', fontSize: 11 },
  priorityTimer: { fontFamily: 'Tajawal_700Bold', fontSize: 11.5, color: GOLD },

  billingRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 14,
    borderWidth: 1,
    padding: 6,
  },
  billingPills: { flexDirection: 'row-reverse', gap: 5 },
  billBtn: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 10 },
  billBtnActive: {
    backgroundColor: 'rgba(255,201,60,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,201,60,0.45)',
  },
  billBtnText: { fontFamily: 'Tajawal_700Bold', fontSize: 12.5 },
  saveBadge: {
    backgroundColor: 'rgba(16,185,129,0.14)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  saveBadgeText: { fontFamily: 'Tajawal_700Bold', fontSize: 10.5, color: GREEN },

  planGrid: { flexDirection: 'row-reverse', gap: 9 },
  planCard: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    gap: 7,
  },
  planCardPlus: {
    flex: 1.3,
    borderWidth: 1.5,
    borderColor: GOLD,
  },
  bestTag: {
    position: 'absolute',
    top: -10,
    left: 12,
    backgroundColor: GOLD,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  bestTagText: { fontFamily: 'Tajawal_700Bold', fontSize: 10, color: INK_ON_GOLD },
  planName: { fontFamily: 'Tajawal_700Bold', fontSize: 14, textAlign: 'right' },
  planPrice: { fontFamily: 'Tajawal_700Bold', fontSize: 16, textAlign: 'right' },
  planPriceSmall: { fontFamily: 'Tajawal_700Bold', fontSize: 12.5, textAlign: 'right' },
  perkRow: { flexDirection: 'row-reverse', alignItems: 'flex-start', gap: 5 },
  perkText: {
    flex: 1,
    fontFamily: 'Tajawal_500Medium',
    fontSize: 11.2,
    lineHeight: 16,
    textAlign: 'right',
  },

  ctaBtn: {
    backgroundColor: GOLD,
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  ctaText: { fontFamily: 'Tajawal_700Bold', fontSize: 15, color: INK_ON_GOLD },
});
