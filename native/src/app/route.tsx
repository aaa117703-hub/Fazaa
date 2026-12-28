import { getFix } from '@/lib/geo';
import { BackBar } from '@/components/back-bar';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, AppState, View } from 'react-native';
import { Camera, GeoJSONSource, Layer, Map } from '@maplibre/maplibre-react-native';
import * as Location from 'expo-location';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Btn, Muted, T, rtl } from '@/components/ui';
import { fmtDist } from '@/lib/data';
import { fetchInAppRoute } from '@/lib/osrm-routing';
import { C, R, isDarkTheme } from '@/lib/theme';
import { usePrefs } from '@/lib/prefs';
import { getRoutePaint } from '@/config/mapStyles';
import {
  estimatedSpeedLimit, fetchRouteWeatherAlert, IRAQ_MAX_BOUNDS, useMapStyle,
  openGoogleMapsNavigation, RouteWeatherAlert,
} from '@/lib/iraq-map';
import { MapCredit } from '@/components/MapPins';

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
        const rt = await fetchInAppRoute(a, dest);
        if (rt && !off) {
          setLine(rt.coordinates);
          setInfo({ km: rt.distanceKm, min: rt.durationMin });
        }
      } catch { if (!off) setState('noloc'); }
    })();
    return () => { off = true; };
  }, [dest]);

  // مركز الخريطة: بين موقعك والوجهة (أو الوجهة إذا ما توفر موقعك)
  const center = me ? { latitude: (me.latitude + dest.latitude) / 2, longitude: (me.longitude + dest.longitude) / 2 } : dest;
  const destGeo = useMemo(() => ({ type: 'FeatureCollection' as const, features: [{ type: 'Feature' as const, properties: {}, geometry: { type: 'Point' as const, coordinates: [dest.longitude, dest.latitude] } }] }), [dest.latitude, dest.longitude]);
  const meGeo = useMemo(() => ({ type: 'FeatureCollection' as const, features: me ? [{ type: 'Feature' as const, properties: {}, geometry: { type: 'Point' as const, coordinates: [me.longitude, me.latitude] } }] : [] }), [me?.latitude, me?.longitude]);
  const routeGeo = useMemo(() => {
    const pts = line ?? (me ? [me, dest] : []);
    return { type: 'FeatureCollection' as const, features: pts.length > 1 ? [{ type: 'Feature' as const, properties: {}, geometry: { type: 'LineString' as const, coordinates: pts.map((p) => [p.longitude, p.latitude]) } }] : [] };
  }, [line, me?.latitude, me?.longitude, dest.latitude, dest.longitude]);

  const mapPref = usePrefs().mapStyle;
  const mapStyle = useMapStyle(isDarkTheme());
  const routePaint = getRoutePaint(isDarkTheme(), mapPref);
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Map
        style={{ flex: 1 }}
        mapStyle={mapStyle}
        attribution={false}
        logo={false}
        compass={false}>
        <Camera center={[center.longitude, center.latitude]} zoom={me ? 11 : 13} maxBounds={IRAQ_MAX_BOUNDS} duration={400} />
        <GeoJSONSource id="route" data={routeGeo}>
          <Layer id="route-casing" type="line" style={routePaint.casing} />
          <Layer id="route-line" type="line" style={routePaint.core} />
        </GeoJSONSource>
        <GeoJSONSource id="dest" data={destGeo}>
          <Layer id="dest-circle" type="circle" style={{ circleRadius: 9, circleColor: '#3B82F6', circleStrokeWidth: 3, circleStrokeColor: '#FFFFFF' }} />
        </GeoJSONSource>
        <GeoJSONSource id="me" data={meGeo}>
          <Layer id="me-circle" type="circle" style={{ circleRadius: 7, circleColor: '#2563EB', circleStrokeWidth: 3, circleStrokeColor: '#FFFFFF' }} />
        </GeoJSONSource>
      </Map>
      <MapCredit />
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
