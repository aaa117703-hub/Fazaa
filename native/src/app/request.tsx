import AsyncStorage from '@react-native-async-storage/async-storage';
import { CustomerOffers } from '@/components/bidding';
import { OrderChat } from '@/components/order-chat';
import { StarPicker } from '@/components/stars';
import { CancelSheet, CUSTOMER_REASONS } from '@/components/cancel-reason';
import * as Location from 'expo-location';
import { BackBar } from '@/components/back-bar';
import { router, useLocalSearchParams } from 'expo-router';
import { dial } from '@/lib/contact';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Image, Linking, Pressable, ScrollView, Share, TextInput, View } from 'react-native';
import { Camera, GeoJSONSource, Layer, Map as MapLibre } from '@maplibre/maplibre-react-native';
import { IRAQ_MAX_BOUNDS, lngLat, pointsGeo, toLatLng, useMapStyle, zoomForSpan } from '@/lib/iraq-map';
import { MapCredit } from '@/components/MapPins';
import { AutoLocationCard } from '@/components/AutoLocationCard';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from '@/components/icon';
import { Btn, Card, Muted, T, rtl } from '@/components/ui';
import { askBlock } from '@/lib/blocks';
import { distKm, GOVS } from '@/lib/data';
import { report } from '@/lib/report';
import { useLive } from '@/lib/live';
import { supabase } from '@/lib/supabase';
import { pickOrderPhoto, uploadOrderPhoto } from '@/lib/order-photo';
import { C, fontFor, isDarkTheme, R } from '@/lib/theme';

export const AK = 'sanad_active_req';
// أعمدة صريحة بدل select('*'): الحقول اللي تستخدمها الشاشة بس
const REQ_COLS = 'id,number,status,issue,lat,lng,destination,accepted_crane_id,agreed_price,arrived_at,cancel_reason,cancelled_by';
const ISSUES: [string, string][] = [['tow', 'عطل كامل — أحتاج سحب'], ['battery', 'بطارية'], ['tire', 'إطار'], ['fuel', 'وقود'], ['locked', 'مفاتيح داخل السيارة'], ['accident', 'حادث'], ['other', 'شي ثاني']];
const ISSUE_SHORT: Record<string, string> = { tow: 'سحب', battery: 'بطارية', tire: 'إطار', fuel: 'وقود', locked: 'مفاتيح', accident: 'حادث', other: 'أخرى' };
const issueName = (k: string) => (ISSUES.find((i) => i[0] === k) ?? [0, k])[1];

type Req = { cancel_reason?: string | null; cancelled_by?: string | null; arrived_at?: string | null; id: string; number?: number; status: string; issue: string; lat: number; lng: number; accepted_crane_id: string | null; destination?: string | null; agreed_price?: number | null };
type Info = { id: string; name: string; type: string; verified: boolean; phone: string };
type Trk = { lat: number | null; lng: number | null } | null;

const BAGHDAD = { latitude: 33.3152, longitude: 44.3661 };
const NASIRIYAH = { latitude: 31.0444, longitude: 46.2569 }; // ذي قار: الافتراضي إذا ما في اختيار سابق
const LAST_GOV_KEY = 'sanad.lastGov';
const inp = { fontFamily: fontFor('400'), backgroundColor: C.surface2, color: C.text, borderRadius: 13, height: 42, paddingHorizontal: 14, paddingVertical: 0, fontSize: 15, textAlign: 'right' as const, borderWidth: 1, borderColor: C.line };
const waNum = (p: string) => { let d = p.replace(/\D/g, ''); if (d.startsWith('00')) d = d.slice(2); if (d.startsWith('964')) return d; if (d.startsWith('0')) d = d.slice(1); return '964' + d; };

export default function Request() {
  const insets = useSafeAreaInsets();
  const { craneId, issue: issueParam } = useLocalSearchParams<{ craneId?: string; issue?: string }>();
  const [active, setActive] = useState<{ id: string; targets: number | null } | null | undefined>(undefined);
  useEffect(() => { AsyncStorage.getItem(AK).then((v) => setActive(v ? JSON.parse(v) : null)).catch(() => setActive(null)); }, []);
  if (active === undefined) return <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center' }}><ActivityIndicator color={C.accent} /></View>;
  const wrap = (c: React.ReactNode) => <ScrollView automaticallyAdjustKeyboardInsets style={{ backgroundColor: C.bg }} contentContainerStyle={{ maxWidth: 640, width: '100%', alignSelf: 'center', padding: 16, paddingTop: Math.max(insets.top, 12) + 8, paddingBottom: insets.bottom + 30, gap: 12 }} keyboardShouldPersistTaps="handled">{c}</ScrollView>;
  if (!active) return wrap(<Form craneId={craneId} issueParam={issueParam} onSent={(a) => { AsyncStorage.setItem(AK, JSON.stringify(a)).catch(() => {}); setActive(a); }} />);
  return wrap(<Track a={active} onReset={() => { AsyncStorage.removeItem(AK).catch(() => {}); setActive(null); }} />);
}

// مفتاح تكرار لكل نموذج: إذا ضغط الزبون مرتين أو انقطع الاتصال وأعاد المحاولة، السيرفر يرجّع نفس الطلب بدل ما ينشئ ثاني
const newKey = () => 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { const r = (Math.random() * 16) | 0; return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16); });

function Form({ craneId, issueParam, onSent }: { craneId?: string; issueParam?: string; onSent: (a: { id: string; targets: number | null }) => void }) {
  const mapStyleUrl = useMapStyle(isDarkTheme());
  const [photo, setPhoto] = useState<string | null>(null);
  const [issue, setIssue] = useState(ISSUES.some((i) => i[0] === issueParam) ? String(issueParam) : 'tow');
  const [dest, setDest] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const clientKey = useRef(newKey());
  const [pin, setPin] = useState<{ latitude: number; longitude: number } | null>(null);
  const [pinOk, setPinOk] = useState(false);
  const [locNote, setLocNote] = useState('جاري تحديد موقعك…');
  const [mapOpen, setMapOpen] = useState(false);
  // الخريطة: الكاميرا تتحرك بـ anchor (عند أول موقع/الاحتياطي)، والدبوس يتبع مركز الخريطة بعد كل تحريك
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const mapObj = useRef<any>(null);
  const [anchor, setAnchor] = useState<{ latitude: number; longitude: number }>(NASIRIYAH);
  const [zoom, setZoom] = useState(11);
  const anchorCenter = useMemo(() => lngLat(anchor), [anchor.latitude, anchor.longitude]); // ثابت القيمة: ما نعيد تحريك الكاميرا عند كل تحديث
  // تحديد سريع وبدون حجب: آخر موقع معروف، ثم قراءة متوازنة بمهلة 9 ثواني، وإذا فشل كله نستخدم بغداد والزبون يحرّك الدبوس
  useEffect(() => {
    let off = false;
    // آخر إحداثيات وصلت من GPS (أو آخر موقع معروف)، حتى ما يرجع الاحتياطي ويكتب فوقها
    let chosen: { latitude: number; longitude: number } | null = null;
    const go = (c: { latitude: number; longitude: number }) => {
      if (off) return; chosen = c; setPin(c); setPinOk(true); setLocNote('حرّك الخريطة وثبّت الدبوس على موقعك');
      setAnchor(c);
      setZoom(14);
    };
    (async () => {
      let got = false;
      try {
        const last = await Location.getLastKnownPositionAsync({ maxAge: 60 * 60 * 1000 }).catch(() => null);
        if (last) { go({ latitude: last.coords.latitude, longitude: last.coords.longitude }); got = true; }
        let perm = await Location.getForegroundPermissionsAsync().catch(() => ({ status: 'denied' as const }));
        if (perm.status !== 'granted') perm = await Location.requestForegroundPermissionsAsync().catch(() => ({ status: 'denied' as const }));
        if (perm.status !== 'granted') { if (!off) setLocNote('الموقع مو مفعّل. حرّك الخريطة وثبّت الدبوس على مكانك.'); }
        else {
          const r = await Promise.race([Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }), new Promise<null>((res) => setTimeout(() => res(null), 9000))]);
          if (r) { go({ latitude: r.coords.latitude, longitude: r.coords.longitude }); got = true; }
          else if (!off && !got) setLocNote('ما قدرنا نحدد موقعك بسرعة. حرّك الخريطة وثبّت الدبوس.');
        }
      } catch { if (!off) setLocNote('حرّك الخريطة وثبّت الدبوس على موقعك.'); }
      // إذا ما وصل GPS: نرجع لآخر محافظة اختارها الزبون، وإلا ذي قار
      let fb = NASIRIYAH;
      try { const raw = await AsyncStorage.getItem(LAST_GOV_KEY); if (raw) { const v = JSON.parse(raw); if (Number.isFinite(v?.latitude) && Number.isFinite(v?.longitude)) fb = v; } } catch { /* ما نوقف الطلب */ }
      if (!off) { const start = chosen ?? fb; setPin((p) => p ?? start); if (!chosen) setAnchor(fb); }
    })();
    return () => { off = true; };
  }, []);
  const [est, setEst] = useState<{ min: number; max: number } | null>(null);
  useEffect(() => { let off = false; supabase.rpc('estimate_price', { p_issue: issue, p_tow_type: null, p_km: null }).then(({ data }) => { if (!off) setEst((data as { min: number; max: number } | null) ?? null); }, () => {}); return () => { off = true; }; }, [issue]);
  const send = async () => {
    if (busy) return;
    setBusy(true); setErr('');
    let ok = false;
    try {
      // الموقع من الدبوس على الخريطة (اللي يحركه الزبون)، ما نوقف الإرسال بسبب GPS
      const p = pin ?? NASIRIYAH;
      const { data, error } = await supabase.rpc('create_request_once', { p_client_key: clientKey.current, p_lat: p.latitude, p_lng: p.longitude, p_issue: issue, p_destination: dest.trim() || null, p_note: note.trim() || null, p_crane_id: craneId || null });
      if (error) throw error;
      const r = data as { request_id: string; targets: number | null; duplicate?: boolean };
      // إذا كان الطلب مكرراً (نفس المفتاح)، الإشعار والمعالجة سبق تنفيذها: ما نرسلها مرة ثانية
      if (!r.duplicate) supabase.functions.invoke('notify', { body: { kind: 'new_request', request_id: r.request_id } }).catch(() => {});
      // الوجهة نص: نحوّلها لإحداثيات بالخلفية (إذا فشل، الطلب يمشي عادي والمسافة تبين «—»)
      if (dest.trim()) {
        supabase.functions.invoke('geocode', { body: { text: dest.trim() } })
          .then(({ data }) => { const g = data as { lat?: number; lng?: number } | null; if (g && typeof g.lat === 'number' && typeof g.lng === 'number') return supabase.rpc('set_request_destination', { p_request_id: r.request_id, p_lat: g.lat, p_lng: g.lng }); })
          .catch(() => {});
      }
      // صورة مكان السيارة (اختيارية): ترفع بالخلفية بعد نجاح الطلب، ما تعطّل الإرسال
      if (photo && !r.duplicate) uploadOrderPhoto(r.request_id, photo).catch(() => {});
      ok = true;
      onSent({ id: r.request_id, targets: r.targets });
    } catch (e) { setErr((e as { message?: string })?.message?.includes('limit') ? 'طلبات كثيرة. انتظر شوي.' : 'تعذّر إرسال الطلب. جرّب مرة ثانية.'); }
    finally { if (!ok) setBusy(false); }
  };
  return (
    <>
      <BackBar /><T style={{ fontSize: 24, fontWeight: '800' }}>سيارتي تعطلت</T>
      <Muted>{craneId ? 'راح يوصل طلبك لهذا الكرين مباشرة، وتتفاوض وياه على السعر داخل التطبيق.' : 'راح نرسل طلبك لأقرب 5 سائقين مناسبين لمشكلتك. أول واحد يقبل يتواصل وياك.'}</Muted>
      <View style={{ gap: 8 }}>
        <Pressable onPress={async () => { const u = await pickOrderPhoto(false); if (u) setPhoto(u); }} accessibilityRole="button" style={{ height: 42, borderRadius: 13, borderWidth: 1, borderStyle: 'dashed', borderColor: C.line, backgroundColor: C.surface2, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 12 }}>
          <Icon name="camera" size={17} />
          <T style={{ fontWeight: '700', fontSize: 14 }}>{photo ? 'غيّر صورة مكان السيارة' : 'أضف صورة لمكان السيارة (اختياري)'}</T>
        </Pressable>
        {photo && <View style={{ gap: 6 }}><Image source={{ uri: photo }} style={{ width: '100%', height: 140, borderRadius: 14 }} resizeMode="cover" /><Btn label="إزالة الصورة" kind="secondary" small onPress={() => setPhoto(null)} /></View>}
      </View>
      <View style={{ gap: 8 }}><Muted>شنو المشكلة؟</Muted>
        <View style={[rtl.row, { flexWrap: 'wrap', gap: 8 }]}>
          {ISSUES.map(([k]) => (
            <Pressable key={k} onPress={() => setIssue(k)} accessibilityRole="button" accessibilityLabel={ISSUE_SHORT[k]} style={{ height: 36, flexDirection: 'row-reverse', alignItems: 'center', gap: 6, paddingHorizontal: 12, borderRadius: 18, backgroundColor: issue === k ? 'rgba(255,201,60,0.16)' : C.surface2, borderWidth: 1, borderColor: issue === k ? C.accent : C.line }}>
              <Icon name={k as IconName} size={15} />
              <T style={{ fontSize: 12.5, fontWeight: issue === k ? '800' : '600', color: issue === k ? C.accent : C.text }}>{ISSUE_SHORT[k]}</T>
            </Pressable>
          ))}
        </View>
        <Muted style={{ fontSize: 12.5 }}>{issueName(issue)}</Muted>
        {!!est && <Card style={{ gap: 2 }}><T style={{ fontWeight: '800' }}>سعر تقديري: {est.min.toLocaleString('en-US')} – {est.max.toLocaleString('en-US')} د.ع</T><Muted style={{ fontSize: 12 }}>سعر تقديري، والسعر النهائي يتم الاتفاق عليه مع السائق.</Muted></Card>}</View>
      <View style={{ gap: 8 }}>
        <Muted>موقعك</Muted>
        <AutoLocationCard isDark={isDarkTheme()} locationLabel={pinOk ? 'الدبوس على موقعك الحالي' : null} loading={!pin} onEditPress={() => setMapOpen((v) => !v)} />
        {mapOpen && (
          <View style={{ gap: 8 }}>
        <View style={{ height: 220, borderRadius: R.md, overflow: 'hidden', borderWidth: 1, borderColor: C.line }}>
          <MapLibre
            ref={mapObj}
            style={{ flex: 1 }}
            mapStyle={mapStyleUrl}
            attribution={false}
            logo={false}
            compass={false}
            onRegionDidChange={() => {
              Promise.resolve(mapObj.current?.getCenter?.()).then((c: unknown) => {
                const p = toLatLng(c);
                if (p) { setPin(p); setPinOk(false); }
              }).catch(() => {});
            }}>
            <Camera center={anchorCenter} zoom={zoom} maxBounds={IRAQ_MAX_BOUNDS} minZoom={5.5} duration={400} />
          </MapLibre>
          <MapCredit />
          <View pointerEvents="none" style={{ position: 'absolute', left: '50%', top: '50%', marginLeft: -16, marginTop: -32 }}>
            <Icon name="pin" size={32} />
          </View>
        </View>
        <Muted style={{ fontSize: 12.5 }}>{locNote}</Muted>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, flexDirection: 'row-reverse' }}>
          {[...GOVS].sort((x, y) => (x.name.includes('ذي قار') ? -1 : 0) - (y.name.includes('ذي قار') ? -1 : 0)).map((g) => (
            <Pressable key={g.name} accessibilityRole="button" onPress={() => { const c = { latitude: g.lat, longitude: g.lng }; AsyncStorage.setItem(LAST_GOV_KEY, JSON.stringify(c)).catch(() => {}); setPin(c); setPinOk(false); setLocNote('الدبوس على ' + g.name + '. حرّكه لمكانك الدقيق ثم أكّد.'); setAnchor(c); setZoom(11); }} style={{ paddingVertical: 7, paddingHorizontal: 12, borderRadius: 99, borderWidth: 1, borderColor: C.line, backgroundColor: C.surface }}>
              <T style={{ fontSize: 12.5, fontWeight: '700' }}>{g.name}</T>
            </Pressable>
          ))}
        </ScrollView>
            <Btn label={pinOk ? 'تم تأكيد الموقع ✓' : 'تأكيد الموقع'} kind="secondary" onPress={() => setPinOk(true)} />
          </View>
        )}
      </View>
      <View style={{ gap: 6 }}><Muted>وين تريد توصل؟ (اختياري)</Muted><TextInput value={dest} onChangeText={setDest} maxLength={80} placeholder="مثال: ورشة بالحي الصناعي" placeholderTextColor={C.muted} style={inp} /></View>
      <View style={{ gap: 6 }}><Muted>ملاحظة (اختياري)</Muted><TextInput value={note} onChangeText={setNote} maxLength={140} placeholder="مثال: السيارة على الطريق الدولي" placeholderTextColor={C.muted} style={inp} /></View>
      {!!err && <T style={{ color: C.danger }}>{err}</T>}
      <Btn label={busy ? 'جاري الإرسال…' : 'أرسل الطلب'} disabled={busy} onPress={send} />
      <Btn label="إلغاء" kind="secondary" onPress={() => router.back()} />
    </>
  );
}

function Track({ a, onReset }: { a: { id: string; targets: number | null }; onReset: () => void }) {
  const mapStyleUrl = useMapStyle(isDarkTheme());
  const [r, setR] = useState<Req | null>(null);
  const [crane, setCrane] = useState<Info | null>(null);
  const [trk, setTrk] = useState<Trk>(null);
  const [askCancel, setAskCancel] = useState(false);
  const [shareTok, setShareTok] = useState('');
  const prev = useRef('');
  const prevArr = useRef<boolean | null>(null);
  const poll = useCallback(async () => {
    const { data } = await supabase.from('requests').select(REQ_COLS).eq('id', a.id).maybeSingle();
    if (!data) { onReset(); return; }
    const q = data as Req;
    if (q.accepted_crane_id && ['accepted', 'completed'].includes(q.status)) {
      const [cr, ct] = await Promise.all([
        supabase.from('cranes').select('id,name,type,verified').eq('id', q.accepted_crane_id).maybeSingle(),
        supabase.from('crane_contacts').select('phone').eq('crane_id', q.accepted_crane_id).maybeSingle(),
      ]);
      if (cr.data) setCrane({ ...(cr.data as Omit<Info, 'phone'>), phone: (ct.data as { phone?: string } | null)?.phone ?? '' });
    }
    if (q.status === 'accepted') { const t = await supabase.rpc('track_request', { p_request_id: q.id }); setTrk((t.data as Trk) ?? null); }
    if (prev.current && prev.current !== q.status && q.status === 'accepted') Alert.alert('كرين قبل طلبك!', 'اتصل بالسائق وتفاهم على السعر.');
    if (q.arrived_at && prevArr.current === false) Alert.alert('وصل الكرين!', 'السائق وصل لموقعك.');
    prevArr.current = !!q.arrived_at;
    prev.current = q.status;
    setR(q);
  }, [a.id, onReset]);
  const accepted = r?.status === 'accepted';
  useLive(() => { poll().catch(() => {}); });
  // الاستطلاع احتياطي فقط (التحديث الفوري من realtime). أثناء الطلب المقبول نحدّث موقع الكرين كل 15 ثانية.
  useEffect(() => { poll().catch(() => {}); const t = setInterval(() => poll().catch(() => {}), accepted ? 15000 : 30000); return () => clearInterval(t); }, [poll, accepted]);
  useEffect(() => { if (accepted) supabase.rpc('make_request_link', { p_request: a.id }).then((x) => { if (typeof x.data === 'string') setShareTok(x.data); }, () => {}); }, [accepted, a.id]);

  if (!r) return <ActivityIndicator color={C.accent} style={{ marginTop: 40 }} />;
  const SC: Record<string, [string, string]> = { open: [C.warn, 'قيد البحث'], accepted: [C.ok, 'مؤكد'], completed: ['#60A5FA', 'مكتمل'], cancelled: [C.danger, 'ملغي'], expired: [C.danger, 'منتهي'] };
  const [col, lbl] = SC[r.status] ?? [C.muted, r.status];
  const idx = ({ open: 0, accepted: 1, completed: 2 } as Record<string, number>)[r.status];
  const head = (
    <>
      <View style={[rtl.row, { gap: 8 }]}>
        <T style={{ fontSize: 20, fontWeight: '800', flex: 1 }}>طلب #{r.number ?? ''}</T>
        <View style={{ paddingHorizontal: 12, paddingVertical: 4, borderRadius: R.pill, backgroundColor: col + '29' }}><T style={{ color: col, fontWeight: '800' }}>{lbl}</T></View>
      </View>
      {idx != null && (
        <View style={[rtl.row, { gap: 6 }]}>
          {['أُرسل', 'انقبل', 'اكتمل'].map((t, k) => (
            <View key={t} style={{ flex: 1, gap: 4 }}><View style={{ height: 5, borderRadius: 3, backgroundColor: k <= idx ? C.accent : C.surface2 }} /><Muted style={{ textAlign: 'center', fontSize: 12 }}>{t}</Muted></View>
          ))}
        </View>
      )}
      <Muted>{issueName(r.issue)}{r.destination ? ' · إلى: ' + r.destination : ''}</Muted>
    </>
  );
  const cancel = async (reason: string) => { const { error } = await supabase.rpc('cancel_request', { p_request_id: r.id, p_reason: reason }); setAskCancel(false); if (error) Alert.alert('خطأ', 'تعذّر إلغاء الطلب.'); else onReset(); };
  const confirmDone = async (id: string, done: boolean) => { const { error } = await supabase.rpc('customer_confirm', { p_request_id: id, p_done: done }); if (error) Alert.alert('خطأ', 'تعذّر تأكيد الطلب.'); };
  const sheet = <CancelSheet visible={askCancel} title="ليش تلغي الطلب؟" reasons={CUSTOMER_REASONS} onClose={() => setAskCancel(false)} onConfirm={cancel} />;

  if (r.status === 'open') return (<>{head}<CustomerOffers requestId={r.id} onAccepted={() => { poll().catch(() => {}); }} /><OrderChat requestId={r.id} role="customer" orderNumber={r.number ?? undefined} /><Card style={{ gap: 6 }}><T style={{ fontWeight: '800', fontSize: 17 }}>نبحث لك عن كرين…</T><Muted>{a.targets === 0 ? 'ما لقينا كرين متاح حالياً قريب منك. جرّب بعد شوي أو غيّر موقعك من الخريطة.' : `أرسلنا طلبك إلى ${a.targets ?? 'أقرب'} كرين. الطلب ينتهي بعد 15 دقيقة إذا ما انقبل.`}</Muted><ActivityIndicator color={C.accent} /></Card><Btn label="إلغاء الطلب" kind="danger" onPress={() => setAskCancel(true)} />{sheet}<Btn label="إخفاء (الطلب يبقى شغال)" kind="secondary" onPress={() => router.back()} /></>);
  if (r.status === 'accepted') {
    const me = { latitude: r.lat, longitude: r.lng };
    const has = trk && trk.lat != null && trk.lng != null;
    const d = has ? distKm(me, { lat: trk!.lat!, lng: trk!.lng! }) : null;
    const wa = crane?.phone ? 'https://wa.me/' + waNum(crane.phone) + '?text=' + encodeURIComponent('السلام عليكم، أنا صاحب الطلب المرقم #' + (r.number ?? '') + '.' + (shareTok ? '\nموقعي (يفتح داخل سند جايك): https://fazaa.aaa117703.workers.dev/r.html?t=' + shareTok : '')) : '';
    return (
      <>{head}
        <Card style={{ gap: 8, backgroundColor: 'rgba(61,214,140,0.10)', borderColor: 'rgba(61,214,140,0.35)' }}>
          <T style={{ fontWeight: '800', fontSize: 17 }}>انقبل طلبك</T>
          <T style={{ fontSize: 20, fontWeight: '800', color: C.accent }}>{crane?.name ?? 'كرين'}{crane?.verified ? ' ✓' : ''}</T>
          {r.agreed_price ? <T style={{ color: C.ok, fontWeight: '800' }}>السعر المتفق عليه: {r.agreed_price.toLocaleString('en-US')} د.ع</T> : null}
          <Muted>{crane?.type} — {r.agreed_price ? 'اتصل وتفاهم على وقت الوصول.' : 'اتصل وتفاهم على السعر ووقت الوصول.'}</Muted>
          {!!r.arrived_at && <View style={{ alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 5, borderRadius: R.pill, backgroundColor: C.ok + '29' }}><T style={{ color: C.ok, fontWeight: '800' }}>وصل الكرين ✓</T></View>}
          {has ? (
            <>
              <View style={{ height: 200, borderRadius: R.md, overflow: 'hidden' }}>
                <MapLibre
                  style={{ flex: 1 }}
                  mapStyle={mapStyleUrl}
                  attribution={false}
                  logo={false}
                  compass={false}>
                  <Camera
                    center={lngLat({ latitude: (r.lat + trk!.lat!) / 2, longitude: (r.lng + trk!.lng!) / 2 })}
                    zoom={zoomForSpan(Math.max(Math.abs(r.lat - trk!.lat!), Math.abs(r.lng - trk!.lng!)))}
                    maxBounds={IRAQ_MAX_BOUNDS}
                    minZoom={5.5}
                    duration={400}
                  />
                  <GeoJSONSource id="me-pt" data={pointsGeo([me])}>
                    <Layer id="me-pt-circle" type="circle" style={{ circleRadius: 8, circleColor: '#F97316', circleStrokeWidth: 3, circleStrokeColor: '#FFFFFF' }} />
                  </GeoJSONSource>
                  <GeoJSONSource id="crane-pt" data={pointsGeo([{ latitude: trk!.lat!, longitude: trk!.lng! }])}>
                    <Layer id="crane-pt-circle" type="circle" style={{ circleRadius: 8, circleColor: '#FFC93C', circleStrokeWidth: 3, circleStrokeColor: '#FFFFFF' }} />
                  </GeoJSONSource>
                </MapLibre>
                <MapCredit />
              </View>
              <Muted>{d! < 0.15 ? 'السائق وصل أو قريب جداً' : 'يبعد ' + d!.toFixed(1) + ' كم · يصل تقريباً خلال ' + Math.max(1, Math.round((d! / 35) * 60)) + ' دقيقة'}</Muted>
            </>
          ) : <Muted>الموقع المباشر للسائق يظهر هنا لما يفتح تطبيقه.</Muted>}
          {!!crane?.phone && (
            <>
              <Btn label="اتصل بالسائق" onPress={() => dial(crane.name, crane.phone, wa)} />
              <View style={[rtl.row, { gap: 8 }]}>
                <Btn label="واتساب + موقعي" kind="secondary" style={{ flex: 1 }} onPress={() => Linking.openURL(wa).catch(() => {})} />
                <Btn label="مشاركة الرقم" kind="secondary" style={{ flex: 1 }} onPress={() => Share.share({ message: crane.phone }).catch(() => {})} />
              </View>
              <Muted style={{ textAlign: 'center' }}>{crane.phone}</Muted>
            </>
          )}
        </Card>
        <OrderChat requestId={r.id} role="customer" orderNumber={r.number ?? undefined} />
        <Btn label="شارك تفاصيل الكرين" kind="secondary" onPress={() => shareCrane(r, crane, trk)} />
        <Btn label="تمت الخدمة ✓" onPress={() => confirmDone(r.id, true)} />
        <Btn label="إبلاغ عن مشكلة" kind="secondary" onPress={() => report({ craneId: r.accepted_crane_id, requestId: r.id })} />
        <Btn label="حظر هذا السائق" kind="secondary" onPress={() => r.accepted_crane_id && askBlock(r.accepted_crane_id, crane?.name ?? 'السائق')} />
        <Btn label="إلغاء الطلب" kind="danger" onPress={() => setAskCancel(true)} />
        <Btn label="إخفاء" kind="secondary" onPress={() => router.back()} />
        {sheet}
      </>
    );
  }
  if (r.status === 'completed') return <>{head}<Rate r={r} crane={crane} onDone={onReset} /></>;
  return (<>{head}<Card style={{ gap: 6 }}><T style={{ fontWeight: '800', fontSize: 17 }}>{r.status === 'expired' ? 'انتهى وقت الطلب' : r.cancelled_by === 'crane' ? 'السائق ألغى الطلب' : 'تم إلغاء الطلب'}</T>{r.status === 'cancelled' && !!r.cancel_reason && <Muted>السبب: {r.cancel_reason}</Muted>}<Muted>{r.status === 'expired' ? 'ما قبل أي كرين بالوقت المحدد. جرّب مرة ثانية أو اتصل بالكرينات من القائمة.' : 'تكدر ترسل طلب جديد بأي وقت.'}</Muted></Card><Btn label="طلب جديد" onPress={onReset} /><Btn label="إغلاق" kind="secondary" onPress={() => { onReset(); router.back(); }} /></>);
}

function shareCrane(r: Req, crane: Info | null, trk: Trk) {
  const lines = [
    'تفاصيل الكرين من سند جايك',
    'السائق: ' + (crane?.name ?? '—'),
    'نوع الكرين: ' + (crane?.type ?? '—'),
    'هاتف السائق: ' + (crane?.phone ?? '—'),
    'طلب رقم #' + (r.number ?? ''),
  ];
  if (trk?.lat != null && trk?.lng != null) lines.push('موقع الكرين: https://www.google.com/maps?q=' + trk.lat.toFixed(6) + ',' + trk.lng.toFixed(6));
  Share.share({ message: lines.join('\n') }).catch(() => {});
}

function Rate({ r, crane, onDone }: { r: Req; crane: Info | null; onDone: () => void }) {
  const [v, setV] = useState(0);
  const [cm, setCm] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [err, setErr] = useState('');
  const send = async () => {
    const { data: u } = await supabase.auth.getUser();
    const { error } = await supabase.from('ratings').insert({ request_id: r.id, crane_id: r.accepted_crane_id, customer_id: u.user?.id, stars: v, comment: cm.trim().slice(0, 140) || null, tags });
    if (error) { setErr('تعذّر إرسال التقييم.'); return; }
    Alert.alert('شكراً', 'وصل تقييمك.'); onDone(); router.back();
  };
  return (
    <Card style={{ gap: 10 }}>
      <T style={{ fontWeight: '800', fontSize: 17 }}>انتهى الطلب</T>
      <Pressable onPress={() => supabase.rpc('customer_confirm', { p_request_id: r.id, p_done: false }).then(() => Alert.alert('وصلتنا ملاحظتك', 'ما راح يُحسب هذا الطلب على السائق، وراجعناه.'), () => {})}><Muted style={{ textDecorationLine: 'underline' }}>الخدمة ما تمت فعلياً؟ اضغط هنا</Muted></Pressable>
      <Muted>كيف كانت خدمة {crane?.name ?? 'الكرين'}؟</Muted>
      <StarPicker value={v} onChange={setV} />
      {v > 0 && (
        <View style={[rtl.row, { flexWrap: 'wrap', gap: 8, justifyContent: 'center' }]}>
          {(v >= 3.5 ? ['وصل بسرعة', 'محترم', 'سعر عادل', 'شغل نظيف'] : ['تأخر', 'السعر تغيّر', 'تعامل سيء', 'ما وصل']).map((t) => (
            <Pressable key={t} onPress={() => setTags((x) => (x.includes(t) ? x.filter((y) => y !== t) : [...x, t]))} style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: R.pill, backgroundColor: tags.includes(t) ? C.accent : C.surface2 }}>
              <T style={{ color: tags.includes(t) ? C.onAccent : C.text, fontWeight: '700', fontSize: 13 }}>{t}</T>
            </Pressable>
          ))}
        </View>
      )}
      <TextInput value={cm} onChangeText={setCm} maxLength={100} placeholder="تعليق (اختياري)" placeholderTextColor={C.muted} style={inp} />
      {!!err && <T style={{ color: C.danger }}>{err}</T>}
      <Btn label="إرسال التقييم" disabled={!v} onPress={send} />
      <Btn label="تخطّي" kind="secondary" onPress={() => { onDone(); router.back(); }} />
    </Card>
  );
}
