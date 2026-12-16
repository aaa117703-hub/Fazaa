import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AuthBrand } from '@/components/auth-art';
import { Btn, Muted, T } from '@/components/ui';
import { Icon } from '@/components/icon';
import { getPrefs, Lang, setPrefs } from '@/lib/prefs';
import { C } from '@/lib/theme';

const LANGS: [Lang, string][] = [['ar', 'العربية'], ['en', 'English'], ['ckb', 'کوردی']];

// أول دخول: شاشة وحدة بدون تمرير: الشعار، العنوان، الوصف، اللغة، وزر «ابدأ».
export default function Onboarding() {
  const insets = useSafeAreaInsets();
  const [pick, setPick] = useState<Lang>(getPrefs().lang);
  const choose = (k: Lang) => { setPick(k); setPrefs({ lang: k }); };
  const done = () => {
    setPrefs({ lang: pick, onboarded: true });
    router.replace('/');
    setTimeout(() => router.push('/login'), 250);
  };
  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: insets.top + 16, paddingBottom: insets.bottom + 20, paddingHorizontal: 18, justifyContent: 'space-between' }}>
      <View style={{ alignItems: 'center', paddingTop: 12 }}><AuthBrand /></View>
      <View style={{ gap: 10, alignItems: 'center', maxWidth: 480, width: '100%', alignSelf: 'center' }}>
        <T style={{ fontSize: 30, fontWeight: '800', textAlign: 'center' }}>كرينك على طريقك</T>
        <Muted style={{ textAlign: 'center' }}>اطلب سحب أو سطحة أو ونش بضغطة، ويوصلك أقرب كرين متاح.</Muted>
      </View>
      <View style={{ gap: 14, maxWidth: 480, width: '100%', alignSelf: 'center' }}>
        <View style={{ flexDirection: 'row-reverse', gap: 8, justifyContent: 'center' }}>
          {LANGS.map(([k, name]) => {
            const on = pick === k;
            return (
              <Pressable key={k} onPress={() => choose(k)} accessibilityRole="button" style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: 6, paddingVertical: 9, paddingHorizontal: 14, borderRadius: 99, borderWidth: 1.5, borderColor: on ? C.accent : C.line, backgroundColor: on ? C.accent + '1F' : C.surface }}>
                <Icon name={on ? 'radio-on' : 'radio-off'} size={18} />
                <T style={{ fontWeight: '700', fontSize: 14 }}>{name}</T>
              </Pressable>
            );
          })}
        </View>
        <Btn label="ابدأ" onPress={done} style={{ minHeight: 56 }} />
        <Muted style={{ textAlign: 'center', fontSize: 12 }}>تكدر تغيّر اللغة بعدين من الإعدادات.</Muted>
      </View>
    </View>
  );
}
