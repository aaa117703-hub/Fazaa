import { getFix } from '@/lib/geo';
import { BackBar } from '@/components/back-bar';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, AppState, View } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE, Polyline } from 'react-native-maps';
import * as Location from 'expo-location';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Btn, Muted, T, rtl } from '@/components/ui';
import { fmtDist } from '@/lib/data';
import { C, R, isDarkTheme } from '@/lib/theme';
import {
  applyIraqBounds, clampRegionToIraq, DARK_MAP_STYLE, estimatedSpeedLimit, fetchRouteWeatherAlert,
  IRAQ_MIN_ZOOM, openGoogleMapsNavigation, RouteWeatherAlert,
} from '@/lib/iraq-map';

type LL = { latitude: number; longitude: number };

function km(a: LL, b: LL) {
  const r = Math.PI / 180, dLa = (b.latitude - a.latitude) * r, dLo = (b.longitude - a.longitude) * r;
  const x = Math.sin(dLa / 2) ** 2 + Math.cos(a.latitude * r) * Math.cos(b.latitude * r) * Math.sin(dLo / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(x));
}

/** مسار داخل التطبيق: خريطتنا نفسها، من موقعك للوجهة (مسار الطريق إذا توفّر، وإلا خط مباشر). */
export default function RouteScreen() {
  const { lat, lng, name } = useLocalSearchParams<{ lat: string; lng: string; name?: string }>();
  const insets = useSafeAreaInsets();
  const dest = useMemo<LL>(() => ({ latitude: Number(lat), longitude: Number(lng) }), [lat, lng]);
  const [me, setMe] = useState<LL | null>(null);
  const [line, setLine] = useState<LL[] | null>(null);
  const [info, setInfo] = useState<{ km: number; min: number } | null>(null);
  const [state, setState] = useState<'loading' | 'ok' | 'noloc'>('loading');
  const map = useRef<MapView>(null);
  const [kmh, setKmh] = useState<number | null>(null);
  const [weather, setWeather] = useState<RouteWeatherAlert | null>(null);
  const limit = me ? estimatedSpeedLimit(me.latitude, me.longitude) : null;

  // السرعة الحية: مراقبة GPS تنحذف عند الخروج أو دخول التطبيق للخلفية
  useEffect(() => {
    let sub: Location.LocationSubscription | null = null;
    let off = false;
    const start = async () => {
      if (sub || off) return;
      const perm = await Location.getForegroundPermissionsAsync().catch(() => ({ status: 'denied' as const }));
      if (perm.status !== 'granted') return;
      sub = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.Balanced, distanceInterval: 10, timeInterval: 2000 },
        (loc) => {
          const v = loc.coords.speed;
          setKmh(v != null && v >= 0 ? Math.round(v * 3.6) : null);
        }
      ).catch(() => null);
    };
    const stop = () => { sub?.remove(); sub = null; };
    start();
    const st = AppState.addEventListener('change', (next) => { if (next === 'active') start(); else stop(); });
    return () => { off = true; stop(); st.remove(); };
  }, []);

  // تنبيه الطقس على الموقع الحالي (تقديري)
  useEffect(() => {
    if (me) fetchRouteWeatherAlert(me.latitude, me.longitude).then(setWeather).catch(() => setWeather(null));
  }, [me?.latitude, me?.longitude]);

  useEffect(() => {
    let off = false;
    (async () => {
      try {
        const p = await getFix();
        if (off) return;
        const a = { latitude: p.latitude, longitude: p.longitude };
        setMe(a); setState('ok');
        setInfo({ km: km(a, dest), min: Math.round((km(a, dest) / 40) * 60) });
        try {
          const ctl = new AbortController();
          const t = setTimeout(() => ctl.abort(), 8000);
          const r = await fetch(`https://router.project-osrm.org/route/v1/driving/${a.longitude},${a.latitude};${dest.longitude},${dest.latitude}?overview=full&geometries=geojson`, { signal: ctl.signal });
          clearTimeout(t);
          const j = await r.json();
          const rt = j?.routes?.[0];
          if (rt && !off) {
            setLine((rt.geometry.coordinates as [number, number][]).map(([lo, la]) => ({ latitude: la, longitude: lo })));
            setInfo({ km: rt.distance / 1000, min: Math.max(1, Math.round(rt.duration / 60)) });
          }
        } catch { /* نبقى على الخط المباشر */ }
      } catch { if (!off) setState('noloc'); }
    })();
    return () => { off = true; };
  }, [dest]);

  useEffect(() => {
    if (me) setTimeout(() => map.current?.fitToCoordinates([me, dest], { edgePadding: { top: 90, right: 50, bottom: 200, left: 50 }, animated: true }), 400);
  }, [me, dest, line]);

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <MapView
        ref={map}
        style={{ flex: 1 }}
        provider={PROVIDER_GOOGLE}
        customMapStyle={isDarkTheme() ? DARK_MAP_STYLE : undefined}
        minZoomLevel={IRAQ_MIN_ZOOM}
        onMapReady={() => applyIraqBounds(map.current)}
        onRegionChangeComplete={(rg) => {
          const fixed = clampRegionToIraq(rg);
          if (Math.abs(fixed.latitude - rg.latitude) > 1e-6 || Math.abs(fixed.longitude - rg.longitude) > 1e-6) map.current?.animateToRegion(fixed, 250);
        }}
        showsUserLocation
        initialRegion={{ ...dest, latitudeDelta: 0.1, longitudeDelta: 0.1 }}>
        <Marker coordinate={dest} title={name ?? 'الوجهة'} pinColor={C.accent} />
        {me && <Polyline coordinates={line ?? [me, dest]} strokeColor={C.accent} strokeWidth={5} lineDashPattern={line ? undefined : [10, 8]} />}
      </MapView>
      <BackBar style={{ position: 'absolute', right: 14, top: insets.top + 10 }} />
      <View style={{ position: 'absolute', left: 14, right: 14, bottom: insets.bottom + 14, backgroundColor: C.surface, borderRadius: R.lg, borderWidth: 1, borderColor: C.line, padding: 16, gap: 10 }}>
        <T style={{ fontSize: 17, fontWeight: '800' }}>{name ?? 'الوجهة'}</T>
        {state === 'loading' && <View style={[rtl.row, { gap: 8 }]}><ActivityIndicator color={C.accent} /><Muted>جاري تحديد موقعك…</Muted></View>}
        {state === 'noloc' && <Muted>فعّل الموقع للتطبيق حتى نرسم لك الطريق. الخريطة تعرض الوجهة فقط.</Muted>}
        {state === 'ok' && info && <Muted>{fmtDist(info.km)} · حوالي {info.min} دقيقة بالسيارة{line ? '' : ' (خط مباشر تقريبي)'}</Muted>}
        {state === 'ok' && (
          <View style={[rtl.row, { gap: 8, flexWrap: 'wrap' }]}>
            <View style={{ paddingVertical: 6, paddingHorizontal: 10, borderRadius: 10, backgroundColor: C.surface2 }}>
              <T style={{ fontSize: 13, fontWeight: '800' }}>{kmh != null ? kmh + ' كم/س' : '— كم/س'}</T>
              {limit && <Muted style={{ fontSize: 11 }}>الحد التقديري {limit.kmh} كم/س</Muted>}
            </View>
            {limit && kmh != null && kmh > limit.kmh && (
              <T style={{ fontSize: 12.5, color: C.warn, fontWeight: '700', alignSelf: 'center' }}>تجاوزت الحد التقديري، خفّف السرعة</T>
            )}
          </View>
        )}
        {weather && <Muted style={{ color: weather.severity === 'warning' ? C.warn : C.muted }}>{weather.summary}</Muted>}
        {state === 'ok' && <Btn label="ابدأ الملاحة بـ Google Maps" onPress={() => openGoogleMapsNavigation(dest.latitude, dest.longitude)} />}
        <Btn label="إغلاق" kind="secondary" onPress={() => router.back()} />
      </View>
    </View>
  );
}
