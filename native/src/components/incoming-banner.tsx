import { router, usePathname } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IncomingOrderBanner, type IncomingOrderToast } from '@/components/IncomingOrderBanner';
import { registerPush, listenPushTaps } from '@/lib/driver-push';
import { useAuth } from '@/lib/auth';
import { GOVS, avatarUrl } from '@/lib/data';
import { supabase } from '@/lib/supabase';

const COUNT_MS = 18000;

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
 * - «عرض الطلب»: يفتح «الطلبات ← شغلي كسائق ← الجديدة» مباشرة.
 * - × أو انتهاء العدّاد: يخفي البانر، والطلب يبقى في «الجديدة».
 * - ما يظهر وهو داخل شاشة الطلبات (الطلب موجود أصلاً هناك).
 */
export function IncomingBanner() {
  const { session } = useAuth();
  const uid = session?.user.id;
  const insets = useSafeAreaInsets();
  const path = usePathname();
  const [craneIds, setCraneIds] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [cur, setCur] = useState<IncomingOrderToast | null>(null);
  const curRef = useRef<IncomingOrderToast | null>(null);
  const queue = useRef<IncomingOrderToast[]>([]);
  const seen = useRef<Set<string>>(new Set());
  const pathRef = useRef(path);
  pathRef.current = path;

  const setCurBoth = useCallback((a: IncomingOrderToast | null) => {
    curRef.current = a;
    setCur(a);
  }, []);

  const show = useCallback((a: IncomingOrderToast) => {
    if (curRef.current) queue.current.push(a);
    else setCurBoth(a);
  }, [setCurBoth]);

  // يسكّر البانر الحالي ويعرض اللي بعده بالطابور
  const dismiss = useCallback(() => {
    setCurBoth(queue.current.shift() ?? null);
  }, [setCurBoth]);

  const onPressView = useCallback(() => {
    dismiss();
    router.navigate({ pathname: '/orders', params: { view: 'incoming', t: String(Date.now()) } } as never);
  }, [dismiss]);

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
        supabase
          .from('requests')
          .select('id,number,issue,lat,lng,status,customer_id')
          .eq('id', rid)
          .maybeSingle()
          .then(async ({ data }) => {
            if (!data || data.status !== 'open') return;
            // الطلب معروض أصلاً داخل شاشة الطلبات
            if (pathRef.current === '/orders') return;
            const { data: prof } = data.customer_id
              ? await supabase.from('profiles').select('full_name,avatar_path').eq('id', data.customer_id).maybeSingle()
              : { data: null };
            const p2 = prof as { full_name?: string | null; avatar_path?: string | null } | null;
            show({
              id: rid,
              orderNumber: data.number ?? '—',
              customerName: p2?.full_name || 'زبون',
              customerAvatarUrl: p2?.avatar_path ? avatarUrl(p2.avatar_path) : null,
              areaLabel: nearestGov(data.lat, data.lng),
              distanceLabel: isFinite(km) ? km.toFixed(1) + ' كم' : undefined,
            });
          });
      });
    }
    ch.subscribe();
    return () => { supabase.removeChannel(ch); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [craneIds.join(',')]);

  return (
    <IncomingOrderBanner
      order={cur}
      onPressView={onPressView}
      onDismiss={dismiss}
      topOffset={insets.top + 6}
      durationMs={COUNT_MS}
    />
  );
}
