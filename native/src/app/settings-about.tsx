import Constants from 'expo-constants';
import { router } from 'expo-router';
import React from 'react';
import { Alert, Pressable, ScrollView, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Updates from 'expo-updates';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackBar } from '@/components/back-bar';
import { Btn, Card, Muted, T, rtl } from '@/components/ui';
import { useIsAdmin } from '@/lib/admin';
import { toggleDebug } from '@/lib/debuglog';
import { C } from '@/lib/theme';

export default function SettingsAbout() {
  const insets = useSafeAreaInsets();
  const admin = useIsAdmin();
  const taps = React.useRef({ n: 0, t: 0 });
  return (
    <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ padding: 16, paddingTop: 20, paddingBottom: insets.bottom + 40, gap: 12, maxWidth: 640, width: '100%', alignSelf: 'center' }}>
      <BackBar />
      <Card style={{ gap: 8 }}>
        <Pressable onPress={() => { const k = taps.current, now = Date.now(); k.n = now - k.t < 1500 ? k.n + 1 : 1; k.t = now; if (k.n >= 5) { k.n = 0; toggleDebug(); } }}><T style={{ fontWeight: '800', fontSize: 17 }}>حول سند جايك</T></Pressable>
        <View style={[rtl.row, { justifyContent: 'space-between' }]}><T>الإصدار</T><Muted>{Constants.expoConfig?.version ?? '1.0.0'}</Muted></View>
        <View style={[rtl.row, { justifyContent: 'space-between' }]}><T>التغطية الحالية</T><Muted>كل محافظات العراق</Muted></View>
      </Card>
      <Card style={{ gap: 8 }}>
        {admin && <Btn label="لوحة الإدارة" onPress={() => router.push('/admin')} />}
        <Btn kind="secondary" label="مسح الكاش" onPress={async () => { try { await AsyncStorage.removeItem('sanad_cranes_cache'); Alert.alert('تم', 'تم مسح الكاش المؤقت.'); } catch { Alert.alert('خطأ', 'ما قدرنا نمسح الكاش، جرّب مرة ثانية.'); } }} />
        <Btn kind="secondary" label="تحديث التطبيق" onPress={async () => { try { await Updates.reloadAsync(); } catch { Alert.alert('تحديث', 'التطبيق محدّث أو التحديث ما يتوفر الحين.'); } }} />
        <Btn kind="secondary" label="دليل «سيارتي تعطلت»" onPress={() => router.push('/guide')} />
        <Btn kind="secondary" label="الإحصائيات" onPress={() => router.push('/stats')} />
        <Btn kind="secondary" label="سياسة الخصوصية" onPress={() => router.push('/legal?k=privacy')} />
        <Btn kind="secondary" label="شروط الاستخدام" onPress={() => router.push('/legal?k=terms')} />
        <Btn kind="secondary" label="تواصل مع الدعم" onPress={() => router.push('/legal?k=support')} />
      </Card>
    </ScrollView>
  );
}
