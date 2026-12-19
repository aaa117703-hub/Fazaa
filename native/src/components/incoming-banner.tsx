import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, PanResponder, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { registerPush, listenPushTaps } from '@/lib/driver-push';
import { useAuth } from '@/lib/auth';
import { GOVS } from '@/lib/data';
import { supabase } from '@/lib/supabase';
import { C, fontFor } from '@/lib/theme';

const COUNT_MS = 18000;
const HIDDEN_Y = -220;
const ACCENT = '#FFC93C';
const ISSUE_AR: Record<string, string> = { tow: 'سحب', accident: 'سحب (حادث)', battery: 'بطارية', tire: 'بنشر', fuel: 'وقود', locked: 'مفاتيح مقفلة', other: 'مساعدة' };

type Alert = { id: string; number: number | null; issue: string; gov: string; km: number | null };

function nearestGov(lat: number, lng: number): string {
  let best = GOVS[0];
  let bd = Infinity;
  for (const g of GOVS) {
    const d = (g.lat - lat) ** 2 + (g.lng - lng) ** 2;
    if (d < bd) { bd = d; best = g; }
  }
  return best.name;
}

/**
 * بانر الطلب الجديد العائم: يظهر للسائق لما يصير الطلب مرئي له (realtime).
 * - قبول / تقديم سعر: يفتح الطلب في لوحة السائق.
 * - رفض: يخفي البانر فقط، والطلب يبقى في «طلبات واردة».
 * - سحب للأعلى: نفس الشي. عدّاد 18 ثانية ثم يختفي.
 */
export function IncomingBanner() {
  const { session } = useAuth();
  const uid = session?.user.id;
  const insets = useSafeAreaInsets();
  const [craneIds, setCraneIds] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [cur, setCur] = useState<Alert | null>(null);
  const curRef = useRef<Alert | null>(null);
  const queue = useRef<Alert[]>([]);
  const seen = useRef<Set<string>>(new Set());
  const y = useRef(new Animated.Value(HIDDEN_Y)).current;
  const progress = useRef(new Animated.Value(1)).current;
  const timer = useRef<Animated.CompositeAnimation | null>(null);

  // hide/show يعتمدون على refs و Animated values ثابتة، فآمنين مع الإغلاقات القديمة
  const hide = () => {
    if (!curRef.current) return;
    timer.current?.stop();
    Animated.timing(y, { toValue: HIDDEN_Y, duration: 240, useNativeDriver: true }).start(() => {
      curRef.current = null;
      setCur(null);
      const next = queue.current.shift();
      if (next) show(next);
    });
  };

  const show = (a: Alert) => {
    curRef.current = a;
    setCur(a);
    y.setValue(HIDDEN_Y);
    progress.setValue(1);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
    Animated.spring(y, { toValue: 0, useNativeDriver: true, damping: 18, stiffness: 180 }).start();
    timer.current = Animated.timing(progress, { toValue: 0, duration: COUNT_MS, easing: Easing.linear, useNativeDriver: false });
    timer.current.start(({ finished }) => { if (finished) hide(); });
  };

  const pan = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => g.dy < -6 && Math.abs(g.dy) > Math.abs(g.dx),
    onPanResponderMove: (_, g) => y.setValue(Math.min(0, g.dy)),
    onPanResponderRelease: (_, g) => {
      if (g.dy < -40 || g.vy < -0.6) hide();
      else Animated.spring(y, { toValue: 0, useNativeDriver: true }).start();
    },
    onPanResponderTerminate: () => Animated.spring(y, { toValue: 0, useNativeDriver: true }).start(),
  })).current;

  // كرينات السائق
  useEffect(() => {
    if (!uid) { setCraneIds([]); setLoaded(false); return; }
    let alive = true;
    supabase.from('cranes').select('id').eq('owner_id', uid).then(({ data }) => {
      if (!alive) return;
      setCraneIds(((data ?? []) as { id: string }[]).map((r) => r.id));
      setLoaded(true);
    });
    return () => { alive = false; };
  }, [uid]);

  // تسجيل الإشعارات لكل مستخدم (سائق أو زبون) + فتح الشاشة الصحيحة عند الضغط على الإشعار
  useEffect(() => {
    if (!uid || !loaded) return;
    registerPush(craneIds.length ? 'driver' : 'customer').catch(() => {});
  }, [uid, loaded, craneIds.length]);
  useEffect(() => listenPushTaps(), []);

  // الطلب صار مرئي لأحد كرينات السائق: السيرفر يكتب push_sent_at فيوصل UPDATE هنا
  useEffect(() => {
    if (!craneIds.length) return;
    const ch = supabase.channel('incoming-' + Math.random().toString(36).slice(2, 10));
    for (const id of craneIds) {
      ch.on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'request_targets', filter: `crane_id=eq.${id}` }, (p: any) => {
        const n = p.new;
        if (!n || !n.push_sent_at || n.status !== 'sent') return;
        const rid = String(n.request_id);
        if (seen.current.has(rid)) return;
        seen.current.add(rid);
        const km = Number(n.distance_km);
        supabase.from('requests').select('id,number,issue,lat,lng,status').eq('id', rid).maybeSingle().then(({ data }) => {
          if (!data || data.status !== 'open') return;
          const a: Alert = { id: rid, number: data.number ?? null, issue: data.issue, gov: nearestGov(data.lat, data.lng), km: isFinite(km) ? km : null };
          if (curRef.current) queue.current.push(a);
          else show(a);
        });
      });
    }
    ch.subscribe();
    return () => { supabase.removeChannel(ch); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [craneIds.join(',')]);

  if (!cur) return null;

  const width = progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });
  const sub = [ISSUE_AR[cur.issue] ?? 'مساعدة', cur.gov, cur.km != null ? cur.km.toFixed(1) + ' كم' : null].filter(Boolean).join(' • ');

  return (
    <Animated.View
      {...pan.panHandlers}
      pointerEvents="box-none"
      style={{ position: 'absolute', top: insets.top + 6, left: 12, right: 12, zIndex: 100, transform: [{ translateY: y }] }}
    >
      <View style={{ backgroundColor: C.surface, borderRadius: 18, borderWidth: 1, borderColor: C.line, overflow: 'hidden', shadowColor: '#0F172A', shadowOpacity: 0.22, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 12 }}>
        <View style={{ height: 3.5, backgroundColor: C.surface2 }}>
          <Animated.View style={{ height: '100%', width, backgroundColor: ACCENT }} />
        </View>
        <View style={{ padding: 14, gap: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <Text style={{ flex: 1, color: C.text, fontFamily: fontFor('800'), fontSize: 15 }} numberOfLines={1}>طلب سحب جديد قريب منك</Text>
            {cur.number != null && (
              <Text style={{ color: '#B45309', backgroundColor: '#FEF3C7', fontFamily: fontFor('700'), fontSize: 11, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, overflow: 'hidden' }}>#{cur.number}</Text>
            )}
          </View>
          <Text style={{ color: C.muted, fontFamily: fontFor('600'), fontSize: 12 }}>{sub}</Text>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 2 }}>
            <Pressable
              onPress={() => {
                const id = cur.id;
                hide();
                router.navigate({ pathname: '/(tabs)/driver', params: { req: id } } as never);
              }}
              style={({ pressed }) => ({ flex: 1, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: ACCENT, opacity: pressed ? 0.85 : 1 })}
            >
              <Text style={{ color: '#0F172A', fontFamily: fontFor('800'), fontSize: 13 }}>قبول / تقديم سعر</Text>
            </Pressable>
            <Pressable
              onPress={hide}
              style={({ pressed }) => ({ paddingHorizontal: 18, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: C.surface2, opacity: pressed ? 0.85 : 1 })}
            >
              <Text style={{ color: C.muted, fontFamily: fontFor('700'), fontSize: 13 }}>رفض</Text>
            </Pressable>
          </View>
          <View style={{ alignItems: 'center', paddingTop: 2 }}>
            <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: C.line }} />
          </View>
        </View>
      </View>
    </Animated.View>
  );
}
