import * as Location from 'expo-location';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Camera, Map as MapLibre, Marker } from '@maplibre/maplibre-react-native';

import { MapPin, UserLocationMarker, type CraneStatus } from '@/components/MapPins';
import { Crane, distKm, fmtDist } from '@/lib/data';
import { IRAQ_MAX_BOUNDS, useMapStyle } from '@/lib/iraq-map';
import { shopsIn, type Shop } from '@/lib/shops';
import { usePrefs } from '@/lib/prefs';
import { C, R, fontFor, isDarkTheme } from '@/lib/theme';

type Pos = { latitude: number; longitude: number };

const CREDIT = '© OpenFreeMap · © OpenMapTiles · © OpenStreetMap';
const ZOOM_GPS = 14.5;
const ZOOM_DEFAULT = 6;

// الخريطة الرئيسية: MapLibre (OpenFreeMap) + الكرينات والمحلات بدبابيس، وموقعك بالنقطة الزرقاء.
// شكل الخريطة (داكن/فاتح) يتبع إعداد «مظهر الخريطة»، والحدود مقفولة على العراق.
export function HomeMap({ pos, src, cranes, height = 260, recenterKey = 0, onRecenter }: { pos: Pos; src: 'default' | 'gps' | 'manual'; cranes: Crane[]; height?: number; recenterKey?: number; onRecenter?: () => void }) {
  const mapDark = usePrefs().mapStyle !== 'light';
  const mapStyle = useMapStyle(mapDark);
  const dark = isDarkTheme();
  const [anchor, setAnchor] = useState<Pos>(pos);
  const lastKey = useRef(recenterKey);
  const pending = useRef(false);
  const hasCentered = useRef(false);
  const cam = useRef<React.ElementRef<typeof Camera> | null>(null);
  const [sel, setSel] = useState<{ kind: 'crane'; crane: Crane } | { kind: 'shop'; shop: Shop } | null>(null);
  const [shops, setShops] = useState<Shop[]>([]);
  const [speed, setSpeed] = useState(0);
  const [heading, setHeading] = useState(0);
  const [compass, setCompass] = useState(false);
  const tapStep = useRef(0);

  // اتجاه الجهاز (البوصلة): نقرّب لـ 2 درجة حتى ما نعيد الرسم كل ثانية
  useEffect(() => {
    let sub: Location.LocationSubscription | null = null;
    let alive = true;
    Location.watchHeadingAsync((h) => {
      if (!alive) return;
      const v = h.trueHeading >= 0 ? h.trueHeading : h.magHeading;
      setHeading(Math.round(v / 2) * 2);
    }).then((s) => { if (alive) sub = s; else s.remove(); }).catch(() => {});
    return () => { alive = false; sub?.remove(); };
  }, []);

  // زر إعادة التمركز: ضغطة فردية = تمركز والشمال للأعلى، ضغطة زوجية = وضع البوصلة (الخريطة تدور مع الجهاز)
  const onRecenterPress = () => {
    tapStep.current += 1;
    if (tapStep.current % 2 === 1) { setCompass(false); onRecenter?.(); }
    else setCompass(true);
  };

  // مركز الكاميرا: يتغيّر عند أول موقع GPS، أو عند الضغط على زر إعادة التمركز
  useEffect(() => {
    if (recenterKey !== lastKey.current) { lastKey.current = recenterKey; pending.current = true; }
    // ننتظر موقع GPS الحقيقي (ما نستخدم الإحداثي الافتراضي) ثم نطير إليه
    const first = !hasCentered.current && src === 'gps';
    if ((pending.current && src === 'gps') || first) {
      pending.current = false;
      hasCentered.current = true;
      setAnchor(pos);
      cam.current?.flyTo({ center: [pos.longitude, pos.latitude], zoom: ZOOM_GPS, duration: 600 });
    }
  }, [recenterKey, src, pos.latitude, pos.longitude]);

  // السرعة الحالية من GPS (تُوقف عند الخروج)
  useEffect(() => {
    let sub: Location.LocationSubscription | null = null;
    let alive = true;
    Location.watchPositionAsync({ accuracy: Location.Accuracy.Balanced, distanceInterval: 10 }, (loc) => {
      if (!alive) return;
      const ms = loc.coords.speed ?? 0;
      setSpeed(ms > 0.5 ? Math.round(ms * 3.6) : 0);
    }).then((s) => { if (alive) sub = s; else s.remove(); }).catch(() => {});
    return () => { alive = false; sub?.remove(); };
  }, []);

  // محلات التصليح القريبة
  useEffect(() => {
    let off = false;
    const box: [number, number, number, number] = [pos.longitude - 0.5, pos.latitude - 0.4, pos.longitude + 0.5, pos.latitude + 0.4];
    shopsIn(box).then((list) => { if (!off) setShops(list); }).catch(() => {});
    return () => { off = true; };
  }, [pos.latitude, pos.longitude]);

  const center = useMemo(() => [anchor.longitude, anchor.latitude] as [number, number], [anchor.latitude, anchor.longitude]);

  return (
    <View style={{ height, borderRadius: R.lg, overflow: 'hidden', borderWidth: 1, borderColor: C.line, backgroundColor: C.surface2 }}>
      <MapLibre
        style={{ flex: 1 }}
        mapStyle={mapStyle}
        attribution={false}
        logo={false}
        compass={false}
        onPress={() => setSel(null)}>
        <Camera ref={cam} center={center} zoom={src === 'default' ? ZOOM_DEFAULT : ZOOM_GPS} heading={compass ? heading : 0} maxBounds={IRAQ_MAX_BOUNDS} minZoom={5.5} duration={500} />

        {cranes.map((c) => (
          <Marker key={c.id} id={c.id} lngLat={[c.lng, c.lat]} anchor="bottom" onPress={() => setSel({ kind: 'crane', crane: c })}>
            <MapPin type="crane" craneStatus={(c.status === 'busy' ? 'busy' : 'available') as CraneStatus} size={34} />
          </Marker>
        ))}

        {shops.map((s) => (
          <Marker key={'s' + s.id} id={'s' + s.id} lngLat={[s.lng, s.lat]} anchor="bottom" onPress={() => setSel({ kind: 'shop', shop: s })}>
            <MapPin type="repair" size={30} />
          </Marker>
        ))}

        {src === 'gps' && (
          <Marker id="me" lngLat={[pos.longitude, pos.latitude]} anchor="center">
            <UserLocationMarker size={26} heading={heading} />
          </Marker>
        )}
      </MapLibre>

      {/* بطاقة التفاصيل عند الضغط على دبوس */}
      {sel && (
        <View style={{ position: 'absolute', top: 8, left: 8, right: 8, backgroundColor: C.surface, borderRadius: R.md, borderWidth: 1, borderColor: C.line, padding: 10, gap: 2 }}>
          {sel.kind === 'crane' ? (
            <>
              <Text style={{ color: C.text, fontFamily: fontFor('800'), fontSize: 14 }}>{sel.crane.name}{sel.crane.verified ? ' ✓' : ''}</Text>
              <Text style={{ color: C.muted, fontFamily: fontFor('600'), fontSize: 12 }}>
                {sel.crane.type} • {sel.crane.status === 'available' ? 'متاح' : 'مشغول'} • {fmtDist(distKm(pos, sel.crane))}
                {sel.crane.rating_avg ? ' • ' + Number(sel.crane.rating_avg).toFixed(1) + ' ★' : ''}
              </Text>
            </>
          ) : (
            <>
              <Text style={{ color: C.text, fontFamily: fontFor('800'), fontSize: 14 }}>{sel.shop.name}</Text>
              <Text style={{ color: C.muted, fontFamily: fontFor('600'), fontSize: 12 }}>محل تصليح • {fmtDist(distKm(pos, sel.shop))}</Text>
            </>
          )}
        </View>
      )}

      {/* عداد السرعة (أسفل اليسار) وزر إعادة التمركز الذهبي (أسفل اليمين) */}
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 8, right: 8, bottom: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: dark ? 'rgba(20,23,26,0.82)' : 'rgba(255,255,255,0.9)', borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: C.text, fontFamily: fontFor('800'), fontSize: 15, lineHeight: 19, textAlign: 'center' }}>{speed}</Text>
          <Text style={{ color: C.muted, fontFamily: fontFor('600'), fontSize: 9, lineHeight: 14, paddingTop: 2, textAlign: 'center' }}>كم/س</Text>
        </View>
        <TouchableOpacity
          onPress={onRecenterPress}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel="الرجوع إلى موقعي"
          style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: '#FFC93C', alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.28, shadowRadius: 8, elevation: 6 }}>
          <Svg width={19} height={19} viewBox="0 0 24 24" fill="none">
            <Path
              d="M20.8 3.2c.55.55.62 1.4.18 2.15L13.1 20.6c-.45.82-1.66.74-1.99-.14l-1.95-5.62-5.62-1.95c-.88-.33-.96-1.54-.14-1.99L18.65 3.02c.75-.44 1.6-.37 2.15.18z"
              fill="#14171A"
              transform="translate(-1.2, 1.2)"
            />
          </Svg>
        </TouchableOpacity>
      </View>

      {/* إسناد الخريطة: بالحافة السفلية، صغير وشفاف */}
      <Text pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 2, textAlign: 'center', fontSize: 8, opacity: 0.5, color: mapDark ? '#AEBBCA' : '#3C4753' }}>{CREDIT}</Text>
    </View>
  );
}
