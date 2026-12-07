import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CancelSheet, CRANE_REASONS } from '@/components/cancel-reason';
import { DriverBid } from '@/components/bidding';
import { PulseBtn } from '@/components/pulse-btn';
import { newRequestAlert } from '@/lib/alerts';
import { Icon, type IconName } from '@/components/icon';
import { approxCoord, geoAlert, getApproxFix, getFix } from '@/lib/geo';
import { DOC_MAX_BYTES, isJpeg, shrink } from '@/lib/image';
import * as Location from 'expo-location';
import { router, useFocusEffect } from 'expo-router';
import { dial } from '@/lib/contact';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, AppState, Pressable, ScrollView, Switch, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CarPicker, carOk, CarVal } from '@/components/car-picker';
import { Select } from '@/components/select';
import { Btn, Card, Muted, T, rtl } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { ago, distKm, effTier, fmtDist, GOVS, TYPES, tierOf } from '@/lib/data';
import { carSpec, carSpecText } from '@/lib/carspecs';
import { report } from '@/lib/report';
import { useLive } from '@/lib/live';
import { supabase } from '@/lib/supabase';
import { C, fontFor, R } from '@/lib/theme';
import { CARS, CRANE_MAKES } from '@/lib/vehicles';

const ISSUE: Record<string, string> = { tow: 'سحب', battery: 'بطارية', tire: 'إطار', fuel: 'وقود', locked: 'مفاتيح مقفلة', accident: 'حادث', other: 'أخرى' };
const GROUPS: [string, [string, string][]][] = [
  ['إجازة السوق (الرخصة)', [['license_front', 'الوجه الأمامي'], ['license_back', 'الوجه الخلفي']]],
  ['سنوية السيارة', [['vehicle_front', 'الوجه الأمامي'], ['vehicle_back', 'الوجه الخلفي']]],
];
const isDoc4 = (k: string) => k.startsWith('license_') || k.startsWith('vehicle_');
const DST: Record<string, [string, string]> = { pending: [C.warn, 'قيد المراجعة'], approved: [C.ok, 'مقبول'], rejected: [C.danger, 'مرفوض'] };

type CraneRow = { id: string; name: string; type: string; status: string; lat: number; lng: number; governorate: string | null; listed: boolean; verified: boolean; tier: string | null; sub_expires_at?: string | null; crane_make: string | null; crane_model: string | null; updated_at: string };
const ISSUE_ICON: Record<string, string> = { tow: 'tow', battery: 'battery', tire: 'tire', fuel: 'fuel', locked: 'locked', accident: 'accident', other: 'other' };
type Target = { request_id: string; crane_id: string; distance_km: number; requests: { id: string; number: number | null; issue: string; destination: string | null; note: string | null; status: string; created_at: string } | null };
type Trip = { id: string; number: number | null; issue: string; lat: number; lng: number; dest_lat: number | null; dest_lng: number | null; destination: string | null; accepted_crane_id: string | null; completed_at: string | null; agreed_price: number | null };
type Job = { r: { id: string; lat: number; lng: number; issue: string; customer_id: string; arrived_at?: string | null; agreed_price?: number | null }; p: { full_name: string | null; phone: string | null; car: string | null; car_weight_kg?: number | null; car_length_m?: number | null } | null };
type Doc = { id: string; kind: string; status: string; note: string | null };
type Wk = { locked?: boolean; views: number; calls: number; requests?: number; accepted?: number } | null;

const inp = { fontFamily: fontFor('400'), backgroundColor: C.surface2, color: C.text, borderRadius: R.md, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, textAlign: 'right' as const, borderWidth: 1, borderColor: C.line };
const cleanPhone = (s: string) => s.replace(/\D/g, '').replace(/^00964/, '0').replace(/^964/, '0');
const validPhone = (s: string) => /^07\d{9}$/.test(s);
// أعمدة صريحة بدل select('*'): ما نجيب من الجدول إلا اللي تستخدمه الشاشة (ما نجيب بيانات الوثائق أو الخصوصية)
const CRANE_COLS = 'id,name,type,status,lat,lng,governorate,listed,verified,tier,sub_expires_at,crane_make,crane_model,updated_at';
const JOB_COLS = 'id,number,issue,destination,lat,lng,customer_id,accepted_crane_id,accepted_at,arrived_at,agreed_price,status';
const draftKey = (uid: string) => 'sanad_reg_draft_' + uid;

export default function Driver() {
  const insets = useSafeAreaInsets();
  const { session } = useAuth();
  const uid = session?.user.id;
  const [loading, setLoading] = useState(true);
  const [fleet, setFleet] = useState<CraneRow[]>([]);
  const [selId, setSelId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [crane, setCrane] = useState<CraneRow | null>(null);
  const [phone, setPhone] = useState('');
  const [incoming, setIncoming] = useState<Target[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [trips, setTrips] = useState<Trip[]>([]);
  const [docs, setDocs] = useState<Doc[]>([]);
  const [chk, setChk] = useState<{ status: string; message: string | null } | null>(null);
  const [scanning, setScanning] = useState(false);
  const [stats, setStats] = useState({ today: 0, total: 0, rating: null as number | null, count: 0 });
  const [wk, setWk] = useState<Wk>(null);
  const [earn, setEarn] = useState<Record<string, { jobs: number; total: number; priced: number }>>({});
  const [bill, setBill] = useState<{ enabled: boolean; month_jobs: number; month_earned: number; month_fee: number; balance: number } | null>(null);
  const [cancelId, setCancelId] = useState<string | null>(null);
  const [openReq, setOpenReq] = useState<Record<string, boolean>>({});
  const [welcomed, setWelcomed] = useState(true);
  useEffect(() => { if (uid) AsyncStorage.getItem('sanad_welcome_' + uid).then((v) => setWelcomed(v === '1')).catch(() => {}); }, [uid]);
  useEffect(() => {
    if (!uid || loading) return;
    supabase.rpc('driver_billing_summary').then(({ data }) => { if (data) setBill(data as typeof bill); });
    supabase.rpc('driver_earnings').then(({ data }) => {
      const m: Record<string, { jobs: number; total: number; priced: number }> = {};
      for (const x of (data ?? []) as { period: string; jobs: number; total: number; priced: number }[]) m[x.period] = { jobs: x.jobs, total: Number(x.total), priced: x.priced };
      setEarn(m);
    });
  }, [uid, loading, jobs.length, stats.total]);
  const closeWelcome = () => { setWelcomed(true); if (uid) AsyncStorage.setItem('sanad_welcome_' + uid, '1').catch(() => {}); };
  const [editing, setEditing] = useState(false);
  const known = useRef<Record<string, boolean>>({});
  const busy = useRef(false);
  const fastUntil = useRef(0);
  // حالة الزر: تتغير بنفس لحظة الضغط، والحفظ بالسيرفر يتأجل ثانيتين ويتجمع آخر ضغطة
  const [want, setWant] = useState<'available' | 'busy' | null>(null);
  const wantRef = useRef<'available' | 'busy' | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saving = useRef(false);
  const flushRef = useRef<() => void>(() => {});
  const craneRef = useRef<CraneRow | null>(null);
  const localAt = useRef(0); // وقت آخر حفظ من عندنا: أي قراءة بدأت قبله ما تكتب فوق الحالة
  const openedJob = useRef<Set<string>>(new Set());

  const extrasAt = useRef(0);
  const cranePid = useRef<string | null>(null);

  // أرقام ثانوية (المكالمات، التقييم، الرقم، الإحصاء): تنحدث بالخلفية بعد ما تطلع الصفحة
  const loadExtras = useCallback(async (cid: string) => {
    const day0 = new Date(); day0.setHours(0, 0, 0, 0);
    const [ct, rs, tot, tod, w] = await Promise.all([
      supabase.from('crane_contacts').select('phone').eq('crane_id', cid).maybeSingle(),
      supabase.from('crane_rating_summary').select('rating_avg,rating_count').eq('crane_id', cid).maybeSingle(),
      supabase.from('calls').select('id', { count: 'exact', head: true }).eq('crane_id', cid),
      supabase.from('calls').select('id', { count: 'exact', head: true }).eq('crane_id', cid).gte('created_at', day0.toISOString()),
      supabase.rpc('my_crane_stats', {}),
    ]);
    setPhone((ct.data as { phone?: string } | null)?.phone ?? '');
    const rsd = rs.data as { rating_avg: number; rating_count: number } | null;
    setStats({ total: tot.count ?? 0, today: tod.count ?? 0, rating: rsd ? +rsd.rating_avg : null, count: rsd?.rating_count ?? 0 });
    setWk((w.data as Wk) ?? null);
  }, []);

  // الأساسي فقط: الكرينات، الطلبات الواردة، الشغل الجاري، الوثائق. هذا اللي يخلي الصفحة تطلع بسرعة
  const load = useCallback(async () => {
    if (!uid || busy.current) return;
    busy.current = true;
    const t0 = Date.now();
    try {
      const { data: rows } = await supabase.from('cranes').select(CRANE_COLS).eq('owner_id', uid).order('created_at', { ascending: true }).limit(10);
      const fl = (rows ?? []) as CraneRow[];
      setFleet(fl);
      const c = fl.find((x) => x.id === selId) ?? fl[0] ?? null;
      // ما نكتب فوق حالة السائق وهو يحفظ، ولا قراءة بدأت قبل آخر حفظ من عندنا
      if (!c || (!wantRef.current && t0 >= localAt.current)) { setCrane(c); craneRef.current = c; }
      const ids = fl.map((x) => x.id);
      if (!c) { setIncoming([]); setJobs([]); setTrips([]); return; }
      cranePid.current = c.id;
      const [tg, jb, dc, ck, hist] = await Promise.all([
        supabase.from('request_targets').select('request_id,crane_id,distance_km,sent_at,requests(id,number,lat,lng,issue,destination,note,status,created_at)').in('crane_id', ids).eq('status', 'sent').order('sent_at', { ascending: false }).limit(20),
        supabase.from('requests').select(JOB_COLS).in('accepted_crane_id', ids).eq('status', 'accepted').order('accepted_at', { ascending: false }),
        supabase.from('driver_documents').select('id,kind,status,note').eq('crane_id', c.id).is('purged_at', null).order('created_at', { ascending: false }),
        supabase.from('doc_checks').select('status,message').eq('crane_id', c.id).maybeSingle(),
        supabase.from('requests').select('id,number,issue,lat,lng,dest_lat,dest_lng,destination,accepted_crane_id,completed_at,agreed_price').in('accepted_crane_id', ids).eq('status', 'completed').order('completed_at', { ascending: false }).limit(30),
      ]);
      setTrips((hist.data ?? []) as Trip[]);
      setChk((ck.data as { status: string; message: string | null } | null) ?? null);
      setDocs((dc.data ?? []) as Doc[]);
      const inc = ((tg.data ?? []) as unknown as Target[]).filter((t) => t.requests && t.requests.status === 'open');
      for (const t of inc) {
        if (!known.current[t.request_id]) {
          known.current[t.request_id] = true;
          if (Object.keys(known.current).length > inc.length) {
            const num = t.requests?.number ? ' #' + t.requests.number : '';
            newRequestAlert('طلب جديد قريب منك' + num, 'اضغط «تابع وقبول الطلب» حتى تشوف التفاصيل وتقدم سعرك.').then((shown) => { if (!shown) Alert.alert('طلب جديد قريب منك!', 'افتح الطلبات الواردة وقبّل.'); });
          }
        }
      }
      setIncoming(inc);
      const jr = (jb.data ?? []) as Job['r'][];
      const cids = [...new Set(jr.map((r) => r.customer_id))];
      const pr = cids.length ? await supabase.from('profiles').select('id,full_name,phone,car,car_weight_kg,car_length_m').in('id', cids) : { data: [] };
      const pm = new Map(((pr.data ?? []) as (NonNullable<Job['p']> & { id: string })[]).map((x) => [x.id, x]));
      const js: Job[] = jr.map((r) => ({ r, p: (pm.get(r.customer_id) ?? null) as Job['p'] }));
      setJobs(js);
      for (const j of js) { if (!openedJob.current.has(j.r.id) && !j.r.arrived_at) { openedJob.current.add(j.r.id); router.push({ pathname: '/job', params: { id: j.r.id } }); break; } }
      if (Date.now() - extrasAt.current > 60000) { extrasAt.current = Date.now(); loadExtras(c.id).catch(() => {}); }
    } catch { /* صامت: يعيد المحاولة بالدورة الجاية */ }
    finally { busy.current = false; setLoading(false); }
  }, [uid, selId, loadExtras]);

  useLive(() => { load(); });
  useFocusEffect(useCallback(() => {
    load();
    // احتياطي فقط: التحديث الفوري يجي من realtime (useLive)، وهذا يلتقط أي شي فات
    const t = setInterval(load, 30000);
    const x = setInterval(() => { const id = cranePid.current; if (id) { extrasAt.current = Date.now(); loadExtras(id).catch(() => {}); } }, 60000);
    return () => { clearInterval(t); clearInterval(x); };
  }, [load, loadExtras]));
  useEffect(() => { if (!uid) { setLoading(false); setCrane(null); } }, [uid]);

  // الموقع: فقط أثناء «متاح» والتطبيق مفتوح
  useEffect(() => {
    if (!crane || crane.status !== 'available') return;
    let sub: Location.LocationSubscription | null = null;
    let last = 0, dead = false;
    const id = crane.id;
    (async () => {
      try {
        const perm = await Location.getForegroundPermissionsAsync();
        if (perm.status !== 'granted') return;
        sub = await Location.watchPositionAsync({ accuracy: Location.Accuracy.High, timeInterval: 10000, distanceInterval: 30 }, (p) => {
          const now = Date.now();
          if (dead || wantRef.current || now - last < (fastUntil.current > now ? 12000 : 45000)) return;
          last = now;
          supabase.from('cranes').update({ lat: approxCoord(p.coords.latitude), lng: approxCoord(p.coords.longitude), status: 'available' }).eq('id', id).then(() => {});
        });
      } catch { /* */ }
    })();
    // نبض كل نص ساعة حتى ما تتحول حالتك «مشغول» تلقائياً (النظام يطفيها بعد 5 ساعات بدون نشاط)
    const hb = setInterval(() => { if (wantRef.current) return; supabase.from('cranes').update({ status: 'available' }).eq('id', id).then(() => {}); }, 30 * 60 * 1000);
    return () => { dead = true; sub?.remove(); clearInterval(hb); };
  }, [crane?.id, crane?.status]); // eslint-disable-line react-hooks/exhaustive-deps

  // لما السائق يطلع من التطبيق، نحفظ آخر ضغطة فوراً بدل ما ننتظر المؤقت
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => { if (st !== 'active') flushRef.current(); });
    return () => { sub.remove(); flushRef.current(); };
  }, []);
  const wrap = (c: React.ReactNode) => (
    <ScrollView automaticallyAdjustKeyboardInsets style={{ backgroundColor: C.bg }} contentContainerStyle={{ maxWidth: 640, width: '100%', alignSelf: 'center', padding: 16, paddingTop: insets.top + 12, paddingBottom: 130, gap: 12 }} keyboardShouldPersistTaps="handled">
      <T style={{ fontSize: 26, fontWeight: '800' }}>لوحة السائق</T>
      {c}
    </ScrollView>
  );

  if (!session) return wrap(<><Muted>سجّل كرينك حتى يوصلك الزبائن القريبين منك.</Muted><Card style={{ gap: 10 }}><Muted>لازم حساب حتى تسجّل كسائق.</Muted><Btn label="دخول / حساب جديد" onPress={() => router.push('/login')} /></Card></>);
  if (loading) return wrap(<ActivityIndicator color={C.accent} style={{ marginTop: 40 }} />);
  if (!crane || editing || adding) return wrap(<RegForm crane={editing ? crane : null} adding={adding} phone={editing ? phone : ''} uid={uid!} onDone={(id) => { setEditing(false); setAdding(false); if (id) setSelId(id); load(); }} onCancel={editing ? () => setEditing(false) : adding ? () => setAdding(false) : undefined} />);

  const avail = (want ?? crane.status) === 'available';
  craneRef.current = crane;

  const pkg = tierOf(effTier(crane));

  // الضغط يغيّر الشاشة فوراً. الحفظ بالسيرفر يتأجل ثانيتين ويتجمع آخر ضغطة، والزبون يشوف الحالة بعدها
  function queueStatus(next: 'available' | 'busy') {
    if (!craneRef.current) return;
    wantRef.current = next; setWant(next);
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => flushRef.current(), 2000);
  }
  async function flushStatus() {
    if (saveTimer.current) { clearTimeout(saveTimer.current); saveTimer.current = null; }
    const cur = craneRef.current;
    const next = wantRef.current;
    if (saving.current || !cur || !next) return;
    const done = () => { if (wantRef.current === next) { wantRef.current = null; setWant(null); } };
    if (next === cur.status) { done(); return; }
    saving.current = true;
    try {
      let patch: { status: 'available' | 'busy'; lat?: number; lng?: number } = { status: next };
      if (next === 'available') {
        let p: { latitude: number; longitude: number };
        try { p = await getApproxFix({ latitude: cur.lat, longitude: cur.lng }); } catch (e) { done(); geoAlert(e, 'تحتاج موقعك حتى تظهر للزبائن.'); return; }
        patch = { status: 'available', lat: approxCoord(p.latitude), lng: approxCoord(p.longitude) };
      }
      const { data, error } = await supabase.from('cranes').update(patch).eq('id', cur.id).select(CRANE_COLS).single();
      if (error) throw error;
      done();
      localAt.current = Date.now();
      craneRef.current = data as CraneRow;
      setCrane(data as CraneRow);
    } catch {
      done();
      Alert.alert('تعذّر', 'ما كدرنا نحدّث حالتك. تأكد من الإنترنت وجرّب مرة ثانية.');
    } finally {
      saving.current = false;
      // إذا ضغط السائق وهو يحفظ، نحفظ الحالة الأحدث فوراً
      if (wantRef.current) flushRef.current();
    }
  }
  flushRef.current = () => { void flushStatus(); };
  async function act(fn: string, id: string, ok?: string) {
    const { error } = await supabase.rpc(fn, { p_request_id: id });
    if (error) Alert.alert('خطأ', error.message.includes('already') || error.message.includes('not') ? 'الطلب ما عاد متاح.' : 'جرّب مرة ثانية.');
    else {
      if (fn === 'accept_request') { fastUntil.current = Date.now() + 2 * 3600000; supabase.functions.invoke('notify', { body: { kind: 'accepted', request_id: id } }).catch(() => {}); }
      if (fn === 'complete_request') fastUntil.current = 0;
      if (fn === 'mark_arrived') supabase.functions.invoke('notify', { body: { kind: 'arrived', request_id: id } }).catch(() => {});
      if (ok) Alert.alert(ok);
    }
    load();
  }
  async function cancelJob(reason: string) {
    const id = cancelId; if (!id) return;
    const { error } = await supabase.rpc('crane_cancel_request', { p_request_id: id, p_reason: reason });
    setCancelId(null);
    if (error) Alert.alert('خطأ', 'تعذّر إلغاء الطلب.'); else { fastUntil.current = 0; Alert.alert('تم إلغاء الطلب'); }
    load();
  }
  async function scan(silent = false) {
    if (!crane || scanning) return;
    setScanning(true);
    try {
      const { data, error } = await supabase.functions.invoke('verify-docs', { body: { action: 'scan', crane_id: crane.id } });
      if (error) throw error;
      const r = data as { status?: string; message?: string };
      if (!silent || r?.status !== 'pending') Alert.alert(r?.status === 'match' ? 'الوثائق مطابقة' : r?.status === 'mismatch' ? 'في عدم تطابق' : 'نتيجة الفحص', r?.message ?? 'تم.');
    } catch { if (!silent) Alert.alert('تعذّر الفحص', 'جرّب مرة ثانية بعد قليل.'); }
    setScanning(false); load();
  }
  async function pickDoc(kind: string) {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) { Alert.alert('الصور مغلقة', 'فعّل الوصول للصور من إعدادات الجهاز.'); return; }
      const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.6 });
      if (r.canceled || !r.assets[0]) return;
      const small = await shrink(r.assets[0].uri, { width: 1600, quality: 0.7 });
      const buf = await (await fetch(small.uri)).arrayBuffer();
      // نتأكد إن الملف JPEG فعلاً وحجمه ضمن حد الحاوية قبل ما نرفعه. إذا فشل الضغط، الأصلي ممكن يكون PNG أو HEIC.
      if (!isJpeg(buf)) { Alert.alert('الصورة ما انقبلت', 'جرّب صورة ثانية، أو صوّر الوثيقة من جديد بالكاميرا.'); return; }
      if (buf.byteLength > DOC_MAX_BYTES) { Alert.alert('الصورة كبيرة', 'قرّب الكاميرا أو اختر صورة أصغر وجرّب مرة ثانية.'); return; }
      const path = uid + '/' + kind + '-' + Date.now() + '.jpg';
      const up = await supabase.storage.from('driver-docs').upload(path, buf, { contentType: 'image/jpeg' });
      if (up.error) throw up.error;
      for (const o of docs.filter((x) => x.kind === kind && x.status === 'rejected')) await supabase.from('driver_documents').delete().eq('id', o.id);
      const { error } = await supabase.from('driver_documents').insert({ crane_id: crane!.id, owner_id: uid, kind, path });
      if (error) throw error;
      const have = new Set(docs.map((x) => x.kind).filter(isDoc4)); if (isDoc4(kind)) have.add(kind);
      if (have.size >= 4) { Alert.alert('تم الرفع', 'نفحص وثائقك الحين…'); scan(); } else { Alert.alert('تم الرفع', 'كمّل باقي الوثائق حتى نفحصها.'); load(); }
    } catch { Alert.alert('تعذّر الرفع', 'جرّب صورة ثانية أو أعد المحاولة.'); }
  }
  function remove() {
    Alert.alert('حذف تسجيلك كسائق؟', 'راح يختفي كرينك من القائمة والخريطة.', [
      { text: 'لا', style: 'cancel' },
      { text: 'نعم، احذف', style: 'destructive', onPress: async () => { const { error } = await supabase.from('cranes').delete().eq('id', crane!.id); if (error) Alert.alert('تعذّر الحذف'); else { setCrane(null); load(); } } },
    ]);
  }

  return wrap(
    <>
      <CancelSheet visible={!!cancelId} title="ليش تلغي الطلب؟" reasons={CRANE_REASONS} onClose={() => setCancelId(null)} onConfirm={cancelJob} />
      <Muted>{crane.name} · {crane.type}{crane.governorate ? ' · ' + crane.governorate : ''}{crane.verified ? ' · موثق ✓' : ''}</Muted>
      <Btn label="المساعد الذكي" kind="secondary" onPress={() => router.push('/assist')} />
      {!crane.listed && <Card style={{ backgroundColor: 'rgba(255,201,60,0.12)', borderColor: 'rgba(255,201,60,0.4)' }}><T style={{ color: C.warn }}>تسجيلك قيد مراجعة الإدارة. ما يظهر للزبائن لين تتم الموافقة.</T></Card>}

      {!welcomed && (() => {
        const have = new Set(docs.map((x) => x.kind).filter(isDoc4)).size;
        const steps: [string, boolean][] = [
          ['سجّلت كرينك', true],
          ['رفع الوثائق الأربع (' + have + '/4)', have >= 4],
          ['مراجعة الإدارة والتوثيق', !!crane.listed],
          ['اضغط «متاح» وابدأ تستلم طلبات', avail],
        ];
        return (
          <Card style={{ gap: 10, borderColor: 'rgba(255,201,60,0.5)' }}>
            <T style={{ fontWeight: '800', fontSize: 19 }}>أهلاً بك في سند جايك 👋</T>
            <Muted>أربع خطوات وتصير جاهز تستلم طلبات:</Muted>
            {steps.map(([t, ok], i) => (
              <View key={t} style={[rtl.row, { gap: 10 }]}>
                <View style={{ width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: ok ? C.ok : C.surface2 }}><T style={{ color: ok ? C.onAccent : C.muted, fontWeight: '800', fontSize: 13 }}>{ok ? '✓' : String(i + 1)}</T></View>
                <T style={{ flex: 1, color: ok ? C.muted : C.text, fontWeight: '700' }}>{t}</T>
              </View>
            ))}
            <Muted style={{ fontSize: 13 }}>الأرباح تنحسب من الأسعار المتفق عليها داخل التطبيق. الزبائن يشوفون تقييمك، فخلي خدمتك نظيفة.</Muted>
            <Btn label="فهمت، يلا نبدأ" onPress={closeWelcome} />
          </Card>
        );
      })()}
      <Card style={{ gap: 10 }}>
        <T style={{ fontWeight: '800', fontSize: 17 }}>حالتك الحين</T>
        <View style={[rtl.row, { gap: 8 }]}>
          <Pressable onPress={() => { if (!avail) queueStatus('available'); }} style={{ flex: 1, padding: 13, borderRadius: R.md, backgroundColor: avail ? C.ok : C.surface2 }}><T style={{ textAlign: 'center', fontWeight: '800', color: avail ? C.onAccent : C.muted }}>متاح</T></Pressable>
          <Pressable onPress={() => { if (avail) queueStatus('busy'); }} style={{ flex: 1, padding: 13, borderRadius: R.md, backgroundColor: !avail ? C.danger : C.surface2 }}><T style={{ textAlign: 'center', fontWeight: '800', color: !avail ? '#fff' : C.muted }}>مشغول</T></Pressable>
        </View>
        <Muted>آخر تحديث: {ago(crane.updated_at)}. {avail ? 'موقعك يتحدّث طول ما التطبيق مفتوح.' : 'موقعك ما يتحدّث وأنت «مشغول».'}</Muted>
        {avail && <Muted>إذا سكّرت التطبيق وانت «متاح»، الزبون يشوف تحذير «آخر تحديث قديم». حوّل «مشغول» إذا طلعت.</Muted>}
      </Card>

      {crane.listed && (
        <Card style={{ gap: 10 }}>
          <T style={{ fontWeight: '800', fontSize: 17 }}>طلبات واردة{incoming.length ? ' (' + incoming.length + ')' : ''}</T>
          {incoming.length === 0 && <Muted>{avail ? 'ما كو طلبات هسه. التحديث تلقائي.' : 'حوّل «متاح» حتى توصلك الطلبات.'}</Muted>}
          {incoming.map((t) => { const r = t.requests!; return (
            <View key={t.request_id} style={{ gap: 6, borderTopWidth: 1, borderTopColor: C.line, paddingTop: 10 }}>
              <View style={[rtl.row, { gap: 8 }]}><Icon name={(ISSUE_ICON[r.issue] ?? 'other') as IconName} size={28} /><T style={{ fontWeight: '800', flex: 1 }}>{r.number ? '#' + r.number + ' · ' : ''}{ISSUE[r.issue] ?? r.issue}</T><Muted>{fmtDist(+t.distance_km)} · {ago(r.created_at)}</Muted></View>
              {!!r.destination && <Muted>إلى: {r.destination}</Muted>}
              {!!r.note && <Muted>{r.note}</Muted>}
              {!openReq[r.id] ? <PulseBtn label="تابع وقبول الطلب" onPress={() => setOpenReq((o) => ({ ...o, [r.id]: true }))} /> : (
                <>
                  <DriverBid requestId={r.id} craneId={t.crane_id} onAccepted={() => { fastUntil.current = Date.now() + 2 * 3600000; load(); }} />
                  <View style={[rtl.row, { gap: 8 }]}><Btn label="قبول بدون سعر (نتفق بالاتصال)" kind="secondary" style={{ flex: 1 }} onPress={() => act('accept_request', r.id, 'قبلت الطلب. تواصل مع الزبون.')} /><Btn label="تجاهل" kind="secondary" onPress={() => act('decline_request', r.id)} /></View>
                </>
              )}
            </View>); })}
        </Card>
      )}

      {trips.length > 0 && (
        <Card style={{ gap: 10 }}>
          <T style={{ fontWeight: '800', fontSize: 17 }}>الرحلات المنجزة</T>
          {trips.map((t) => {
            const cn = fleet.find((f) => f.id === t.accepted_crane_id)?.name ?? 'كرين';
            const km = t.dest_lat != null && t.dest_lng != null ? distKm({ latitude: t.lat, longitude: t.lng }, { lat: t.dest_lat, lng: t.dest_lng }) : null;
            return (
              <View key={t.id} style={{ gap: 4, borderTopWidth: 1, borderTopColor: C.line, paddingTop: 10 }}>
                <T style={{ fontWeight: '800' }}>{cn}{t.number ? ' · #' + t.number : ''}</T>
                <Muted style={{ fontSize: 13 }}>من: موقع الزبون{'  ←  '}إلى: {t.destination ?? 'غير محدد'}</Muted>
                <T style={{ color: C.accent, fontWeight: '700' }}>{km != null ? 'المسافة: ' + fmtDist(km) : 'المسافة: —'}{t.agreed_price ? '  ·  ' + t.agreed_price.toLocaleString('en-US') + ' د.ع' : ''}</T>
              </View>
            );
          })}
        </Card>
      )}

      {jobs.length > 0 && (
        <Card style={{ gap: 10 }}>
          <T style={{ fontWeight: '800', fontSize: 17 }}>طلبات مقبولة</T>
          {jobs.map(({ r, p }) => (
            <View key={r.id} style={{ gap: 6, borderTopWidth: 1, borderTopColor: C.line, paddingTop: 10 }}>
              <T style={{ fontWeight: '800' }}>{p?.full_name ?? 'زبون'} · {ISSUE[r.issue] ?? ''}</T>
              {!!r.agreed_price && <T style={{ color: C.ok, fontWeight: '800' }}>السعر المتفق عليه: {r.agreed_price.toLocaleString('en-US')} د.ع</T>}
              {!!p?.car && (() => {
                const mk = Object.keys(CARS).find((m) => p.car!.startsWith(m + ' ')); const sp = mk ? carSpec(mk, p.car!.slice(mk.length + 1).replace(/\s*(19|20)\d{2}$/, '')) : null;
                const line = p.car_weight_kg || p.car_length_m ? carSpecText(p.car_weight_kg, p.car_length_m ? +p.car_length_m : null, false) : sp ? carSpecText(sp.kg, sp.m, true) : '';
                return <View style={{ gap: 2 }}><T style={{ color: C.accent, fontWeight: '700' }}>🚗 {p.car}</T>{!!line && <Muted style={{ fontSize: 12.5 }}>{line}</Muted>}</View>;
              })()}
              <View style={[rtl.row, { gap: 8, flexWrap: 'wrap' }]}>
                {!!p?.phone && <Btn small label="اتصل" style={{ backgroundColor: C.ok }} onPress={() => dial(p.full_name ?? 'الزبون', p.phone ?? '')} />}
 <Btn small label="وضع التوجيه" onPress={() => router.push({ pathname: '/job', params: { id: r.id } })} />
                <Btn small kind="secondary" label="مسار لموقع الزبون" onPress={() => router.push({ pathname: '/route', params: { lat: String(r.lat), lng: String(r.lng), name: p?.full_name ?? 'الزبون' } })} />
                {r.arrived_at ? <T style={{ color: C.ok, fontWeight: '800' }}>وصلت ✓</T> : <Btn small label="وصلت للزبون" style={{ backgroundColor: C.ok }} onPress={() => act('mark_arrived', r.id, 'تم إشعار الزبون بوصولك')} />}
                <Btn small label="تم الإنجاز" onPress={() => act('complete_request', r.id, 'تم إنجاز الطلب')} />
                <Btn small kind="ghost" label="إلغاء" onPress={() => setCancelId(r.id)} />
                <Btn small kind="ghost" label="إبلاغ عن الزبون" onPress={() => report({ userId: r.customer_id, requestId: r.id })} />
              </View>
            </View>
          ))}
        </Card>
      )}

      <Card style={{ gap: 10 }}>
        <T style={{ fontWeight: '800', fontSize: 17 }}>أرباحك</T>
        <View style={[rtl.row, { gap: 8 }]}>
          {([['today', 'اليوم'], ['week', '7 أيام'], ['month', '30 يوم']] as const).map(([k, l]) => (
            <View key={k} style={{ flex: 1, backgroundColor: C.surface2, borderRadius: R.md, padding: 12, gap: 2, alignItems: 'center' }}>
              <Muted style={{ fontSize: 12 }}>{l}</Muted>
              <T style={{ fontWeight: '800', color: C.accent, fontSize: 15 }}>{(earn[k]?.total ?? 0).toLocaleString('en-US')}</T>
              <Muted style={{ fontSize: 11.5 }}>{earn[k]?.jobs ?? 0} طلب</Muted>
            </View>
          ))}
        </View>
        <Muted style={{ fontSize: 12.5 }}>المبالغ بالدينار العراقي، من الطلبات المكتملة وبسعر متفق عليه داخل التطبيق. الإجمالي: {(earn.all?.total ?? 0).toLocaleString('en-US')} د.ع من {earn.all?.jobs ?? 0} طلب.</Muted>
      </Card>

      <Pressable onPress={() => router.push('/wallet' as never)}>
        <Card style={[rtl.row, { gap: 10 }]}>
          <View style={{ flex: 1 }}><T style={{ fontWeight: '800', fontSize: 17 }}>اشتراكي ومحفظتي</T><Muted style={{ fontSize: 12.5 }}>{bill ? (bill.enabled ? 'الرسوم مفعّلة' : 'فترة إطلاق مجانية') + ' · ' + bill.month_jobs + ' طلب هذا الشهر' : 'الباقة والاستهلاك وسجل الرسوم'}</Muted></View>
          <Icon name="back" size={20} />
        </Card>
      </Pressable>

      <Card style={{ gap: 10 }}>
        <T style={{ fontWeight: '800', fontSize: 17 }}>إحصائياتك</T>
        <View style={[rtl.row, { gap: 8 }]}>
          {([[stats.today, 'اتصالات اليوم'], [stats.total, 'كل الاتصالات'], [stats.rating != null ? '★ ' + stats.rating.toFixed(1) : '—', 'التقييم' + (stats.count ? ' (' + stats.count + ')' : '')]] as [string | number, string][]).map(([v, l]) => (
            <View key={l} style={{ flex: 1, backgroundColor: C.surface2, borderRadius: R.md, padding: 10, alignItems: 'center' }}><T style={{ fontSize: 20, fontWeight: '800' }}>{v}</T><Muted style={{ fontSize: 11, textAlign: 'center' }}>{l}</Muted></View>
          ))}
        </View>
      </Card>

      {wk && (
        <Card style={{ gap: 10 }}>
          <T style={{ fontWeight: '800', fontSize: 17 }}>إحصائيات آخر 7 أيام</T>
          <View style={[rtl.row, { gap: 6 }]}>
            {([[wk.views, 'مشاهدات'], [wk.calls, 'اتصالات'], [wk.locked ? '—' : wk.requests ?? 0, 'وصلتك'], [wk.locked ? '—' : wk.accepted ?? 0, 'قبلتها']] as [string | number, string][]).map(([v, l]) => (
              <View key={l} style={{ flex: 1, backgroundColor: C.surface2, borderRadius: R.md, padding: 8, alignItems: 'center' }}><T style={{ fontSize: 18, fontWeight: '800' }}>{v}</T><Muted style={{ fontSize: 11 }}>{l}</Muted></View>
            ))}
          </View>
          {wk.locked && <><Muted>هذي مشاهدات واتصالات ملفك. عدد الطلبات اللي وصلتك وقبلتها يظهر بالعضوية الأساسية وأعلى.</Muted><Btn small label="شوف العضوية" onPress={() => router.push('/packages')} /></>}
        </Card>
      )}

      {(() => {
        const done = new Set(docs.map((x) => x.kind).filter(isDoc4)).size;
        const pct = crane.verified ? 100 : Math.round((done / 4) * 100);
        const state: [string, string, string] = crane.verified ? [C.ok, 'موثّق', 'اسمك ورقم لوحتك ظاهرين للزبائن مع شارة «موثّق». حذفنا صور وثائقك بعد التوثيق حفاظاً على خصوصيتك.']
          : done === 4 ? [C.info, chk?.status === 'match' ? 'مطابقة، بانتظار الإدارة' : 'قيد المراجعة', chk?.status === 'match' ? 'وثائقك مطابقة لبياناتك. الإدارة تأكد التوثيق قريباً.' : 'نفحص وثائقك وبعدها الإدارة تراجعها.'] : [C.accent, 'غير مكتمل', 'ارفع صور إجازة السوق وسنوية السيارة (أمام وخلف) حتى تحصل على شارة «موثّق».'];
        return (
          <Card style={{ gap: 12 }}>
            <View style={[rtl.row, { gap: 12 }]}>
              <View style={{ width: 58, height: 58, borderRadius: 29, borderWidth: 5, borderColor: C.line, alignItems: 'center', justifyContent: 'center' }}>
                <View style={{ position: 'absolute', width: 58, height: 58, borderRadius: 29, borderWidth: 5, borderColor: state[0], opacity: Math.max(0.25, pct / 100) }} />
                <T style={{ fontWeight: '800', fontSize: 13 }}>{pct}%</T>
              </View>
              <View style={{ flex: 1, gap: 2 }}><T style={{ fontWeight: '800', fontSize: 17 }}>التوثيق</T><T style={{ color: state[0], fontWeight: '700', fontSize: 13 }}>{state[1]}</T></View>
            </View>
            <Muted>{state[2]} الصور خاصة ولا يراها غير المدير.</Muted>
            {!crane.verified && !!chk?.message && chk.status !== 'pending' && (
              <View style={{ padding: 12, borderRadius: R.md, backgroundColor: (chk.status === 'match' ? C.ok : chk.status === 'mismatch' ? C.danger : C.warn) + '1F', borderWidth: 1, borderColor: (chk.status === 'match' ? C.ok : chk.status === 'mismatch' ? C.danger : C.warn) + '66' }}>
                <T style={{ fontSize: 13, lineHeight: 21 }}>{chk.message}</T>
              </View>
            )}
            {!crane.verified && done === 4 && <Btn small kind="secondary" label={scanning ? 'جاري الفحص…' : 'افحص وثائقي الحين'} onPress={() => scan()} />}
            <View style={{ gap: 8, borderTopWidth: 1, borderTopColor: C.line, paddingTop: 12 }}>
              <T style={{ fontWeight: '700' }}>الوثائق ({done}/4)</T>
              {GROUPS.map(([title, slots]) => (
                <View key={title} style={{ gap: 6 }}>
                  <T style={{ fontWeight: '700', color: C.accent }}>{title}</T>
                  {slots.map(([k, l]) => {
                    const mine = docs.find((x) => x.kind === k); const st = mine ? DST[mine.status] : null;
                    return (
                      <View key={k} style={[rtl.row, { gap: 8, backgroundColor: C.surface2, borderRadius: R.sm, padding: 10 }]}>
                        <View style={{ flex: 1 }}><T style={{ fontWeight: '700' }}>{l}</T>{mine?.status === 'rejected' && !!mine.note && <Muted>السبب: {mine.note}</Muted>}</View>
                        {st ? <T style={{ color: st[0], fontWeight: '800', fontSize: 13 }}>{st[1]}</T> : <Muted>ما انرفع</Muted>}
                        {(!mine || mine.status === 'rejected') && <Btn small kind="secondary" label="رفع" onPress={() => pickDoc(k)} />}
                      </View>
                    );
                  })}
                </View>
              ))}
            </View>
          </Card>
        );
      })()}

      <Card style={[rtl.row, { gap: 8 }]}><View style={{ flex: 1 }}><Muted>عضويتك</Muted><T style={{ fontWeight: '800', fontSize: 17 }}>{pkg.name}</T></View><Btn small kind="ghost" label="العضوية" onPress={() => router.push('/packages')} /></Card>

      <Btn label="تعديل بياناتي" kind="secondary" onPress={() => setEditing(true)} />
      <Btn label="حذف تسجيلي كسائق" kind="danger" onPress={remove} />
    </>,
  );
}

function RegForm({ crane, adding, phone, uid, onDone, onCancel }: { crane: CraneRow | null; adding?: boolean; phone: string; uid: string; onDone: (id?: string) => void; onCancel?: () => void }) {
  const [make, setMake] = useState<CarVal>({ make: crane?.crane_make ?? '', model: crane?.crane_model ?? '' });
  const [name, setName] = useState(crane?.name ?? '');
  const [type, setType] = useState(crane?.type ?? TYPES[0]);
  const [gov, setGov] = useState(crane?.governorate ?? '');
  const [ph, setPh] = useState(phone);
  const [agree, setAgree] = useState(!!crane);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  useEffect(() => { setPh(phone); }, [phone]);

  // مسودة التسجيل: إذا انسكرت الشاشة أو انقفل التطبيق، نرجع الحقول اللي كتبها السائق (التسجيل الجديد فقط)
  const [draftReady, setDraftReady] = useState(!!crane);
  useEffect(() => {
    if (crane) return;
    let live = true;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(draftKey(uid));
        if (raw && live) {
          const d = JSON.parse(raw) as { make?: CarVal; name?: string; type?: string; gov?: string; ph?: string };
          if (d.make && typeof d.make === 'object') setMake(d.make);
          if (typeof d.name === 'string') setName(d.name);
          if (typeof d.type === 'string' && TYPES.includes(d.type)) setType(d.type);
          if (typeof d.gov === 'string') setGov(d.gov);
          if (typeof d.ph === 'string' && d.ph) setPh(d.ph);
        }
      } catch { /* مسودة تالفة: نتجاهلها */ }
      if (live) setDraftReady(true);
    })();
    return () => { live = false; };
  }, [crane, uid]);
  useEffect(() => {
    if (crane || !draftReady) return;
    AsyncStorage.setItem(draftKey(uid), JSON.stringify({ make, name, type, gov, ph })).catch(() => {});
  }, [make, name, type, gov, ph, crane, uid, draftReady]);

  async function save() {
    setErr('');
    const p = cleanPhone(ph);
    if (!carOk(make)) return setErr('اختر شركة الكرين وموديله.');
    if (name.trim().length < 3) return setErr('اكتب اسم للكرين.');
    if (!gov) return setErr('اختر المحافظة.');
    if (!validPhone(p)) return setErr('الرقم لازم 11 رقم ويبدأ بـ 07.');
    if (!agree) return setErr('لازم توافق حتى نكمّل.');
    setBusy(true);
    try {
      if (crane) {
        const a = await supabase.from('cranes').update({ name: name.trim(), type, crane_make: make.make, crane_model: make.model, governorate: gov }).eq('id', crane.id);
        if (a.error) throw a.error;
        const b = await supabase.from('crane_contacts').update({ phone: p }).eq('crane_id', crane.id);
        if (b.error) throw b.error;
      } else {
        let lat: number, lng: number;
        try { const l = await getFix(); lat = approxCoord(l.latitude); lng = approxCoord(l.longitude); }
        catch { const g = GOVS.find((x) => x.name === gov)!; lat = g.lat; lng = g.lng; }
        const { data, error } = await supabase.from('cranes').insert({ owner_id: uid, name: name.trim(), type, crane_make: make.make, crane_model: make.model, governorate: gov, lat, lng, status: 'busy', listed: false, verified: false, package: 'free', is_demo: false }).select().single();
        if (error) throw error;
        const c = await supabase.from('crane_contacts').insert({ crane_id: (data as { id: string }).id, phone: p });
        if (c.error) throw c.error;
        AsyncStorage.removeItem(draftKey(uid)).catch(() => {});
        Alert.alert('تم التسجيل', 'بانتظار موافقة الإدارة.');
        onDone((data as { id: string }).id); return;
      }
      onDone();
    } catch (e) { setErr((e as { message?: string })?.message ? 'تعذّر الحفظ. تأكد من البيانات وجرّب مرة ثانية.' : 'خطأ'); setBusy(false); }
  }

  return (
    <>
      <Muted>{crane ? 'تعديل بيانات الكرين' : adding ? 'أضف كرين آخر لحسابك (حساب شركة). بعد المراجعة يظهر للزبائن.' : 'سجّل كرينك. بعد مراجعة الإدارة يظهر للزبائن ويوصلك الطلبات.'}</Muted>
      <Card style={{ gap: 12 }}>
        <CarPicker data={CRANE_MAKES} makeLabel="شركة الكرين" modelLabel="موديل الكرين" value={make} onChange={setMake} />
        <View style={{ gap: 6 }}><Muted>اسم الكرين الظاهر للزبائن</Muted><TextInput value={name} onChangeText={setName} maxLength={40} placeholder="مثال: كرين أبو علي" placeholderTextColor={C.muted} style={inp} /></View>
        <View style={{ gap: 6 }}><Muted>نوع الخدمة</Muted><Select full label="نوع الخدمة" value={type} options={TYPES} onChange={setType} /></View>
        <View style={{ gap: 6 }}><Muted>المحافظة اللي تشتغل بيها</Muted><Select full label="المحافظة" value={gov} options={GOVS.map((g) => g.name)} onChange={setGov} allLabel="اختر المحافظة" /></View>
        <View style={{ gap: 6 }}><Muted>رقم الاتصال للزبائن</Muted><TextInput value={ph} onChangeText={setPh} keyboardType="phone-pad" maxLength={16} placeholder="07xxxxxxxxx" placeholderTextColor={C.muted} style={[inp, { writingDirection: 'ltr' }]} /><Muted style={{ fontSize: 12 }}>يظهر فقط للزبائن المسجّلين.</Muted></View>
        {!crane && (
          <>
            <Card style={{ backgroundColor: 'rgba(255,201,60,0.12)', borderColor: 'rgba(255,201,60,0.35)' }}><T style={{ color: C.accent2 }}>أول 20 سائق: 3 أشهر مجاناً بدون أي التزام.</T></Card>
            <View style={[rtl.row, { gap: 10 }]}><Switch value={agree} onValueChange={setAgree} trackColor={{ true: C.accent }} /><Muted style={{ flex: 1 }}>أفهم إن موقعي يتحدّث فقط وأنا «متاح» والتطبيق مفتوح، وإن اسم الكرين ورقمي يظهرون للزبائن.</Muted></View>
          </>
        )}
        {!!err && <T style={{ color: C.danger }}>{err}</T>}
        {busy ? <ActivityIndicator color={C.accent} /> : <Btn label={crane ? 'حفظ' : 'سجّل كرينك'} onPress={save} />}
        {onCancel && <Btn label="إلغاء" kind="secondary" onPress={onCancel} />}
      </Card>
    </>
  );
}
