import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { SanadPlusPlansModal } from '@/components/SanadPlusPlansModal';
import { TermsAndConditionsModal } from '@/components/TermsAndConditionsModal';
import { supportWa } from '@/lib/contact';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from '@/components/icon';
import { Card, Muted, T, rtl } from '@/components/ui';
import { useAccount } from '@/lib/owner';
import { BTN_STEPS, FONT_STEPS, Lang, usePrefs } from '@/lib/prefs';
import { C, isDarkTheme } from '@/lib/theme';

const LANG_NAME: Record<Lang, string> = { ar: 'العربية', en: 'English', ckb: 'کوردی' };

// صف واحد قابل للضغط: العنوان بالطرف الأيمن، والقيمة الحالية بعده، والسهم يعني إن الصف يفتح صفحة.
function Row({ label, value, icon, onPress }: { label: string; value?: string; icon: IconName; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label}
      style={({ pressed }) => [rtl.row, { minHeight: 48, paddingVertical: 12, paddingHorizontal: 14, gap: 12, opacity: pressed ? 0.7 : 1 }]}>
      <Icon name={icon} size={18} mono={C.muted} />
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

// قيمة واحدة إذا الخط والأزرار بنفس الحجم (بدل «صغير · صغير»)
function sizeLabel(f: number, b: number): string {
  const fs = FONT_STEPS[f]?.[1] ?? 'عادي';
  const bs = BTN_STEPS[b]?.[1] ?? 'عادي';
  return fs === bs ? fs : `${fs} · ${bs}`;
}

export default function Settings() {
  const insets = useSafeAreaInsets();
  const [plusOpen, setPlusOpen] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  const p = usePrefs();
  const acct = useAccount();
  return (
    <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ padding: 16, paddingTop: 20, paddingBottom: insets.bottom + 40, gap: 18, maxWidth: 640, width: '100%', alignSelf: 'center' }}>
      <T style={{ fontSize: 20, fontWeight: '800' }}>الإعدادات</T>

      <Group title="الحساب">
        <Row label="حسابي" icon="profile" onPress={() => router.navigate('/profile')} />
        <Row label="نوع الحساب" icon="verified" value={acct.type === 'owner' ? 'صاحب كرين' : 'زبون'} onPress={() => router.push('/settings-account' as never)} />
        <Row label="الوثائق الرسمية" icon="doc" onPress={() => router.push('/documents' as never)} />
      </Group>

      <Group title="العرض">
        <Row label="حجم الخط والأزرار" icon="eye" value={sizeLabel(p.fontStep, p.btnStep)} onPress={() => router.push('/settings-size' as never)} />
        <Row label="اللغة والمظهر" icon="chat" value={LANG_NAME[p.lang]} onPress={() => router.push('/settings-general' as never)} />
      </Group>

      <SanadPlusPlansModal visible={plusOpen} onClose={() => setPlusOpen(false)} isDark={isDarkTheme()} onSubscribeWhatsApp={(m: string) => { void supportWa(m); }} />
      <Group title="السائق والعضوية">
        <Row label="عضويتي (سند بلس)" icon="star" value="مجانية" onPress={() => setPlusOpen(true)} />
        <Row label="العضوية" icon="star" onPress={() => router.navigate('/packages')} />
      </Group>

      <Group title="الجهاز">
        <Row label="الأذونات" icon="lock" onPress={() => router.push('/settings-permissions' as never)} />
      </Group>

      <Group title="عن التطبيق">
        <Row label="عن سند جايك والدعم" icon="other" onPress={() => router.push('/settings-about' as never)} />
        <Row label="الشروط والأحكام" icon="doc" onPress={() => setTermsOpen(true)} />
      </Group>
      <TermsAndConditionsModal visible={termsOpen} onClose={() => setTermsOpen(false)} isDark={isDarkTheme()} />
    </ScrollView>
  );
}
