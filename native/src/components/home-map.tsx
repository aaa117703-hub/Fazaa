import React, { useMemo } from 'react';
import { View } from 'react-native';
import { Camera, GeoJSONSource, Layer, Map } from '@maplibre/maplibre-react-native';
import { IRAQ_MAP_STYLES, IRAQ_MAX_BOUNDS, IRAQ_MIN_ZOOM } from '@/lib/iraq-map';
import { Crane } from '@/lib/data';
import { C, R, isDarkTheme } from '@/lib/theme';

type Pos = { latitude: number; longitude: number };

// الخريطة الرئيسية: MapLibre (OpenFreeMap) + الكرينات + موقعك. الحدود مقفولة على العراق عبر maxBounds.
export function HomeMap({ pos, src, cranes, height = 260 }: { pos: Pos; src: 'default' | 'gps' | 'manual'; cranes: Crane[]; height?: number }) {
  const dark = isDarkTheme();
  const cranesGeo = useMemo(
    () => ({
      type: 'FeatureCollection' as const,
      features: cranes.map((c) => ({
        type: 'Feature' as const,
        id: c.id,
        properties: {
          color: c.status === 'available' ? C.ok : C.warn,
          ring: c.tier === 'diamond' ? C.info : c.tier === 'gold' ? C.accent : '#FFFFFF',
          radius: c.tier === 'diamond' ? 9 : c.tier === 'gold' ? 8 : 6,
        },
        geometry: { type: 'Point' as const, coordinates: [c.lng, c.lat] },
      })),
    }),
    [cranes]
  );
  const meGeo = useMemo(
    () => ({ type: 'FeatureCollection' as const, features: [{ type: 'Feature' as const, properties: {}, geometry: { type: 'Point' as const, coordinates: [pos.longitude, pos.latitude] } }] }),
    [pos.latitude, pos.longitude]
  );

  return (
    <View style={{ height, borderRadius: R.lg, overflow: 'hidden', borderWidth: 1, borderColor: C.line }}>
      <Map
        style={{ flex: 1 }}
        mapStyle={dark ? IRAQ_MAP_STYLES.dark : IRAQ_MAP_STYLES.light}
        attribution={true}
        logo={false}
        compass={false}>
        <Camera
          centerCoordinate={[pos.longitude, pos.latitude] as [number, number]}
          zoomLevel={src === 'default' ? 6 : 12}
          minZoomLevel={IRAQ_MIN_ZOOM}
          maxBounds={IRAQ_MAX_BOUNDS}
          animationDuration={400}
        />
        <GeoJSONSource id="cranes" data={cranesGeo}>
          <Layer
            id="cranes-circle"
            type="circle"
            style={{ circleRadius: ['get', 'radius'], circleColor: ['get', 'color'], circleStrokeWidth: 3, circleStrokeColor: ['get', 'ring'] }}
          />
        </GeoJSONSource>
        {src === 'gps' && (
          <GeoJSONSource id="me" data={meGeo}>
            <Layer id="me-circle" type="circle" style={{ circleRadius: 7, circleColor: '#2563EB', circleStrokeWidth: 3, circleStrokeColor: '#FFFFFF' }} />
          </GeoJSONSource>
        )}
      </Map>
    </View>
  );
}

