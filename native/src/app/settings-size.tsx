import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackBar } from '@/components/back-bar';
import { showSizePreview } from '@/components/size-preview';
import { Btn, Card, Muted, T, rtl } from '@/components/ui';
import { BTN_STEPS, FONT_STEPS, setPrefs, usePrefs } from '@/lib/prefs';
import { C } from '@/lib/theme';

function Stepper({ label, steps, value, onChange }: { label: string; steps: [number, string][]; value: number; onChange: (n: number) => void }) {
  const mk = (txt: string, d: number) => {
    const n = value + d, off = n < 0 || n >= steps.length;
    return (
      <Pressable disabled={off} onPress={() => { onChange(n); showSizePreview(); }} accessibilityLabel={d > 0 ? 'تكبير' : 'تصغير'}
        style={{ width: 46, height: 46, borderRadius: 23, borderWidth: 1.5, borderColor: C.line, backgroundColor: C.surface2, alignItems: 'center', justifyContent: 'center', opacity: off ? 0.35 : 1 }}>
        <T style={{ fontSize: 24, fontWeight: '800' }}>{txt}</T>
      </Pressable>
    );
  };
  return (
    <View style={[rtl.row, { gap: 10 }]}>
      <T style={{ flex: 1, fontWeight: '700' }}>{label}</T>
      {mk('−', -1)}
      <T style={{ minWidth: 70, textAlign: 'center', fontWeight: '800', color: C.accent }}>{steps[value]?.[1] ?? steps[1][1]}</T>
      {mk('+', 1)}
    </View>
  );
}

export default function SettingsSize() {
  const insets = useSafeAreaInsets();
  const p = usePrefs();
  return (
    <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ padding: 16, paddingTop: 20, paddingBottom: insets.bottom + 40, gap: 12, maxWidth: 640, width: '100%', alignSelf: 'center' }}>
      <BackBar />
      <T style={{ fontSize: 26, fontWeight: '800' }}>حجم الخط والأزرار</T>
      <Card style={{ gap: 14 }}>
        <Muted>غيّر الحجم وراح يظهر لك نموذج بالضبط حتى تشوف النتيجة.</Muted>
        <Stepper label="حجم الخط" steps={FONT_STEPS} value={p.fontStep} onChange={(n) => setPrefs({ fontStep: n })} />
        <Stepper label="حجم الأزرار" steps={BTN_STEPS} value={p.btnStep} onChange={(n) => setPrefs({ btnStep: n })} />
        <Btn small kind="secondary" label="إعادة للحجم العادي" onPress={() => { setPrefs({ fontStep: 1, btnStep: 1 }); showSizePreview(); }} />
      </Card>
      <Card style={{ gap: 10, borderStyle: 'dashed', borderColor: C.accent }}>
        <Muted style={{ fontSize: 12 }}>معاينة حية</Muted>
        <T style={{ fontSize: 15, fontWeight: '600' }}>أقرب سطحة متاحة تبعد 4 كم عن موقعك</T>
        <Btn label="بحث عن سيارات بحاجة إلى سحب" />
      </Card>
    </ScrollView>
  );
}
