import { getPrefs, usePrefs } from '@/lib/prefs';
import { OwnerFeed } from '@/components/owner-feed';
import { useIsOwner } from '@/lib/owner';
import { SkeletonList } from '@/components/skeleton';
import { Icon } from '@/components/icon';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StripeRing } from '@/components/stripe-ring';
import { Alert, AppState, FlatList, Pressable, RefreshControl, Share, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from '@/lib/supabase';
import { CraneCard } from '@/components/crane-card';
import { FadeIn, Pulse } from '@/components/fx';
import { geoAlert, getFix, watchLocation } from '@/lib/geo';
import { GeoBanner } from '@/components/geo-banner';
import { HomeMap } from '@/components/home-map';
import { Select } from '@/components/select';
import { useBlocks } from '@/lib/blocks';
import { Btn, Card, Muted, T, rtl } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { contact } from '@/lib/contact';
import { Crane, distKm, fmtDist, GOVS } from '@/lib/data';
import { C, R, isDarkTheme } from '@/lib/theme';
import { HomeHeader } from '@/components/HomeHeader';
import { TOW_ISSUE, TOW_TYPES, TowTypeId, TowTypeSheet } from '@/components/tow-type-sheet';

type Pos = { latitude: number; longitude: number };
const BAGHDAD: Pos = { latitude: 33.3152, longitude: 44.3661 };
const NASIRIYAH: Pos = { latitude: 31.0444, longitude: 46.2569 };

export default function Home() {
  const insets = useSafeAreaInsets();
  const { session } = useAuth();
  const [pos, setPos] = useState<Pos | null>(null);
  const [src, setSrc] = useState<'default' | 'gps' | 'manual'>('default');
  const [cranes, setCranes] = useState<Crane[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState(false);
  const prefsNow = usePrefs();
  const [towType, setTowType] = useState<TowTypeId>('flatbed');
  const [sheetOpen, setSheetOpen] = useState(false);
  // لمس الخريطة يوقف تمرير الصفحة حتى تتحرك الخريطة بدل القائمة
  const [mapTouching, setMapTouching] = useState(false);
  const [recenterKey, setRecenterKey] = useState(0);
  const [gov, setGov] = useState('');
  const [hasReq, setHasReq] = useState(false);
  const [myCraneIds, setMyCraneIds] = useState<string[]>([]);
  const isOwner = useIsOwner();
  // كراينك أنت: ما نعرض دبوسك على الخريطة حتى ما يتداخل مع نقطة موقعك
  useEffect(() => {
    const uid = session?.user.id;
    if (!uid) { setMyCraneIds([]); return; }
    supabase.from('cranes').select('id').eq('owner_id', uid).then(({ data }) => setMyCraneIds((data ?? []).map((r: { id: string }) => r.id)));
  }, [session?.user.id]);
  const [shown, setShown] = useState(20);
  const { blocks, reload: reloadBlocks } = useBlocks();
  useFocusEffect(useCallback(() => { reloadBlocks(); AsyncStorage.getItem('sanad_active_req').then((v) => setHasReq(!!v)).catch(() => {}); }, []));

  const load = useCallback(async (p: Pos) => {
    setLoading(true); setErr(false);
    const { data, error } = await supabase.rpc('nearby_cranes', { p_lat: p.latitude, p_lng: p.longitude, p_radius_km: 2000, p_limit: 100 });
    if (error) {
      // بدون إنترنت: نعرض آخر قائمة محفوظة
      const raw = await AsyncStorage.getItem('sanad_cranes_cache').catch(() => null);
      let cached: Crane[] = [];
      try { cached = raw ? JSON.parse(raw) : []; } catch { /* */ }
      if (cached.length) setCranes(cached); else setErr(true);
    } else {
      setCranes((data ?? []) as Crane[]);
      AsyncStorage.setItem('sanad_cranes_cache', JSON.stringify(data ?? [])).catch(() => {});
    }
    setLoading(false);
  }, []);

  // الموقع المحفوظ يدوياً (آخر محافظة اختارها) = الاحتياط الصامت
  const applyLastGov = useCallback(async () => {
    const name = await AsyncStorage.getItem('sanad.lastGov').catch(() => null);
    const g = name ? GOVS.find((x) => x.name === name) : undefined;
    if (g) { const p = { latitude: g.lat, longitude: g.lng }; setPos(p); setSrc('manual'); load(p); return; }
    setPos(NASIRIYAH); setSrc('default'); load(NASIRIYAH);
  }, [load]);

  // quiet = true: بدون شريط خطأ (يُستخدم عند فتح الشاشة). الشريط يظهر فقط عند الضغط على «تحديد موقعي».
  const useGps = useCallback(async (quiet = false) => {
    try {
      const f = await getFix();
      const p = { latitude: f.latitude, longitude: f.longitude };
      setPos(p); setSrc('gps'); load(p);
      AsyncStorage.setItem('sanad_last_pos', JSON.stringify(p)).catch(() => {});
    } catch (e) {
      if (!quiet) geoAlert(e);
      applyLastGov();
    }
  }, [load, applyLastGov]);

  useEffect(() => {
    // نعرض آخر قائمة محفوظة فوراً (بدون شاشة فارغة) وبعدها نحدّثها من السيرفر
    AsyncStorage.getItem('sanad_cranes_cache').then((raw) => {
      try { const c = raw ? (JSON.parse(raw) as Crane[]) : []; if (c.length) { setCranes((x) => (x.length ? x : c)); setLoading(false); } } catch { /* */ }
    }).catch(() => {});
  }, []);
  useEffect(() => { setShown(20); }, [pos]);

  // مراقبة مستمرة مثل تطبيقات الملاحة: أول موقع يوصل فوراً، ونحمّل الكرينات عند أول موقع وعند تحرّك أكثر من كيلومتر
  const watchStop = useRef<(() => void) | null>(null);
  const lastLoaded = useRef<Pos | null>(null);
  const startWatch = useCallback(async () => {
    if (watchStop.current) return;
    watchStop.current = await watchLocation((f) => {
      const p = { latitude: f.latitude, longitude: f.longitude };
      setPos(p); setSrc('gps');
      AsyncStorage.setItem('sanad_last_pos', JSON.stringify(p)).catch(() => {});
      const prev = lastLoaded.current;
      if (!prev || distKm(prev, { lat: p.latitude, lng: p.longitude }) > 1) { lastLoaded.current = p; load(p); }
    });
  }, [load]);
  const stopWatch = useCallback(() => { watchStop.current?.(); watchStop.current = null; }, []);

  useEffect(() => {
    // أول فتح: نرجع لآخر موقع حقيقي محفوظ (ما نفتح على بغداد)، وإذا ما في شي نفتح على الناصرية
    AsyncStorage.getItem('sanad_last_pos').then((raw) => {
      let p: Pos | null = null;
      try { p = raw ? (JSON.parse(raw) as Pos) : null; } catch { p = null; }
      if (p && Number.isFinite(p.latitude) && Number.isFinite(p.longitude)) { setPos(p); setSrc('gps'); load(p); }
      else { setPos(NASIRIYAH); setSrc('default'); load(NASIRIYAH); }
    }).catch(() => { setPos(NASIRIYAH); setSrc('default'); load(NASIRIYAH); });
    Location.getForegroundPermissionsAsync().then((p) => {
      if (p.status === 'granted') startWatch(); else applyLastGov();
    }).catch(() => applyLastGov());
    const sub = AppState.addEventListener('change', (st) => { if (st === 'active') startWatch(); else stopWatch(); });
    return () => { sub.remove(); stopWatch(); };
  }, [load, startWatch, stopWatch, applyLastGov]);

  const chooseGov = (name: string) => {
    const g = GOVS.find((x) => x.name === name);
    if (!g) return;
    setGov(name);
    AsyncStorage.setItem('sanad.lastGov', name).catch(() => {});
    const p = { latitude: g.lat, longitude: g.lng };
    setPos(p); setSrc('manual'); load(p);
  };

  const list = useMemo(() => {
    const me = pos ?? BAGHDAD;
    let a = cranes.filter((c) => !blocks[c.id]).map((c) => ({ c, d: distKm(me, c) }));
    if (prefsNow.hideTrial) a = a.filter((x) => !x.c.is_demo);
    a.sort((x, y) => ((x.c.status === 'available' ? 0 : 1) - (y.c.status === 'available' ? 0 : 1)) || x.d - y.d);
    return a;
  }, [cranes, pos, blocks, prefsNow.hideTrial]);

  const go = () => router.push('/login');
  const call = (c: Crane, how: 'tel' | 'wa') => contact(c, how, src === 'default' ? null : pos, !!session, go);
  const route = (c: Crane) => router.push({ pathname: '/route', params: { lat: String(c.lat), lng: String(c.lng), name: c.name } });
  const towName = TOW_TYPES.find((t) => t.id === towType)?.name ?? '';
  const request = () => {
    if (!session) return go();
    router.push({ pathname: '/request', params: { issue: TOW_ISSUE[towType], towType } });
  };
  const shareLoc = () => {
    if (!pos || src === 'default') { Alert.alert('حدّد موقعك أولاً', 'اضغط «تحديد موقعي» أو اختر محافظتك.'); return; }
    Share.share({ message: 'موقعي: https://maps.google.com/?q=' + pos.latitude.toFixed(6) + ',' + pos.longitude.toFixed(6) + '\n(من تطبيق سند جايك)' }).catch(() => {});
  };

  const header = (
    <View style={{ gap: 12 }}>
      <HomeHeader
        isDark={isDarkTheme()}
        isDriver={false}
        nearbyCranesCount={list.filter((x) => x.c.status === 'available').length}
        nearbyBusyCount={list.filter((x) => x.c.status !== 'available').length}
        cityName={gov || null}
        onPressCustomerChip={() => { setRecenterKey((k) => k + 1); useGps(); }}
      />

      <GeoBanner onRetry={() => useGps()} />

      {/* الخريطة (زر إعادة التمركز داخلها) */}
      <View style={{ borderRadius: R.md, overflow: 'hidden' }} onTouchStart={() => setMapTouching(true)} onTouchEnd={() => setMapTouching(false)} onTouchCancel={() => setMapTouching(false)}>
        {pos ? <HomeMap pos={pos} src={src} cranes={list.map((x) => x.c).filter((c) => !myCraneIds.includes(c.id))} recenterKey={recenterKey} onRecenter={() => { setRecenterKey((k) => k + 1); useGps(); }} /> : <View style={{ height: 260, backgroundColor: C.surface2 }} />}
      </View>

      {/* بطاقة الطلب */}
      <Card style={{ gap: 10 }}>
        <Pressable onPress={() => setSheetOpen(true)} accessibilityRole="button" accessibilityLabel="نوع السحب" style={[rtl.row, { alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10, paddingHorizontal: 12, borderRadius: 13, borderWidth: 1, borderColor: C.line, backgroundColor: C.surface2 }]}>
          <T style={{ fontSize: 20, fontWeight: '800', color: C.muted }}>‹</T>
          <View style={{ alignItems: 'flex-end', flex: 1, gap: 2 }}>
            <Muted style={{ fontSize: 12 }}>نوع السحب</Muted>
            <T style={{ fontWeight: '800', fontSize: 15 }}>{towName}</T>
          </View>
        </Pressable>
        {!isOwner && (
          <Pulse>
            <Pressable onPress={request} accessibilityRole="button" style={{ height: 45, borderRadius: 13, backgroundColor: '#FFC93C', alignItems: 'center', justifyContent: 'center' }}>
              <T style={{ color: '#14171A', fontWeight: '800', fontSize: 16 }}>اطلب سحب الآن</T>
            </Pressable>
          </Pulse>
        )}
        <View style={[rtl.row, { gap: 8, flexWrap: 'wrap' }]}>
          {hasReq && !!session && <Btn label="طلبك الحالي" kind="secondary" small onPress={() => router.push('/request')} style={{ flexGrow: 1 }} />}
          <Btn label="طوارئ SOS" kind="danger" small onPress={() => router.push('/sos')} style={{ flexGrow: 1 }} />
          <Btn label="شنو أسوي؟" kind="secondary" small onPress={() => router.push('/guide')} style={{ flexGrow: 1 }} />
          <Btn label="أرسل موقعي" kind="secondary" small onPress={shareLoc} style={{ flexGrow: 1 }} />
        </View>
      </Card>

      <View style={[rtl.row, { gap: 8, alignItems: 'center', flexWrap: 'wrap' }]}>
        <T style={{ fontSize: 17, fontWeight: '800' }}>السواقين القريبين</T>
        <Muted style={{ fontSize: 13 }}>{list.length} كرين</Muted>
        <View style={{ flex: 1, minWidth: 150 }}>
          <Select label="المحافظة" value={gov} allLabel="اختر محافظتك" options={GOVS.map((g) => g.name)} onChange={chooseGov} />
        </View>
      </View>
    </View>
  );

  const [refreshing, setRefreshing] = useState(false);
  const doRefresh = async () => { setRefreshing(true); try { if (pos) await load(pos); } catch { /* */ } finally { setRefreshing(false); } };

  if (isOwner) return <OwnerFeed top={pos ? <HomeMap pos={pos} src={src} cranes={list.map((x) => x.c)} height={240} /> : undefined} />;

  return (
    <>
    <FlatList
      scrollEnabled={!mapTouching}
      nestedScrollEnabled
      style={{ backgroundColor: C.bg }}
      contentContainerStyle={{ maxWidth: 640, width: '100%', alignSelf: 'center', padding: 16, paddingTop: insets.top + 12, paddingBottom: 170, gap: 10 }}
      data={list.slice(0, shown)}
      onEndReachedThreshold={0.6}
      onEndReached={() => { if (shown < list.length) setShown((n) => n + 20); }}
      ListFooterComponent={shown < list.length ? <Btn label={'عرض المزيد (' + (list.length - shown) + ')'} kind="secondary" onPress={() => setShown((n) => n + 20)} /> : undefined}
      keyExtractor={(x) => x.c.id}
      ListHeaderComponent={header}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={doRefresh} tintColor="transparent" colors={['transparent']} progressBackgroundColor="transparent" />}
      ListEmptyComponent={loading ? <SkeletonList n={4} /> : (
        <View style={{ alignItems: 'center', gap: 10, marginTop: 20 }}>
          <Muted style={{ textAlign: 'center' }}>{err ? 'تعذّر تحميل الكرينات. تأكد من الإنترنت.' : 'ما كو كرينات مسجّلة قريبة منك.'}</Muted>
          {err ? <Btn label="إعادة المحاولة" kind="secondary" onPress={() => pos && load(pos)} /> : null}
        </View>
      )}
      renderItem={({ item: x, index }) => (
        <FadeIn delay={Math.min(index, 8) * 60}><CraneCard c={x.c} d={x.d} onCall={() => call(x.c, 'tel')} onWa={() => call(x.c, 'wa')} onRoute={() => route(x.c)} onOpen={() => router.push('/crane/' + x.c.id)} onRequest={isOwner ? undefined : () => (session ? router.push({ pathname: '/request', params: { craneId: x.c.id, issue: TOW_ISSUE[towType], towType } }) : go())} /></FadeIn>
      )}
    />
    <TowTypeSheet visible={sheetOpen} value={towType} onPick={setTowType} onClose={() => setSheetOpen(false)} />
    <StripeRing visible={refreshing} />
    </>
  );
}
