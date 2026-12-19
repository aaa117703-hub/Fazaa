import * as Location from 'expo-location';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Camera, Map as MapLibre, Marker } from '@maplibre/maplibre-react-native';

import { MapPin, UserLocationMarker, type CraneStatus } from '@/components/MapPins';
import { Crane, distKm, fmtDist } from '@/lib/data';
import { IRAQ_MAP_STYLES, IRAQ_MAX_BOUNDS } from '@/lib/iraq-map';
import { shopsIn, type Shop } from '@/lib/shops';
import { supabase } from '@/lib/supabase';
import { C, R, fontFor, isDarkTheme } from '@/lib/theme';

type Pos = { latitude: number; longitude: number };
type Filter = 'all' | 'crane' | 'broken' | 'fuel' | 'repair' | 'oil';

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'الكل' },
  { key: 'crane', label: 'كرين متاح' },
  { key: 'broken', label: 'سيارة عاطلة' },
  { key: 'fuel', label: 'بانزين خانة' },
  { key: 'repair', label: 'محل تصليح' },
  { key: 'oil', label: 'تغيير دهن' },
];

const CREDIT = '© OpenFreeMap · © OpenMapTiles · © OpenStreetMap';

// الخريطة الرئيسية: MapLibre (OpenFreeMap) + الكرينات والمحلات بدبابيس، وموقعك بالنقطة الزرقاء.
// الوضع الداكن افتراضي، والحدود مقفولة على العراق.
export function HomeMap({ pos, src, cranes, height = 260, recenterKey = 0, onRecenter }: { pos: Pos; src: 'default' | 'gps' | 'manual'; cranes: Crane[]; height?: number; recenterKey?: number; onRecenter?: () => void }) {
  const dark = isDarkTheme();
  const [anchor, setAnchor] = useState<Pos>(pos);
  const lastKey = useRef(recenterKey);
  const pending = useRef(false);
  const hasCentered = useRef(false);
  const [filter, setFilter] = useState<Filter>('all');
  const [sel, setSel] = useState<{ kind: 'crane'; crane: Crane } | { kind: 'shop'; shop: Shop } | null>(null);
  const [shops, setShops] = useState<Shop[]>([]);
  const [speed, setSpeed] = useState(0);

  // مركز الكاميرا: يتغيّر فقط عند أول موقع، أو عند الضغط على زر إعادة التمركز
  useEffect(() => {
    if (recenterKey !== lastKey.current) { lastKey.current = recenterKey; pending.current = true; }
    if (pending.current || (!hasCentered.current && src === 'gps')) {
      pending.current = false;
      hasCentered.current = true;
      setAnchor(pos);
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

  // محلات التصليح القريبة (تُجلب فقط لما يكون الفلتر يشملها)
  useEffect(() => {
    if (filter !== 'all' && filter !== 'repair') { setShops([]); return; }
    let off = false;
    const box: [number, number, number, number] = [pos.longitude - 0.5, pos.latitude - 0.4, pos.longitude + 0.5, pos.latitude + 0.4];
    shopsIn(box).then((list) => { if (!off) setShops(list); }).catch(() => {});
    return () => { off = true; };
  }, [filter, pos.latitude, pos.longitude]);

  const showCranes = filter === 'all' || filter === 'crane';
  const visibleCranes = useMemo(() => (showCranes ? cranes.filter((c) => filter !== 'crane' || c.status === 'available') : []), [cranes, showCranes, filter]);
  const showShops = filter === 'all' || filter === 'repair';
  const center = useMemo(() => [anchor.longitude, anchor.latitude] as [number, number], [anchor.latitude, anchor.longitude]);

  return (
    <View style={{ gap: 8 }}>
    <View style={{ height, borderRadius: R.lg, overflow: 'hidden', borderWidth: 1, borderColor: C.line, backgroundColor: C.surface2 }}>
      <MapLibre
        style={{ flex: 1 }}
        mapStyle={dark ? IRAQ_MAP_STYLES.dark : IRAQ_MAP_STYLES.light}
        attribution={false}
        logo={false}
        compass={false}
        onPress={() => setSel(null)}>
        <Camera center={center} zoom={src === 'default' ? 6 : 13.5} maxBounds={IRAQ_MAX_BOUNDS} minZoom={5.5} duration={500} />

        {visibleCranes.map((c) => (
          <Marker key={c.id} id={c.id} lngLat={[c.lng, c.lat]} anchor="bottom" onPress={() => setSel({ kind: 'crane', crane: c })}>
            <MapPin type="crane" craneStatus={(c.status === 'busy' ? 'busy' : 'available') as CraneStatus} size={34} />
          </Marker>
        ))}

        {showShops && shops.map((s) => (
          <Marker key={'s' + s.id} id={'s' + s.id} lngLat={[s.lng, s.lat]} anchor="bottom" onPress={() => setSel({ kind: 'shop', shop: s })}>
            <MapPin type="repair" size={30} />
          </Marker>
        ))}

        {src === 'gps' && (
          <Marker id="me" lngLat={[pos.longitude, pos.latitude]} anchor="center">
            <UserLocationMarker size={26} />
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
          <Text style={{ color: C.text, fontFamily: fontFor('800'), fontSize: 15 }}>{speed}</Text>
          <Text style={{ color: C.muted, fontFamily: fontFor('600'), fontSize: 9 }}>كم/س</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="الرجوع إلى موقعي"
          onPress={() => onRecenter?.()}
          style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, backgroundColor: '#FFC93C', alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.85 : 1, shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 6, shadowOffset: { width: 0, height: 3 }, elevation: 5 })}>
          <Text style={{ color: '#14171A', fontFamily: fontFor('800'), fontSize: 18 }}>◎</Text>
        </Pressable>
      </View>

      {/* إسناد الخريطة (مختصر وشفاف) */}
      <Text pointerEvents="none" style={{ position: 'absolute', left: 8, top: sel ? 92 : 8, color: dark ? '#AEBBCA' : '#3C4753', backgroundColor: dark ? 'rgba(20,23,26,0.45)' : 'rgba(255,255,255,0.5)', fontSize: 8, paddingHorizontal: 4, borderRadius: 4 }}>{CREDIT}</Text>

    </View>

    {/* شريط الفلاتر الأفقي تحت الخريطة */}
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 2 }}>
      {FILTERS.map((f) => {
        const on = filter === f.key;
        return (
          <Pressable
            key={f.key}
            accessibilityRole="button"
            onPress={() => { setFilter(f.key); setSel(null); }}
            style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: R.pill, backgroundColor: on ? '#FFC93C' : C.surface2, borderWidth: 1, borderColor: on ? '#FFC93C' : C.line }}>
            <Text style={{ color: on ? '#14171A' : C.text, fontFamily: fontFor('700'), fontSize: 12.5 }}>{f.label}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
    </View>
  );
}
