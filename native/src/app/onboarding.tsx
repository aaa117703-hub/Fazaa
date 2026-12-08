import { Icon } from '@/components/icon';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Image, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AuthBg, AuthBrand } from '@/components/auth-art';
import { Btn, Muted, T } from '@/components/ui';
import { getPrefs, Lang, setPrefs } from '@/lib/prefs';
import { C } from '@/lib/theme';

const LANGS: [Lang, string][] = [['ar', 'العربية'], ['en', 'English'], ['ckb', 'کوردی']];

// أول دخول: ترحيب بهوية سند جايك، اختيار اللغة، ثم «ابدأ» وشاشة تسجيل الدخول.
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
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <AuthBg />
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingTop: insets.top + 20, paddingBottom: insets.bottom + 24, paddingHorizontal: 18 }}>
        <View style={{ gap: 18, maxWidth: 480, width: '100%', alignSelf: 'center' }}>
          <View style={{ alignItems: 'center' }}><AuthBrand /></View>
          <View style={{ borderRadius: 28, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.10)' }}>
            <Image source={require('../../assets/images/tow-truck.jpg')} style={{ width: '100%', aspectRatio: 1 }} resizeMode="cover" accessibilityLabel="كرين سند جايك" />
          </View>
          <View style={{ gap: 8, alignItems: 'center' }}>
            <T style={{ fontSize: 30, fontWeight: '800', textAlign: 'center' }}>كرينك على طريقك</T>
            <Muted style={{ textAlign: 'center' }}>اطلب سحب أو سطحة أو ونش بضغطة، ويوصلك أقرب كرين متاح.</Muted>
          </View>
          <View style={{ flexDirection: 'row-reverse', gap: 8, justifyContent: 'center' }}>
            {LANGS.map(([k, name]) => {
              const on = pick === k;
              return (
                <Pressable key={k} onPress={() => choose(k)} style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: 6, paddingVertical: 9, paddingHorizontal: 14, borderRadius: 99, borderWidth: 1.5, borderColor: on ? C.accent : 'rgba(255,255,255,0.12)', backgroundColor: on ? 'rgba(217,154,0,0.14)' : 'rgba(37,42,47,0.85)' }}>
                  <Icon name={on ? 'radio-on' : 'radio-off'} size={18} />
                  <T style={{ fontWeight: '700', fontSize: 14 }}>{name}</T>
                </Pressable>
              );
            })}
          </View>
          <Btn label="ابدأ" onPress={done} style={{ minHeight: 56 }} />
          <Muted style={{ textAlign: 'center', fontSize: 12 }}>تكدر تغيّر اللغة بعدين من الإعدادات.</Muted>
        </View>
      </ScrollView>
    </View>
  );
}
