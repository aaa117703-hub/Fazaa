import React from 'react';
import { Pressable, ScrollView, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Notifications from 'expo-notifications';

import { BackBar } from '@/components/back-bar';
import { Card, Muted, T, rtl } from '@/components/ui';
import { askNotifications } from '@/lib/permissions';
import { Lang, setPrefs, usePrefs } from '@/lib/prefs';
import { C } from '@/lib/theme';

const LANGS: [Lang, string][] = [['ar', 'العربية'], ['en', 'English'], ['ckb', 'کوردی']];
const THEMES: [('auto' | 'dark' | 'light'), string][] = [['auto', 'تلقائي'], ['dark', 'داكن'], ['light', 'فاتح']];
const MAP_THEMES: [('auto' | 'dark' | 'light'), string][] = [['auto', 'تلقائي مع المظهر'], ['light', 'فاتح'], ['dark', 'داكن']];

function Toggle({ title, sub, value, onChange }: { title: string; sub?: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={[rtl.row, { gap: 10 }]}>
      <View style={{ flex: 1 }}><T style={{ fontWeight: '700' }}>{title}</T>{!!sub && <Muted>{sub}</Muted>}</View>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: C.accent, false: C.line }} thumbColor="#fff" />
    </View>
  );
}

export default function SettingsGeneral() {
  const insets = useSafeAreaInsets();
  const p = usePrefs();
  const setNotify = async (v: boolean) => {
    setPrefs({ notifyOn: v });
    if (v) {
      const cur = await Notifications.getPermissionsAsync().catch(() => null);
      if (!cur?.granted) await askNotifications();
    }
  };
  return (
    <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ padding: 16, paddingTop: 20, paddingBottom: insets.bottom + 40, gap: 12, maxWidth: 640, width: '100%', alignSelf: 'center' }}>
      <BackBar />
      <T style={{ fontSize: 26, fontWeight: '800' }}>اللغة والمظهر</T>

      <Card style={{ gap: 10 }}>
        <T style={{ fontWeight: '800', fontSize: 17 }}>المظهر</T>
        <View style={[rtl.row, { gap: 8 }]}>
          {THEMES.map(([k, n]) => (
            <Pressable key={k} accessibilityRole="button" accessibilityState={{ selected: p.theme === k }} onPress={() => setPrefs({ theme: k })} style={{ flex: 1, paddingVertical: 11, borderRadius: 99, alignItems: 'center', borderWidth: 1.5, borderColor: p.theme === k ? C.accent : C.line, backgroundColor: p.theme === k ? 'rgba(255,201,60,0.12)' : C.surface2 }}>
              <T style={{ fontWeight: '700', color: p.theme === k ? C.accent : C.text }}>{n}</T>
            </Pressable>
          ))}
        </View>
        <Muted style={{ fontSize: 12 }}>«تلقائي» يتبع إعداد الجهاز.</Muted>
      </Card>

      <Card style={{ gap: 10 }}>
        <T style={{ fontWeight: '800', fontSize: 17 }}>مظهر الخريطة</T>
        <View style={[rtl.row, { gap: 8 }]}>
          {MAP_THEMES.map(([k, n]) => (
            <Pressable key={k} accessibilityRole="button" accessibilityState={{ selected: p.mapStyle === k }} onPress={() => setPrefs({ mapStyle: k })} style={{ flex: 1, paddingVertical: 11, borderRadius: 99, alignItems: 'center', borderWidth: 1.5, borderColor: p.mapStyle === k ? C.accent : C.line, backgroundColor: p.mapStyle === k ? 'rgba(255,201,60,0.12)' : C.surface2 }}>
              <T style={{ fontWeight: '700', color: p.mapStyle === k ? C.accent : C.text }}>{n}</T>
            </Pressable>
          ))}
        </View>
        <Muted style={{ fontSize: 12 }}>يتحكم بشكل الخريطة بالرئيسية والمسار، ويُحفظ على جهازك.</Muted>
      </Card>

      <Card style={{ gap: 10 }}>
        <T style={{ fontWeight: '800', fontSize: 17 }}>اللغة</T>
        <View style={[rtl.row, { gap: 8 }]}>
          {LANGS.map(([k, n]) => (
            <Pressable key={k} accessibilityRole="button" accessibilityState={{ selected: p.lang === k }} onPress={() => setPrefs({ lang: k })} style={{ flex: 1, paddingVertical: 11, borderRadius: 99, alignItems: 'center', borderWidth: 1.5, borderColor: p.lang === k ? C.accent : C.line, backgroundColor: p.lang === k ? 'rgba(255,201,60,0.10)' : C.surface2 }}>
              <T style={{ fontWeight: '700', color: p.lang === k ? C.accent : C.text }}>{n}</T>
            </Pressable>
          ))}
        </View>
        <Muted style={{ fontSize: 12 }}>اللغات الإضافية قيد التطوير (قريباً).</Muted>
      </Card>

      <Card style={{ gap: 14 }}>
        <Toggle title="إشعارات الطلبات" sub="تنبيه الطلب الجديد حتى والتطبيق مو مفتوح." value={p.notifyOn} onChange={setNotify} />
        <Toggle title="إظهار المتاح فقط" sub="يفعّل فلتر «متاح فقط» تلقائياً عند فتح التطبيق." value={p.showAvailOnly} onChange={(v) => setPrefs({ showAvailOnly: v })} />
        <Toggle title="تقليل الحركة" sub="يوقّف الحركات والانتقالات المتحركة." value={p.reduceMotion} onChange={(v) => setPrefs({ reduceMotion: v })} />
      </Card>
    </ScrollView>
  );
}
