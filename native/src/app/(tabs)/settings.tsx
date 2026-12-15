import { router } from 'expo-router';
import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Card, Muted, T, rtl } from '@/components/ui';
import { useAccount } from '@/lib/owner';
import { BTN_STEPS, FONT_STEPS, Lang, usePrefs } from '@/lib/prefs';
import { C } from '@/lib/theme';

const LANG_NAME: Record<Lang, string> = { ar: 'العربية', en: 'English', ckb: 'کوردی' };

// صف واحد قابل للضغط: العنوان بالطرف الأيمن، والقيمة الحالية بعده، والسهم يعني إن الصف يفتح صفحة.
function Row({ label, value, onPress }: { label: string; value?: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label}
      style={({ pressed }) => [rtl.row, { paddingVertical: 14, paddingHorizontal: 14, gap: 10, opacity: pressed ? 0.7 : 1 }]}>
      <T style={{ flex: 1, fontWeight: '700' }}>{label}</T>
      {!!value && <Muted style={{ fontSize: 14 }}>{value}</Muted>}
      <T style={{ color: C.muted, fontSize: 22, lineHeight: 26 }}>‹</T>
    </Pressable>
  );
}

// مجموعة صفوف داخل بطاقة واحدة، وخط فاصل بين كل صف والثاني
function Group({ title, children }: { title?: string; children: React.ReactNode }) {
  const items = React.Children.toArray(children);
  return (
    <View style={{ gap: 6 }}>
      {!!title && <Muted style={{ fontSize: 12.5, fontWeight: '700', paddingHorizontal: 6 }}>{title}</Muted>}
      <Card style={{ padding: 0, overflow: 'hidden' }}>
        {items.map((c, i) => (
          <View key={i} style={i > 0 ? { borderTopWidth: 1, borderTopColor: C.line } : undefined}>{c}</View>
        ))}
      </Card>
    </View>
  );
}

export default function Settings() {
  const insets = useSafeAreaInsets();
  const p = usePrefs();
  const acct = useAccount();
  return (
    <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ padding: 16, paddingTop: 20, paddingBottom: insets.bottom + 40, gap: 18, maxWidth: 640, width: '100%', alignSelf: 'center' }}>
      <T style={{ fontSize: 26, fontWeight: '800' }}>الإعدادات</T>
      <Muted>كل الإعدادات تنحفظ على جهازك فقط.</Muted>

      <Group title="الحساب">
        <Row label="حسابي" onPress={() => router.navigate('/profile')} />
        <Row label="نوع الحساب" value={acct.type === 'owner' ? 'صاحب كرين' : 'زبون'} onPress={() => router.push('/settings-account' as never)} />
        <Row label="الوثائق الرسمية" onPress={() => router.push('/documents' as never)} />
      </Group>

      <Group title="العرض">
        <Row label="حجم الخط والأزرار" value={`${FONT_STEPS[p.fontStep]?.[1] ?? 'عادي'} · ${BTN_STEPS[p.btnStep]?.[1] ?? 'عادي'}`} onPress={() => router.push('/settings-size' as never)} />
        <Row label="اللغة والمظهر" value={LANG_NAME[p.lang]} onPress={() => router.push('/settings-general' as never)} />
      </Group>

      <Group title="السائق والعضوية">
        <Row label="لوحة السائق" onPress={() => router.navigate('/driver')} />
        <Row label="العضوية" onPress={() => router.navigate('/packages')} />
      </Group>

      <Group title="الجهاز">
        <Row label="الأذونات" onPress={() => router.push('/settings-permissions' as never)} />
      </Group>

      <Group title="عن التطبيق">
        <Row label="عن سند جايك والدعم" onPress={() => router.push('/settings-about' as never)} />
      </Group>
    </ScrollView>
  );
}
