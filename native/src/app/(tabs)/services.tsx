import { router } from 'expo-router';
import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Card, Muted, T, rtl } from '@/components/ui';
import { C } from '@/lib/theme';

// خدمات الطريق: كل خدمة تفتح شاشة طلب السحب (الخدمة المختارة تنعبى بالشاشة نفسها)
const ROAD = ['سحب', 'بطارية', 'إطار', 'وقود', 'مفاتيح', 'حادث'];

function Row({ label, sub, onPress }: { label: string; sub?: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label}
      style={({ pressed }) => [rtl.row, { paddingVertical: 14, paddingHorizontal: 14, gap: 10, opacity: pressed ? 0.7 : 1 }]}>
      <View style={{ flex: 1, gap: 2 }}>
        <T style={{ fontWeight: '700' }}>{label}</T>
        {!!sub && <Muted style={{ fontSize: 12 }}>{sub}</Muted>}
      </View>
      <T style={{ color: C.muted, fontSize: 22, lineHeight: 26 }}>‹</T>
    </Pressable>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  const items = React.Children.toArray(children);
  return (
    <View style={{ gap: 6 }}>
      <Muted style={{ fontSize: 12.5, fontWeight: '700', paddingHorizontal: 6 }}>{title}</Muted>
      <Card style={{ padding: 0, overflow: 'hidden' }}>
        {items.map((c, i) => (
          <View key={i} style={i > 0 ? { borderTopWidth: 1, borderTopColor: C.line } : undefined}>{c}</View>
        ))}
      </Card>
    </View>
  );
}

export default function Services() {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ padding: 16, paddingTop: 20, paddingBottom: insets.bottom + 120, gap: 18, maxWidth: 640, width: '100%', alignSelf: 'center' }}>
      <T style={{ fontSize: 26, fontWeight: '800' }}>الخدمات</T>
      <Muted>اختر نوع المساعدة اللي تحتاجها على الطريق.</Muted>

      <Group title="خدمات الطريق">
        {ROAD.map((s) => (
          <Row key={s} label={s} onPress={() => router.push('/request' as never)} />
        ))}
      </Group>

      <Group title="الطوارئ">
        <Row label="طوارئ SOS" sub="اتصال سريع بجهات الطوارئ" onPress={() => router.push('/sos' as never)} />
      </Group>
    </ScrollView>
  );
}
