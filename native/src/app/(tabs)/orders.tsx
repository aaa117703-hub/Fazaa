import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Image, Modal, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DriverBid } from '@/components/bidding';
import { OrderHistoryCard, type OrderCardStatus } from '@/components/OrderHistoryCard';
import { SkeletonList } from '@/components/skeleton';
import { StarsView } from '@/components/stars';
import { StripeRing } from '@/components/stripe-ring';
import { Btn, Card, Muted, T, rtl } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { avatarUrl } from '@/lib/data';
import { useLive } from '@/lib/live';
import { supabase } from '@/lib/supabase';
import { C, R, isDarkTheme } from '@/lib/theme';

const AK = 'sanad_active_req';
const GOLD = '#FFC93C';
const INK = '#14171A';
const ISSUE: Record<string, string> = { tow: 'سحب', battery: 'بطارية', tire: 'إطار', fuel: 'وقود', locked: 'مفاتيح مقفلة', accident: 'حادث', other: 'أخرى' };
const STATUS_TEXT: Record<string, string> = { open: 'قيد البحث', accepted: 'مؤكد', completed: 'مكتمل', cancelled: 'ملغي', expired: 'منتهي' };

type Filter = 'new' | 'live' | 'past';
const ME_FILTERS: [Filter, string][] = [['live', 'النشطة'], ['past', 'السابقة']];
const JOB_FILTERS: [Filter, string][] = [['new', 'الجديدة'], ['live', 'النشطة'], ['past', 'السابقة']];

type Row = {
  id: string; number: number | null; issue: string; destination: string | null; status: string; created_at: string;
  agreed_price: number | null; who: string; reason: string | null; cancelled_by: string | null; stars: number | null;
  incoming?: boolean; distance?: number | null; role: 'me' | 'job';
  craneId?: string | null; customerId?: string | null; avatar?: string | null; gov?: string | null;
};
type Raw = {
  id: string; number: number | null; issue: string; destination: string | null; status: string; created_at: string;
  agreed_price: number | null; cancel_reason: string | null; cancelled_by: string | null; accepted_crane_id: string | null; customer_id: string;
};
const SEL = 'id,number,issue,destination,status,created_at,agreed_price,cancel_reason,cancelled_by,accepted_crane_id,customer_id';
const ORD_KEY = (uid: string) => 'sanad_orders_cache_' + uid;

// صيغة عربية صحيحة للوقت: دقيقة/دقيقتين/3 دقائق/11 دقيقة، وهكذا للساعات والأيام
function plural(n: number, [one, two, few, many]: string[]) {
  if (n === 1) return one;
  if (n === 2) return two;
  if (n >= 3 && n <= 10) return `${n} ${few}`;
  return `${n} ${many}`;
}
function agoAr(iso?: string | null): string {
  if (!iso) return '—';
  const s = Math.max(0, (Date.now() - Date.parse(iso)) / 1000);
  const m = Math.floor(s / 60);
  if (m < 1) return 'الآن';
  if (m < 60) return 'قبل ' + plural(m, ['دقيقة', 'دقيقتين', 'دقائق', 'دقيقة']);
  const h = Math.floor(m / 60);
  if (h < 24) return 'قبل ' + plural(h, ['ساعة', 'ساعتين', 'ساعات', 'ساعة']);
  return 'قبل ' + plural(Math.floor(h / 24), ['يوم', 'يومين', 'أيام', 'يوم']);
}

const isLive = (o: Row) => !!o.incoming || o.status === 'open' || o.status === 'accepted';
const cardStatus = (o: Row): OrderCardStatus => (isLive(o) ? 'active' : o.status === 'completed' ? 'completed' : 'cancelled');

function ActionBtn({ label, onPress, primary }: { label: string; onPress: () => void; primary?: boolean }) {
  const dark = isDarkTheme();
  return (
    <Pressable onPress={onPress} style={{ flex: 1, paddingVertical: 12, borderRadius: R.md, alignItems: 'center', backgroundColor: primary ? GOLD : dark ? '#242931' : '#EEF1F5' }}>
      <T style={{ fontWeight: '800', color: primary ? INK : C.text }}>{label}</T>
    </Pressable>
  );
}

function OrderItem({ o, open, bidOpen, onToggle, onGo, onAct, onBid, onPerson, onBidDone }: {
  o: Row; open: boolean; bidOpen: boolean; onToggle: () => void; onGo: () => void;
  onAct: (fn: 'accept_request' | 'decline_request', id: string) => void; onBid: () => void; onPerson: () => void; onBidDone: () => void;
}) {
  const live = isLive(o);
  const name = o.role === 'me' ? o.who || 'سائق' : o.who || 'زبون';
  const priceLabel = o.agreed_price ? 'السعر المتفق' : o.incoming ? 'بانتظار قرارك' : 'بدون سعر';
  const priceText = o.agreed_price ? o.agreed_price.toLocaleString('en-US') + ' د.ع' : o.incoming && o.distance != null ? 'يبعد ' + o.distance.toFixed(1) + ' كم' : '—';
  return (
    <View style={{ gap: 6 }}>
      <OrderHistoryCard
        dark={isDarkTheme()}
        name={name}
        avatarUrl={o.avatar ? avatarUrl(o.avatar) : null}
        serviceLabel={ISSUE[o.issue] ?? o.issue}
        timeAgoLabel={agoAr(o.created_at)}
        orderNumber={o.number ?? '—'}
        priceLabel={priceLabel}
        priceText={priceText}
        status={cardStatus(o)}
        statusText={o.incoming ? 'طلب وارد' : STATUS_TEXT[o.status] ?? o.status}
        onPress={onToggle}
        onPressAvatar={o.role === 'job' && o.customerId ? onPerson : undefined}
      />
      {open && (
        <View style={{ gap: 6, padding: 12, borderRadius: 14, backgroundColor: C.surface2 }}>
          {!!o.destination && <Muted>إلى: {o.destination}</Muted>}
          <Muted>{o.role === 'me' ? 'السائق' : 'الزبون'}: {o.who || '—'}</Muted>
          <Muted>التاريخ: {new Date(o.created_at).toLocaleString('ar-IQ')}</Muted>
          {o.status === 'cancelled' && <Muted>ألغاه: {o.cancelled_by === 'crane' ? 'السائق' : o.cancelled_by === 'customer' ? 'الزبون' : '—'}{o.reason ? ' · السبب: ' + o.reason : ''}</Muted>}
          {o.stars != null && <View style={[rtl.row, { gap: 8, alignItems: 'center' }]}><StarsView value={Number(o.stars)} size={15} /><T style={{ color: C.warn, fontWeight: '800' }}>{Number(o.stars).toFixed(1)} تقييم الزبون</T></View>}
          {o.incoming ? (
            <>
              <View style={[rtl.row, { gap: 8, marginTop: 4 }]}>
                <ActionBtn label="قبول" primary onPress={() => onAct('accept_request', o.id)} />
                <ActionBtn label="تقديم سعر" onPress={onBid} />
                <ActionBtn label="رفض" onPress={() => onAct('decline_request', o.id)} />
              </View>
              {bidOpen && <DriverBid requestId={o.id} craneId={o.craneId ?? ''} onAccepted={onBidDone} />}
            </>
          ) : live ? (
            <Btn small label={o.role === 'job' ? 'تفاصيل الشغل' : 'تفاصيل الطلب'} onPress={onGo} style={{ marginTop: 4 }} />
          ) : null}
        </View>
      )}
    </View>
  );
}

export default function Orders() {
  const insets = useSafeAreaInsets();
  const { session } = useAuth();
  const uid = session?.user.id;
  const [tab, setTab] = useState<'me' | 'job'>('me');
  const [filter, setFilter] = useState<Filter>('live');
  const filterTouched = useRef(false);
  // «عرض الطلب» من البانر: يفتح شغلي كسائق مباشرة (الجديدة)
  const params = useLocalSearchParams<{ view?: string; t?: string }>();
  useEffect(() => {
    if (params.view !== 'incoming') return;
    filterTouched.current = false;
    setTab('job');
  }, [params.view, params.t]);
  const [q, setQ] = useState('');
  const [mine, setMine] = useState<Row[]>([]);
  const [jobs, setJobs] = useState<Row[]>([]);
  const [isDriver, setIsDriver] = useState(false);
  const [loading, setLoading] = useState(true);
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [bidKey, setBidKey] = useState<string | null>(null);
  const [person, setPerson] = useState<Row | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const incCount = useMemo(() => jobs.filter((o) => o.incoming).length, [jobs]);

  // أول ما تفتح الشاشة نعرض آخر قائمة محفوظة (حتى بدون إنترنت)، وبعدها نحدّثها من السيرفر
  useEffect(() => {
    if (!uid) return;
    AsyncStorage.getItem(ORD_KEY(uid)).then((raw) => {
      if (!raw) return;
      try {
        const c = JSON.parse(raw) as { mine?: Row[]; jobs?: Row[]; isDriver?: boolean };
        setMine((x) => (x.length ? x : c.mine ?? []));
        setJobs((x) => (x.length ? x : c.jobs ?? []));
        setIsDriver(!!c.isDriver);
        setLoading(false);
      } catch { /* نسخة تالفة: نتجاهلها */ }
    }).catch(() => {});
  }, [uid]);

  const load = useCallback(async () => {
    if (!uid) { setLoading(false); return; }
    let snap: { mine: Row[]; jobs: Row[]; isDriver: boolean } | null = null;
    try {
      const [rq, cr] = await Promise.all([
        supabase.from('requests').select(SEL).eq('customer_id', uid).order('created_at', { ascending: false }).limit(60),
        supabase.from('cranes').select('id,name,owner_id').eq('owner_id', uid).limit(10),
      ]);
      if (rq.error || cr.error) throw rq.error ?? cr.error; // بدون إنترنت: نبقى على آخر بيانات ظاهرة ولا نمسحها
      const mineRaw = (rq.data ?? []) as Raw[];
      const cids = [...new Set(mineRaw.map((x) => x.accepted_crane_id).filter(Boolean))] as string[];
      const craneRes = cids.length ? await supabase.from('cranes').select('id,name,owner_id').in('id', cids) : { data: [] };
      const cranes = (craneRes.data ?? []) as { id: string; name: string; owner_id: string | null }[];
      const ownerIds = [...new Set(cranes.map((c) => c.owner_id).filter(Boolean))] as string[];
      const [owners, rts] = await Promise.all([
        ownerIds.length ? supabase.from('profiles').select('id,avatar_path').in('id', ownerIds) : Promise.resolve({ data: [] }),
        mineRaw.length ? supabase.from('ratings').select('request_id,stars').in('request_id', mineRaw.map((x) => x.id)) : Promise.resolve({ data: [] }),
      ]);
      const cm = new Map(cranes.map((c) => [c.id, c]));
      const om = new Map(((owners.data ?? []) as { id: string; avatar_path: string | null }[]).map((x) => [x.id, x.avatar_path]));
      const st = new Map(((rts.data ?? []) as { request_id: string; stars: number }[]).map((x) => [x.request_id, x.stars]));
      const mineRows: Row[] = mineRaw.map((x) => {
        const c = x.accepted_crane_id ? cm.get(x.accepted_crane_id) : undefined;
        return {
          id: x.id, number: x.number, issue: x.issue, destination: x.destination, status: x.status, created_at: x.created_at,
          agreed_price: x.agreed_price, who: c?.name ?? '', reason: x.cancel_reason, cancelled_by: x.cancelled_by,
          stars: st.get(x.id) ?? null, role: 'me' as const, avatar: c?.owner_id ? om.get(c.owner_id) ?? null : null,
        };
      });
      setMine(mineRows);

      const ids = ((cr.data ?? []) as { id: string }[]).map((x) => x.id);
      const driver = ids.length > 0;
      setIsDriver(driver);
      let jobRows: Row[] = [];
      if (ids.length) {
        // الطلبات الواردة: أهداف مرسلة لكرينك، والطلب لازم يكون مفتوحاً
        const [tg, done] = await Promise.all([
          supabase.from('request_targets').select('request_id,crane_id,distance_km,sent_at,requests(id,number,issue,destination,status,created_at,customer_id)').in('crane_id', ids).eq('status', 'sent').order('sent_at', { ascending: false }).limit(20),
          supabase.from('requests').select(SEL).in('accepted_crane_id', ids).order('created_at', { ascending: false }).limit(60),
        ]);
        if (tg.error || done.error) throw tg.error ?? done.error; // بدون إنترنت: ما نمسح القائمة
        const tgRows = ((tg.data ?? []) as unknown as { request_id: string; crane_id: string; distance_km: number; requests: Raw & { status: string } | null }[])
          .filter((t) => t.requests && t.requests.status === 'open');
        const doneRaw = (done.data ?? []) as Raw[];
        const custIds = [...new Set([...doneRaw.map((x) => x.customer_id), ...tgRows.map((t) => t.requests!.customer_id)])].slice(0, 60);
        const [ps, rr] = await Promise.all([
          custIds.length ? supabase.from('profiles').select('id,full_name,avatar_path,governorate').in('id', custIds) : Promise.resolve({ data: [] }),
          doneRaw.length ? supabase.from('ratings').select('request_id,stars').in('request_id', doneRaw.map((x) => x.id)) : Promise.resolve({ data: [] }),
        ]);
        const pm = new Map(((ps.data ?? []) as { id: string; full_name: string | null; avatar_path: string | null; governorate: string | null }[]).map((x) => [x.id, x]));
        const rs = new Map(((rr.data ?? []) as { request_id: string; stars: number }[]).map((x) => [x.request_id, x.stars]));
        const toRow = (x: Raw, extra?: Partial<Row>): Row => {
          const p = pm.get(x.customer_id);
          return {
            id: x.id, number: x.number, issue: x.issue, destination: x.destination, status: x.status, created_at: x.created_at,
            agreed_price: x.agreed_price, who: p?.full_name ?? '', reason: x.cancel_reason, cancelled_by: x.cancelled_by,
            stars: rs.get(x.id) ?? null, role: 'job', customerId: x.customer_id, avatar: p?.avatar_path ?? null, gov: p?.governorate ?? null, ...extra,
          };
        };
        const incRows = tgRows.map((t) => {
          const r = t.requests!;
          const raw: Raw = { id: r.id, number: r.number, issue: r.issue, destination: r.destination, status: r.status, created_at: r.created_at, agreed_price: null, cancel_reason: null, cancelled_by: null, accepted_crane_id: null, customer_id: r.customer_id };
          return toRow(raw, { incoming: true, distance: Number(t.distance_km), craneId: t.crane_id });
        });
        const seen = new Set(incRows.map((x) => x.id));
        jobRows = [...incRows, ...doneRaw.filter((x) => !seen.has(x.id)).map((x) => toRow(x))];
        setJobs(jobRows);
      } else setJobs([]);
      snap = { mine: mineRows, jobs: jobRows, isDriver: driver };
    } catch {
      // نبقى على آخر بيانات ظاهرة
    } finally {
      setLoading(false);
      if (snap && uid) AsyncStorage.setItem(ORD_KEY(uid), JSON.stringify(snap)).catch(() => {});
    }
  }, [uid]);

  // احتياطي فقط: التحديث الفوري من realtime (useLive)
  useFocusEffect(useCallback(() => { load().catch(() => setLoading(false)); const t = setInterval(() => load().catch(() => {}), 30000); return () => clearInterval(t); }, [load]));
  useLive(() => { load().catch(() => {}); });

  // الفلتر الافتراضي: «الجديدة» إذا فيه طلبات واردة بشغل السائق، وإلا «النشطة». إذا المستخدم اختار فلتر بنفسه ما نغيّره
  useEffect(() => {
    if (filterTouched.current) return;
    setFilter(tab === 'job' && isDriver && incCount > 0 ? 'new' : 'live');
  }, [tab, isDriver, incCount]);

  const list = useMemo(() => {
    const src = tab === 'job' && isDriver ? jobs : mine;
    const n = q.replace(/\D/g, '');
    return src.filter((o) => {
      if (filter === 'new' && !o.incoming) return false;
      if (filter === 'live' && (o.incoming || !isLive(o))) return false;
      if (filter === 'past' && isLive(o)) return false;
      if (n && !String(o.number ?? '').includes(n)) return false;
      return true;
    });
  }, [tab, isDriver, jobs, mine, filter, q]);

  const go = async (o: Row) => {
    if (o.role === 'job') { router.navigate('/driver' as never); return; }
    await AsyncStorage.setItem(AK, JSON.stringify({ id: o.id, targets: null })).catch(() => {});
    router.push('/request');
  };

  async function act(fn: 'accept_request' | 'decline_request', id: string) {
    const { error } = await supabase.rpc(fn, { p_request_id: id });
    if (error) Alert.alert('خطأ', error.message.includes('already') || error.message.includes('not') ? 'الطلب ما عاد متاح.' : 'جرّب مرة ثانية.');
    else if (fn === 'accept_request') supabase.functions.invoke('notify', { body: { kind: 'accepted', request_id: id } }).catch(() => {});
    setBidKey(null);
    load().catch(() => {});
  }

  const doRefresh = async () => { setRefreshing(true); try { await load(); } catch { /* */ } finally { setRefreshing(false); } };

  if (!session) return <View style={{ flex: 1, backgroundColor: C.bg, padding: 20, justifyContent: 'center', gap: 12 }}><T style={{ fontSize: 22, fontWeight: '800' }}>الطلبات</T><Muted>سجّل دخول حتى تشوف طلباتك.</Muted><Btn label="دخول / حساب جديد" onPress={() => router.push('/login')} /></View>;

  const filters = tab === 'job' && isDriver ? JOB_FILTERS : ME_FILTERS;
  const choose = (k: 'me' | 'job') => { setTab(k); setOpenKey(null); setBidKey(null); filterTouched.current = false; };
  const pick = (k: Filter) => { filterTouched.current = true; setFilter(k); setOpenKey(null); };

  return (
    <>
      <ScrollView automaticallyAdjustKeyboardInsets style={{ backgroundColor: C.bg }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={doRefresh} tintColor="transparent" colors={['transparent']} progressBackgroundColor="transparent" />}
        contentContainerStyle={{ maxWidth: 640, width: '100%', alignSelf: 'center', padding: 16, paddingTop: insets.top + 16, paddingBottom: 40, gap: 10 }} keyboardShouldPersistTaps="handled">
        <T style={{ fontSize: 26, fontWeight: '800', color: C.accent }}>الطلبات</T>
        {isDriver && (
          <View style={[rtl.row, { gap: 8 }]}>
            {([['me', 'طلباتي'], ['job', 'شغلي كسائق']] as const).map(([k, l]) => (
              <Pressable key={k} onPress={() => choose(k)} style={{ flex: 1, padding: 12, borderRadius: R.md, backgroundColor: tab === k ? GOLD : C.surface2 }}>
                <T style={{ textAlign: 'center', fontWeight: '800', color: tab === k ? INK : C.text }}>{l}</T>
              </Pressable>
            ))}
          </View>
        )}
        <View style={[rtl.row, { gap: 8, flexWrap: 'wrap' }]}>
          {filters.map(([k, l]) => (
            <Pressable key={k} onPress={() => pick(k)} style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: R.pill, backgroundColor: filter === k ? GOLD : C.surface2, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <T style={{ fontWeight: '700', fontSize: 13.5, color: filter === k ? INK : C.text }}>{l}</T>
              {k === 'new' && incCount > 0 && (
                <View style={{ minWidth: 20, paddingHorizontal: 6, height: 20, borderRadius: 10, backgroundColor: INK, alignItems: 'center', justifyContent: 'center' }}>
                  <T style={{ color: GOLD, fontSize: 11, fontWeight: '800' }}>{incCount > 9 ? '9+' : String(incCount)}</T>
                </View>
              )}
            </Pressable>
          ))}
        </View>
        {loading ? <SkeletonList n={4} kind="row" /> : list.length === 0 ? (
          <Card style={{ gap: 8, alignItems: 'center' }}>
            <T style={{ fontWeight: '800' }}>ما اكو طلبات هنا</T>
            <Muted style={{ textAlign: 'center' }}>{tab === 'job' && isDriver ? (filter === 'new' ? 'الطلبات الجديدة اللي تنتظر قرارك تظهر هنا.' : 'شغلك يظهر هنا.') : 'طلباتك الحالية والسابقة تظهر هنا مع التفاصيل.'}</Muted>
          </Card>
        ) : list.map((o) => {
          const key = o.role + o.id;
          return (
            <OrderItem
              key={key}
              o={o}
              open={openKey === key}
              bidOpen={bidKey === key}
              onToggle={() => setOpenKey(openKey === key ? null : key)}
              onGo={() => go(o)}
              onAct={act}
              onBid={() => setBidKey(bidKey === key ? null : key)}
              onPerson={() => setPerson(o)}
              onBidDone={() => { setBidKey(null); load().catch(() => {}); }}
            />
          );
        })}
      </ScrollView>
      <StripeRing visible={refreshing} />

      <Modal visible={!!person} transparent animationType="fade" onRequestClose={() => setPerson(null)}>
        <Pressable onPress={() => setPerson(null)} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 24 }}>
          <Pressable onPress={() => {}}>
            <Card style={{ gap: 12, alignItems: 'center' }}>
              <View style={{ width: 84, height: 84, borderRadius: 42, overflow: 'hidden', backgroundColor: C.surface2, alignItems: 'center', justifyContent: 'center' }}>
                {person?.avatar ? <Image source={{ uri: avatarUrl(person.avatar) }} style={{ width: '100%', height: '100%' }} resizeMode="cover" /> : <T style={{ fontSize: 30, fontWeight: '800', color: C.accent }}>{(person?.who || '؟').trim().charAt(0)}</T>}
              </View>
              <T style={{ fontWeight: '800', fontSize: 18 }}>{person?.who || 'زبون'}</T>
              {!!person?.gov && <Muted>{person.gov}</Muted>}
              <Muted>طلباتك المكتملة معه: {jobs.filter((x) => x.customerId === person?.customerId && x.status === 'completed').length}</Muted>
              <Btn label="إغلاق" kind="secondary" onPress={() => setPerson(null)} />
            </Card>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}
