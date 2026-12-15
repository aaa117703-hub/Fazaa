import { Redirect, router } from 'expo-router';
import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from '@/components/icon';
import { Card, Muted, T, rtl } from '@/components/ui';
import { useAccount } from '@/lib/owner';
import { C } from '@/lib/theme';

// خدمات الطريق: كل خدمة تفتح شاشة طلب السحب (الخدمة المختارة تنعبى بالشاشة نفسها)
const ROAD: { label: string; icon: IconName; sub: string }[] = [
  { label: 'سحب', icon: 'tow', sub: 'سحب السيارة بالسطحة أو الهيدروليك' },
  { label: 'بطارية', icon: 'battery', sub: 'شحن أو تبديل البطارية بمكانك' },
  { label: 'إطار', icon: 'tire', sub: 'تغيير الإطار أو تصليح البنشر' },
  { label: 'وقود', icon: 'fuel', sub: 'توصيل وقود لحد ما توصل المحطة' },
  { label: 'مفاتيح', icon: 'locked', sub: 'فتح السيارة المقفلة بأمان' },
  { label: 'حادث', icon: 'accident', sub: 'سحب ومساعدة بعد الحادث' },
];

// شارة أيقونة هادئة + اسم الخدمة + سطر وصف واحد
function Row({ label, sub, icon, onPress }: { label: string; sub?: string; icon: IconName; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label}
      style={({ pressed }) => [rtl.row, { paddingVertical: 14, paddingHorizontal: 14, gap: 12, opacity: pressed ? 0.7 : 1 }]}>
      <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: C.surface2, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={18} mono={C.accent} />
      </View>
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
  const acct = useAccount();
  // السائق: تبويب الخدمات يوديه مباشرة للوحة السائق
  if (acct.type === 'owner') return <Redirect href="/driver" />;
  const insets = useSafeAreaInsets();
  return (
    <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ padding: 16, paddingTop: 20, paddingBottom: insets.bottom + 120, gap: 18, maxWidth: 640, width: '100%', alignSelf: 'center' }}>
      <T style={{ fontSize: 26, fontWeight: '800' }}>الخدمات</T>
      <Muted>اختر نوع المساعدة اللي تحتاجها على الطريق.</Muted>

      <Group title="خدمات الطريق">
        {ROAD.map((s) => (
          <Row key={s.label} label={s.label} sub={s.sub} icon={s.icon} onPress={() => router.push('/request' as never)} />
        ))}
      </Group>

      <Group title="الطوارئ">
        <Row label="طوارئ SOS" sub="اتصال سريع بجهات الطوارئ" icon="sos" onPress={() => router.push('/sos' as never)} />
      </Group>
    </ScrollView>
  );
}
