import { router, Stack, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { wasAsked } from '@/lib/permissions';
import React, { useEffect, useRef, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { Tajawal_400Regular, Tajawal_500Medium, Tajawal_700Bold, Tajawal_800ExtraBold, useFonts } from '@expo-google-fonts/tajawal';
import { Animated, Appearance, Easing, I18nManager, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { DebugConsole } from '@/components/debug-console';
import { IncomingBanner } from '@/components/incoming-banner';
import { ErrorBoundary } from '@/components/error-boundary';
import { OfflineBar } from '@/components/offline-bar';
import { SizePreview } from '@/components/size-preview';
import { Splash } from '@/components/splash';
import { UpdateGate } from '@/components/update-gate';
import { VersionGate } from '@/components/version-gate';
import { AuthProvider, useAuth } from '@/lib/auth';
import { evt, installDebug, notify, touchStat } from '@/lib/debuglog';
import { usePrefs } from '@/lib/prefs';
import { applyTheme, C } from '@/lib/theme';

// الشاشة الأصلية تبقى ظاهرة لحد ما تبدأ الافتتاحية المتحركة (بدون ومضة)
SplashScreen.preventAutoHideAsync().catch(() => {});

// نثبّت اتجاه التخطيط ونرسم RTL يدوياً حتى يكون السلوك واحداً على كل الأجهزة.
I18nManager.allowRTL(false);
I18nManager.forceRTL(false);

// أي خطأ JS غير ممسوك يُسجَّل (ويظهر بلوحة التشخيص) بدل ما يطيّح التطبيق.
installDebug();

function Shell() {
  const { ready } = useAuth();
  const [fonts, fontErr] = useFonts({ Tajawal_400Regular, Tajawal_500Medium, Tajawal_700Bold, Tajawal_800ExtraBold });
  const [splash, setSplash] = useState(true);
  const path = usePathname();
  const prefs = usePrefs();
  // الوضع الداكن/الفاتح: نطبّق الألوان قبل الرسم، والمفتاح يعيد رسم الشاشات بالألوان الجديدة (المسار الحالي يبقى)
  const resolvedTheme: 'dark' | 'light' = prefs.theme === 'auto' ? (Appearance.getColorScheme() === 'light' ? 'light' : 'dark') : prefs.theme;
  applyTheme(resolvedTheme);
  // أول تشغيل: اختيار اللغة ثم تسجيل الدخول
  useEffect(() => {
    if (!splash && prefs.loaded && !prefs.onboarded && path !== '/onboarding') router.push('/onboarding');
  }, [splash, prefs.loaded, prefs.onboarded, path]);
  // بعد الـ onboarding: شاشة الأذونات مرة وحدة
  useEffect(() => {
    if (splash || !prefs.loaded || !prefs.onboarded || path === '/onboarding' || path === '/permissions' || path === '/login') return;
    wasAsked().then((a) => { if (!a) router.push('/permissions'); });
  }, [splash, prefs.loaded, prefs.onboarded, path]);
  useEffect(() => { evt('route →', path); }, [path]);
  // انتقال الرئيسية تحت السبلاش: يبدأ 1.60s ويكتمل مع 2.00s
  const reveal = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(reveal, { toValue: 1, duration: 400, delay: 1600, easing: Easing.bezier(0.22, 1, 0.36, 1), useNativeDriver: true }).start();
  }, [reveal]);
  useEffect(() => { evt('auth ready =', ready); }, [ready]);
  return (
    <View
      key={resolvedTheme}
      style={{ flex: 1 }}
      onTouchStart={(e) => {
        touchStat.n += 1; touchStat.x = Math.round(e.nativeEvent.pageX); touchStat.y = Math.round(e.nativeEvent.pageY);
        notify();
      }}>
      <StatusBar style={resolvedTheme === 'light' ? 'dark' : 'light'} />
      <Animated.View style={{ flex: 1, opacity: reveal, transform: [{ scale: reveal.interpolate({ inputRange: [0, 1], outputRange: [0.98, 1] }) }] }}>
      {/* ما تنعرض أي شاشة قبل ما تنحمّل الخطوط (fontsLoaded) */}
      {!fonts && !fontErr ? <View style={{ flex: 1, backgroundColor: C.bg }} /> : (
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="login" options={{ presentation: 'modal' }} />
        <Stack.Screen name="sos" options={{ presentation: 'modal' }} />
        <Stack.Screen name="crane/[id]" options={{ presentation: 'modal' }} />
        <Stack.Screen name="guide" options={{ presentation: 'modal' }} />
        <Stack.Screen name="request" options={{ presentation: 'modal' }} />
        <Stack.Screen name="assist" options={{ presentation: 'modal' }} />
        <Stack.Screen name="route" options={{ presentation: 'modal' }} />
        <Stack.Screen name="job" options={{ presentation: 'fullScreenModal' }} />
        <Stack.Screen name="permissions" options={{ presentation: 'modal', gestureEnabled: false }} />
        <Stack.Screen name="wallet" />
        <Stack.Screen name="official-data" />
        <Stack.Screen name="my-ratings" />
        <Stack.Screen name="legal" />
        <Stack.Screen name="admin" />
        <Stack.Screen name="onboarding" options={{ gestureEnabled: false }} />
        <Stack.Screen name="settings-size" />
        <Stack.Screen name="settings-account" />
        <Stack.Screen name="settings-permissions" />
        <Stack.Screen name="settings-general" />
        <Stack.Screen name="settings-about" />
      </Stack>
      )}
      </Animated.View>
      <UpdateGate />
      <VersionGate />
      <OfflineBar />
      <IncomingBanner />
      <SizePreview />
      {splash && <Splash fontsReady={!!fonts} ready={ready && (fonts || !!fontErr)} onDone={() => { evt('splash done'); setSplash(false); }} />}
      <DebugConsole />
    </View>
  );
}

export default function RootLayout() {
  return (
    <ErrorBoundary>
    <SafeAreaProvider>
      <AuthProvider>
        <Shell />
      </AuthProvider>
    </SafeAreaProvider>
    </ErrorBoundary>
  );
}
