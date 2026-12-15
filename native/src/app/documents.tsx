import * as ImagePicker from 'expo-image-picker';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackBar } from '@/components/back-bar';
import { useCameraLead } from '@/components/camera-lead';
import { Btn, Card, Muted, T, rtl } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { DOC_MAX_BYTES, isJpeg, shrink } from '@/lib/image';
import { supabase } from '@/lib/supabase';
import { C, R } from '@/lib/theme';

// الوثائق الرسمية للسائق: إجازة السوق وسنوية السيارة، كل وحدة وجهين.
const GROUPS: [string, [string, string][]][] = [
  ['إجازة السوق (الرخصة)', [['license_front', 'الوجه الأمامي'], ['license_back', 'الوجه الخلفي']]],
  ['سنوية السيارة', [['vehicle_front', 'الوجه الأمامي'], ['vehicle_back', 'الوجه الخلفي']]],
];
const DOC4 = ['license_front', 'license_back', 'vehicle_front', 'vehicle_back'];
const DST: Record<string, [string, string]> = { pending: [C.warn, 'قيد المراجعة'], approved: [C.ok, 'مقبول'], rejected: [C.danger, 'مرفوض'] };

type Doc = { id: string; kind: string; status: string; note: string | null };

export default function Documents() {
  const insets = useSafeAreaInsets();
  const { session } = useAuth();
  const uid = session?.user.id;
  const [craneId, setCraneId] = useState<string | null>(null);
  const [verified, setVerified] = useState(false);
  const [docs, setDocs] = useState<Doc[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [scanning, setScanning] = useState(false);
  const camLead = useCameraLead();

  const load = useCallback(async () => {
    if (!uid) { setLoaded(true); return; }
    const { data: c } = await supabase.from('cranes').select('id,verified').eq('owner_id', uid).limit(1).maybeSingle();
    const cr = c as { id: string; verified: boolean } | null;
    setCraneId(cr?.id ?? null);
    setVerified(!!cr?.verified);
    if (cr) {
      const { data: d } = await supabase.from('driver_documents').select('id,kind,status,note').eq('crane_id', cr.id).is('purged_at', null).order('created_at', { ascending: false });
      setDocs((d ?? []) as Doc[]);
    }
    setLoaded(true);
  }, [uid]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function scan() {
    if (!craneId || scanning) return;
    setScanning(true);
    try {
      const { data, error } = await supabase.functions.invoke('verify-docs', { body: { action: 'scan', crane_id: craneId } });
      if (error) throw error;
      const r = data as { status?: string; message?: string };
      Alert.alert(r?.status === 'match' ? 'الوثائق مطابقة' : r?.status === 'mismatch' ? 'في عدم تطابق' : 'نتيجة الفحص', r?.message ?? 'تم.');
    } catch { Alert.alert('تعذّر الفحص', 'جرّب مرة ثانية بعد قليل.'); }
    setScanning(false); load();
  }

  async function pickDoc(kind: string, cam: boolean) {
    if (!craneId || !uid) return;
    try {
      const perm = cam ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) { Alert.alert(cam ? 'الكاميرا مغلقة' : 'الصور مغلقة', 'فعّل الوصول من إعدادات الجهاز.'); return; }
      const opt: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.6 };
      const r = cam ? await camLead.run(() => ImagePicker.launchCameraAsync(opt)) : await ImagePicker.launchImageLibraryAsync(opt);
      if (r.canceled || !r.assets[0]) return;
      const small = await shrink(r.assets[0].uri, { width: 1600, quality: 0.7 });
      const buf = await (await fetch(small.uri)).arrayBuffer();
      if (!isJpeg(buf)) { Alert.alert('الصورة ما انقبلت', 'جرّب صورة ثانية، أو صوّر الوثيقة من جديد.'); return; }
      if (buf.byteLength > DOC_MAX_BYTES) { Alert.alert('الصورة كبيرة', 'قرّب الكاميرا أو اختر صورة أصغر وجرّب مرة ثانية.'); return; }
      const path = uid + '/' + kind + '-' + Date.now() + '.jpg';
      const up = await supabase.storage.from('driver-docs').upload(path, buf, { contentType: 'image/jpeg' });
      if (up.error) throw up.error;
      for (const o of docs.filter((x) => x.kind === kind && x.status === 'rejected')) await supabase.from('driver_documents').delete().eq('id', o.id);
      const { error } = await supabase.from('driver_documents').insert({ crane_id: craneId, owner_id: uid, kind, path });
      if (error) throw error;
      const have = new Set(docs.map((x) => x.kind).filter((k) => DOC4.includes(k))); have.add(kind);
      if (have.size >= 4) { Alert.alert('تم الرفع', 'نفحص وثائقك الحين…'); scan(); } else { Alert.alert('تم الرفع', 'كمّل باقي الوثائق حتى نفحصها.'); load(); }
    } catch { Alert.alert('تعذّر الرفع', 'جرّب صورة ثانية أو أعد المحاولة.'); }
  }

  function removeCrane() {
    if (!craneId) return;
    Alert.alert('حذف تسجيلك كسائق؟', 'راح يختفي كرينك من القائمة والخريطة.', [
      { text: 'إلغاء', style: 'cancel' },
      {
        text: 'نعم، احذف',
        style: 'destructive',
        onPress: async () => {
          const { error } = await supabase.from('cranes').delete().eq('id', craneId);
          if (error) Alert.alert('تعذّر الحذف', 'جرّب مرة ثانية.');
          else { setCraneId(null); router.back(); }
        },
      },
    ]);
  }

  function chooseSource(kind: string) {
    Alert.alert('رفع الوثيقة', 'شلون تريد تضيفها؟', [
      { text: 'الكاميرا', onPress: () => pickDoc(kind, true) },
      { text: 'من الصور', onPress: () => pickDoc(kind, false) },
      { text: 'إلغاء', style: 'cancel' },
    ]);
  }

  const done = new Set(docs.map((x) => x.kind).filter((k) => DOC4.includes(k))).size;

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <BackBar />
      <ScrollView contentContainerStyle={{ maxWidth: 640, width: '100%', alignSelf: 'center', padding: 16, paddingTop: insets.top + 56, paddingBottom: insets.bottom + 30, gap: 12 }}>
        <T style={{ fontSize: 26, fontWeight: '800' }}>الوثائق الرسمية</T>
        {!loaded ? (
          <ActivityIndicator color={C.accent} />
        ) : !craneId ? (
          <Card><Muted>ما عندك كرين مسجّل. سجّل كسائق أول من الإعدادات ← لوحة السائق.</Muted></Card>
        ) : (
          <Card style={{ gap: 14 }}>
            <Muted>{verified ? 'وثائقك موثّقة.' : 'ارفع الوثائق الأربع (' + done + '/4). نفحصها تلقائياً.'}</Muted>
            {GROUPS.map(([title, slots]) => (
              <View key={title} style={{ gap: 8 }}>
                <T style={{ fontWeight: '800', color: C.accent }}>{title}</T>
                {slots.map(([k, l]) => {
                  const mine = docs.find((x) => x.kind === k);
                  const st = mine ? DST[mine.status] : null;
                  return (
                    <View key={k} style={[rtl.row, { gap: 8, backgroundColor: C.surface2, borderRadius: R.md, padding: 12, borderWidth: 1, borderColor: C.line }]}>
                      <View style={{ flex: 1 }}>
                        <T style={{ fontWeight: '700' }}>{l}</T>
                        {mine?.status === 'rejected' && !!mine.note && <Muted style={{ fontSize: 12.5 }}>السبب: {mine.note}</Muted>}
                      </View>
                      {st ? <T style={{ color: st[0], fontWeight: '800', fontSize: 13 }}>{st[1]}</T> : <Muted>ما انرفع</Muted>}
                      {(!mine || mine.status === 'rejected') && !verified && <Btn small kind="secondary" label="رفع" onPress={() => chooseSource(k)} />}
                    </View>
                  );
                })}
              </View>
            ))}
            {!verified && done === 4 && <Btn label={scanning ? 'جاري الفحص…' : 'افحص وثائقي الحين'} kind="secondary" onPress={() => scan()} />}
          </Card>
        )}
        {!!craneId && <Btn label="حذف تسجيلي كسائق" kind="danger" onPress={removeCrane} />}
      </ScrollView>
      {camLead.node}
    </View>
  );
}
