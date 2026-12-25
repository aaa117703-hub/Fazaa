import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackBar } from '@/components/back-bar';
import { Btn, Muted, T, rtl } from '@/components/ui';
import { supportWa } from '@/lib/contact';
import { supabase } from '@/lib/supabase';
import { LEGAL } from '@/lib/legal';
import { C } from '@/lib/theme';

// رسالة الدعم الجاهزة: تبيّن بيانات الحساب (إذا مسجّل دخول) حتى الفريق يعرف الزبون/السائق بسرعة
async function buildSupportMessage(): Promise<string> {
  const lines = ['مرحبا سند جايك، أحتاج إلى مساعدة بتطبيق سند جايك.'];
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const [{ data: prof }, { data: crane }] = await Promise.all([
        supabase.from('profiles').select('full_name,phone,governorate').eq('id', user.id).maybeSingle(),
        supabase.from('cranes').select('id').eq('owner_id', user.id).limit(1).maybeSingle(),
      ]);
      lines.push(
        `الاسم: ${prof?.full_name || '—'}`,
        `الهاتف: ${prof?.phone || '—'}`,
        `المحافظة: ${prof?.governorate || '—'}`,
        `نوع الحساب: ${crane ? 'سائق كرين' : 'عميل'}`,
        `معرّف الحساب: ${user.id}`,
      );
    }
  } catch { /* نرسل الرسالة الأساسية حتى لو فشل جلب البيانات */ }
  lines.push(`الجهاز: ${Platform.OS === 'ios' ? 'iPhone (iOS)' : 'Android'}`, '', 'وصف الخلل أو الاستفسار:');
  return lines.join('\n');
}

// الشروط / الخصوصية / الدعم داخل التطبيق (k = terms | privacy | support)
export default function Legal() {
  const insets = useSafeAreaInsets();
  const { k } = useLocalSearchParams<{ k?: string }>();
  const blocks = LEGAL[k ?? 'privacy'] ?? LEGAL.privacy;
  return (
    <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ padding: 16, paddingTop: insets.top + 14, paddingBottom: insets.bottom + 40, gap: 8, maxWidth: 680, width: '100%', alignSelf: 'center' }}>
      <BackBar />
      {blocks.map(([t, txt], i) =>
        t === 'h1' ? <T key={i} style={{ fontSize: 26, fontWeight: '800', marginTop: 8 }}>{txt}</T>
        : t === 'h2' ? <T key={i} style={{ fontSize: 18, fontWeight: '800', color: C.accent, marginTop: 14 }}>{txt}</T>
        : t === 'li' ? <View key={i} style={[rtl.row, { gap: 8, alignItems: 'flex-start' }]}><T style={{ color: C.accent }}>•</T><T style={{ flex: 1, lineHeight: 24 }}>{txt}</T></View>
        : <Muted key={i} style={{ fontSize: 14, lineHeight: 24 }}>{txt}</Muted>)}
      {k === 'support' && <Btn label="راسلنا على واتساب" onPress={() => { buildSupportMessage().then((m) => supportWa(m)).catch(() => supportWa('مرحبا سند جايك، أحتاج إلى مساعدة بتطبيق سند جايك.')); }} style={{ marginTop: 12 }} />}
    </ScrollView>
  );
}
