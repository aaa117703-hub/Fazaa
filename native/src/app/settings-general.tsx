import React from 'react';
import { Pressable, ScrollView, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackBar } from '@/components/back-bar';
import { Card, Muted, T, rtl } from '@/components/ui';
import { Lang, setPrefs, usePrefs } from '@/lib/prefs';
import { C } from '@/lib/theme';

const LANGS: [Lang, string][] = [['ar', 'العربية'], ['en', 'English'], ['ckb', 'کوردی']];

export default function SettingsGeneral() {
  const insets = useSafeAreaInsets();
  const p = usePrefs();
  return (
    <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ padding: 16, paddingTop: 20, paddingBottom: insets.bottom + 40, gap: 12, maxWidth: 640, width: '100%', alignSelf: 'center' }}>
      <BackBar />
      <T style={{ fontSize: 26, fontWeight: '800' }}>اللغة والحركة</T>
      <Card style={{ gap: 10 }}>
        <T style={{ fontWeight: '800', fontSize: 17 }}>اللغة</T>
        <View style={[rtl.row, { gap: 8 }]}>
          {LANGS.map(([k, n]) => (
            <Pressable key={k} onPress={() => setPrefs({ lang: k })} style={{ flex: 1, paddingVertical: 11, borderRadius: 99, alignItems: 'center', borderWidth: 1.5, borderColor: p.lang === k ? C.accent : C.line, backgroundColor: p.lang === k ? 'rgba(255,201,60,0.10)' : C.surface2 }}>
              <T style={{ fontWeight: '700', color: p.lang === k ? C.accent : C.text }}>{n}</T>
            </Pressable>
          ))}
        </View>
        <Muted style={{ fontSize: 12 }}>الترجمة الإنجليزية والكردية (سۆرانی) تجريبية وتشمل أغلب النصوص. الكردية تحتاج مراجعة متحدث قبل الإطلاق.</Muted>
      </Card>
      <Card style={{ gap: 6 }}>
        <View style={[rtl.row, { gap: 10 }]}>
          <View style={{ flex: 1 }}><T style={{ fontWeight: '700' }}>تقليل الحركة</T><Muted>يوقّف الحركات والانتقالات المتحركة.</Muted></View>
          <Switch value={p.reduceMotion} onValueChange={(v) => setPrefs({ reduceMotion: v })} trackColor={{ true: C.accent, false: C.line }} thumbColor="#fff" />
        </View>
      </Card>
    </ScrollView>
  );
}
