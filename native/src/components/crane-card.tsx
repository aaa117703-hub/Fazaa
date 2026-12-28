import { Image } from 'expo-image';
import React from 'react';
import { Pressable, View } from 'react-native';

import { Btn, Muted, T, rtl } from '@/components/ui';
import { ago, avatarUrl, Crane, fmtDist, tierOf } from '@/lib/data';

// «آخر تحديث قديم»: أكثر من 30 دقيقة بالحالة متاح
const CARD_STALE_MS = 30 * 60 * 1000;
const RING_GREEN = '#16A34A';
const RING_AMBER = '#D97706';
const RING_GRAY = '#9CA3AF';
import { C, R, isDarkTheme } from '@/lib/theme';
import { availableColor, busyColor, lastUpdatedColor } from '@/lib/status-colors';

export function Avatar({ c, size = 52, ring, glow = false }: { c: { name: string; avatar?: string | null; verified?: boolean }; size?: number; ring?: string; glow?: boolean }) {
  // الإطار حسب حالة السائق وحداثة التحديث إذا توفّر، وإلا الحالة القديمة (التوثيق)
  const color = ring ?? (c.verified ? C.ok : 'transparent');
  const width = ring ? 3 : c.verified ? 3 : 0;
  const halo = glow ? { shadowColor: RING_GREEN, shadowOpacity: 0.55, shadowRadius: 6, shadowOffset: { width: 0, height: 0 }, elevation: 4 } : {};
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, borderWidth: width, borderColor: color, overflow: 'hidden', backgroundColor: C.surface2, alignItems: 'center', justifyContent: 'center', ...halo }}>
      {c.avatar ? <Image source={{ uri: avatarUrl(c.avatar) }} style={{ width: '100%', height: '100%' }} contentFit="cover" cachePolicy="memory-disk" transition={150} recyclingKey={c.avatar} /> : <T style={{ fontSize: size * 0.42, fontWeight: '800', color: C.accent }}>{(c.name || '؟').trim().charAt(0)}</T>}
    </View>
  );
}

export function statusOf(c: Crane) {
  const dark = isDarkTheme();
  if (c.status === 'available') {
    const stale = !c.is_demo && Date.now() - Date.parse(c.updated_at) > CARD_STALE_MS;
    return stale
      ? { color: RING_AMBER, stale: true, word: 'متاح', wordColor: availableColor(dark), rest: 'آخر تحديث قديم (' + ago(c.updated_at) + ')', restColor: RING_AMBER, txt: 'متاح • آخر تحديث قديم (' + ago(c.updated_at) + ')' }
      : { color: RING_GREEN, stale: false, word: 'متاح', wordColor: availableColor(dark), rest: 'آخر تحديث ' + ago(c.updated_at), restColor: lastUpdatedColor(dark), txt: 'متاح • آخر تحديث ' + ago(c.updated_at) };
  }
  return { color: busyColor(dark), stale: false, word: 'مشغول', wordColor: busyColor(dark), rest: 'آخر تحديث ' + ago(c.updated_at), restColor: lastUpdatedColor(dark), txt: 'مشغول • آخر تحديث ' + ago(c.updated_at) };
}

export function Badge({ txt, color }: { txt: string; color: string }) {
  return (
    <View style={{ paddingHorizontal: 8, paddingVertical: 2, borderRadius: R.pill, backgroundColor: color + '29' }}>
      <T style={{ fontSize: 11, fontWeight: '800', color }}>{txt}</T>
    </View>
  );
}

export function CraneCard({ c, d, onCall, onWa, onRoute, onOpen, onRequest }: { c: Crane; d: number | null; onRequest?: () => void; onCall: () => void; onWa: () => void; onRoute: () => void; onOpen: () => void }) {
  const st = statusOf(c);
  const t = tierOf(c.tier);
  return (
    <Pressable onPress={onOpen} style={{ backgroundColor: C.surface, borderRadius: R.md, borderWidth: 1, borderColor: C.line, padding: 14, gap: 10, opacity: c.status === 'available' ? 1 : 0.82 }}>
      <View style={[rtl.row, { gap: 12, alignItems: 'flex-start' }]}>
        <Avatar c={c} ring={st.stale ? RING_AMBER : c.status === 'available' ? RING_GREEN : RING_GRAY} glow={c.status === 'available' && !st.stale} />
        <View style={{ flex: 1, gap: 3 }}>
          <View style={[rtl.row, { gap: 6, flexWrap: 'wrap' }]}>
            <T style={{ fontSize: 17, fontWeight: '800' }}>{c.name}</T>
            {c.verified && <Badge txt="موثق" color={C.ok} />}
            {t.id !== 'bronze' && <Badge txt={t.name} color={t.color} />}
          </View>
          <View style={[rtl.row, { gap: 6, flexWrap: 'wrap' }]}>
            <T style={{ color: C.accent, fontWeight: '800', fontSize: 13 }}>{c.type}</T>
            {!!c.governorate && <Muted>• {c.governorate}</Muted>}
            {d != null && <Muted>• {fmtDist(d)}</Muted>}
            <Muted>• {c.rating_count ? '★ ' + Number(c.rating_avg).toFixed(1) + ' (' + c.rating_count + ')' : 'بدون تقييم'}</Muted>
          </View>
          <View style={[rtl.row, { gap: 6 }]}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: st.color }} />
            <Muted style={{ flex: 1 }}><T style={{ color: st.wordColor, fontWeight: '800' }}>{st.word}</T><T style={{ color: st.restColor }}>{' • ' + st.rest}</T></Muted>
          </View>
        </View>
      </View>
      {!!onRequest && !c.is_demo && <Btn label="اطلب هذا الكرين" onPress={onRequest} small />}
      <View style={[rtl.row, { gap: 8 }]}>
        {/* أزرار بارتفاع واحد ومتساوٍ (flex: 1) */}
        <Btn label="اتصال" onPress={onCall} style={{ flex: 1, minHeight: 42, paddingHorizontal: 6, backgroundColor: C.ok }} small />
        {!c.is_demo && <Btn label="واتساب" kind="secondary" onPress={onWa} style={{ flex: 1, minHeight: 42, paddingHorizontal: 6 }} small />}
        <Btn label="طريق" kind="secondary" onPress={onRoute} style={{ flex: 1, minHeight: 42, paddingHorizontal: 6 }} small />
      </View>
    </Pressable>
  );
}
