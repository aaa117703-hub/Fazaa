// خرائط «سند جايك»: حدود العراق، الملاحة بـ Google Maps، واتساب، الطقس، وحد السرعة التقديري.
import { useEffect, useState, type ComponentProps } from 'react';
import type { Map as MapLibreMap } from '@maplibre/maplibre-react-native';
import { Linking, Platform } from 'react-native';
import { GOVS, distKm } from '@/lib/data';

export const IRAQ_BOUNDS = {
  southWest: { latitude: 29.06, longitude: 38.79 },
  northEast: { latitude: 37.38, longitude: 48.57 },
} as const;

/** يفتح Google Maps للملاحة. إذا ما كان التطبيق مثبت يفتح المتصفح. (ما نستخدم canOpenURL لأن أندرويد يرجّع false بدون <queries>) */
export async function openGoogleMapsNavigation(destLat: number, destLng: number) {
  const appUrl =
    Platform.OS === 'ios'
      ? `comgooglemaps://?daddr=${destLat},${destLng}&directionsmode=driving`
      : `google.navigation:q=${destLat},${destLng}&mode=d`;
  const webUrl = `https://www.google.com/maps/dir/?api=1&destination=${destLat},${destLng}&travelmode=driving`;
  try {
    await Linking.openURL(appUrl);
  } catch {
    await Linking.openURL(webUrl);
  }
}

/** مشاركة الموقع الحالي عبر واتساب */
export async function shareLocationOnWhatsApp(lat: number, lng: number, note?: string) {
  const mapsLink = `https://maps.google.com/?q=${lat},${lng}`;
  const message = note
    ? `${note}\nموقعي الحالي على الخريطة:\n${mapsLink}`
    : `السلام عليكم، أحتاج مساعدة. موقعي الحالي على الخريطة:\n${mapsLink}`;
  await Linking.openURL(`https://wa.me/?text=${encodeURIComponent(message)}`);
}

/** حد السرعة التقديري: 80 كم/س داخل المدينة (قريب من مركز محافظة)، و120 كم/س خارجها. قيمة تقديرية. */
export function estimatedSpeedLimit(lat: number, lng: number): { kmh: number; inCity: boolean } {
  const nearest = GOVS.reduce((best, g) => {
    const d = distKm({ latitude: lat, longitude: lng }, { lat: g.lat, lng: g.lng });
    return d < best ? d : best;
  }, Infinity);
  const inCity = nearest <= 15;
  return { kmh: inCity ? 80 : 120, inCity };
}

export interface RouteWeatherAlert {
  summary: string;
  severity: 'normal' | 'warning';
  windKmh: number;
}

/** تنبيهات الطقس على المسار من Open-Meteo (مجاني بدون مفتاح). كل النتائج تقديرية. */
export async function fetchRouteWeatherAlert(lat: number, lng: number): Promise<RouteWeatherAlert | null> {
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=weather_code,wind_speed_10m,precipitation`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const cur = (await res.json())?.current;
    if (!cur) return null;

    const code = Number(cur.weather_code ?? 0);
    const windKmh = Math.round(Number(cur.wind_speed_10m ?? 0));
    const rain = Number(cur.precipitation ?? 0);

    if (rain > 0 || [51, 53, 55, 61, 63, 65, 80, 81, 82, 95].includes(code)) {
      return { summary: 'انتبه: أمطار على الطريق (تقديري)', severity: 'warning', windKmh };
    }
    if ([45, 48].includes(code)) {
      return { summary: 'انتبه: ضباب وانخفاض بالرؤية (تقديري)', severity: 'warning', windKmh };
    }
    if (windKmh >= 35) {
      return { summary: `انتبه: رياح/غبار محتمل (${windKmh} كم/س، تقديري)`, severity: 'warning', windKmh };
    }
    return { summary: 'الطريق واضح والطقس مستقر (تقديري)', severity: 'normal', windKmh };
  } catch {
    return null;
  }
}

// ===== MapLibre (OpenFreeMap) =====
// الستايلات مفتوحة بدون مفاتيح. الإسناد يظهر تلقائياً (attribution مفعّل).
export const IRAQ_MAP_STYLES = {
  light: 'https://tiles.openfreemap.org/styles/liberty',
  minimal: 'https://tiles.openfreemap.org/styles/positron',
  dark: 'https://tiles.openfreemap.org/styles/dark',
} as const;

// ===== هوية الخريطة: نعدّل ستايل OpenFreeMap وقت التشغيل (بدون سيرفر) =====
// نجيب JSON الستايل الأصلي ونغيّر ألوان الطرق وتسميات الشوارع. إذا فشل التحميل نرجع للرابط الأصلي.
// ملاحظة: أسماء الطبقات حسب مخطط OpenMapTiles (highway_* / road_*)، والتحقق النهائي على الجهاز.
type MapStyleJson = { layers: Record<string, unknown>[]; [k: string]: unknown };
// نفس نوع prop mapStyle في MapLibre (بدون ما نستورد اسم نوع غير مؤكد)
type MapStyleProp = NonNullable<ComponentProps<typeof MapLibreMap>['mapStyle']>;

function patchStyle(json: MapStyleJson, dark: boolean): MapStyleJson {
  const C_MAJOR = dark ? '#262B33' : '#3F4752';
  const C_MAJOR_CASING = dark ? '#1A1E24' : '#2A3038';
  const C_MINOR = dark ? '#4B5563' : '#B6BFC9';
  const C_BG = '#14181E';
  const C_HALO = dark ? '#0F1216' : '#FFFFFF';
  const out: Record<string, unknown>[] = [];
  for (const layer of json.layers) {
    const id = String(layer.id ?? '');
    const type = layer.type;
    const srcLayer = layer['source-layer'];
    const paint = { ...((layer.paint as Record<string, unknown>) ?? {}) };
    const layout = (layer.layout as Record<string, unknown>) ?? {};

    // المياه والأنهار بالأزرق الواضح (وأسماؤها سماوي فاتح بالداكن)
    if (srcLayer === 'water' && type === 'fill') {
      out.push({ ...layer, paint: { ...paint, 'fill-color': dark ? '#1D72C8' : '#60A5FA' } });
      continue;
    }
    if (srcLayer === 'waterway' && type === 'line') {
      out.push({ ...layer, paint: { ...paint, 'line-color': dark ? '#1D72C8' : '#60A5FA' } });
      continue;
    }
    if (srcLayer === 'water_name' && type === 'symbol' && dark) {
      out.push({ ...layer, paint: { ...paint, 'text-color': '#93C5FD' } });
      continue;
    }

    // خلفية الأرض الداكنة
    if (type === 'background' && dark) {
      out.push({ ...layer, paint: { ...paint, 'background-color': C_BG } });
      continue;
    }

    // تصنيف الطريق من اسم الطبقة والفلتر معاً (أسماء الطبقات ما نقدر نتحقق منها هنا)
    const text = `${id} ${JSON.stringify(layer.filter ?? '')}`;
    const isRoad = type === 'line' && (srcLayer === 'transportation' || /highway|road|street|tunnel|bridge/.test(id));
    if (isRoad && !/rail|ferry|aerialway|bridleway|pipeline/.test(text)) {
      const major = /motorway|trunk|primary|secondary/.test(text);
      // كل الشوارع أسفلتية: الرئيسية داكنة، والباقي رصاصي متصل (بدون ترابي)
      const casing = id.includes('casing');
      paint['line-color'] = major ? (casing ? C_MAJOR_CASING : C_MAJOR) : C_MINOR;
      out.push({ ...layer, paint });
      // خط متقطع ذهبي بالمنتصف للطرق الرئيسية (الطبقة الأصلية بدون casing)
      if (major && !casing) {
        out.push({
          id: `${id}-dash`,
          type: 'line',
          source: layer.source,
          'source-layer': srcLayer,
          filter: layer.filter,
          minzoom: 11,
          layout: { 'line-cap': 'butt', 'line-join': 'round' },
          paint: { 'line-color': '#FFC93C', 'line-width': 1.3, 'line-dasharray': [4, 4] },
        });
      }
      continue;
    }

    if (type === 'symbol' && layout['text-field'] !== undefined) {
      // العربية أولاً ثم الاسم العام، بدون تكرار الإنكليزي
      const newLayout = { ...layout, 'text-field': ['coalesce', ['get', 'name:ar'], ['get', 'name']] };
      paint['text-halo-color'] = C_HALO;
      paint['text-halo-width'] = 1.5;
      // الوضع الداكن: المدن ذهبية فاتحة، وأسماء الشوارع بيضاء ناعمة
      if (dark && srcLayer === 'place') paint['text-color'] = '#FFE082';
      if (dark && srcLayer === 'transportation_name') { paint['text-color'] = '#E2E8F0'; paint['text-halo-width'] = 1.2; }
      out.push({ ...layer, layout: newLayout, paint });
      continue;
    }

    out.push({ ...layer, paint });
  }
  return { ...json, layers: out };
}

const styleCache = new Map<string, Promise<MapStyleProp>>();

/** يرجّع ستايل الخريطة المعدّل (أو الرابط الأصلي عند الفشل) */
export function loadMapStyle(dark: boolean): Promise<MapStyleProp> {
  const url = dark ? IRAQ_MAP_STYLES.dark : IRAQ_MAP_STYLES.light;
  const key = dark ? 'dark' : 'light';
  let p = styleCache.get(key);
  if (!p) {
    p = fetch(url)
      .then((r) => (r.ok ? (r.json() as Promise<MapStyleJson>) : Promise.reject(new Error('style'))))
      .then((json) => patchStyle(json, dark) as unknown as MapStyleProp)
      .catch(() => url as MapStyleProp);
    styleCache.set(key, p);
  }
  return p;
}

/** Hook: يبدأ بالرابط الأصلي ويتبدّل للستايل المعدّل لما يجهز */
export function useMapStyle(dark: boolean): MapStyleProp {
  const url = dark ? IRAQ_MAP_STYLES.dark : IRAQ_MAP_STYLES.light;
  const [style, setStyle] = useState<MapStyleProp>(url);
  useEffect(() => {
    let off = false;
    setStyle(url);
    loadMapStyle(dark).then((s) => { if (!off) setStyle(s); });
    return () => { off = true; };
  }, [dark, url]);
  return style;
}

// حدود العراق بصيغة MapLibre: [lng, lat] للزاوية الجنوبية الغربية والشمالية الشرقية
// maxBounds في MapLibre v11 بصيغة [west, south, east, north]
export const IRAQ_MAX_BOUNDS: [number, number, number, number] = [
  IRAQ_BOUNDS.southWest.longitude,
  IRAQ_BOUNDS.southWest.latitude,
  IRAQ_BOUNDS.northEast.longitude,
  IRAQ_BOUNDS.northEast.latitude,
];

// نقطة الارتكاز الافتراضية عند فشل GPS: الناصرية (ذي قار)
export const IRAQ_START = { latitude: 31.0439, longitude: 46.2575 };

/** نقطة [lng, lat] بصيغة MapLibre من إحداثيات الشاشات */
export function lngLat(p: { latitude: number; longitude: number }): [number, number] {
  return [p.longitude, p.latitude];
}

/** GeoJSON لمجموعة نقاط (للدوائر على الخريطة) */
export function pointsGeo(points: { latitude: number; longitude: number }[]) {
  return {
    type: 'FeatureCollection' as const,
    features: points.map((p) => ({ type: 'Feature' as const, properties: {}, geometry: { type: 'Point' as const, coordinates: lngLat(p) } })),
  };
}

/** يحوّل أي شكل إحداثيات راجع من الخريطة ([lng,lat] أو {lat,lng}) إلى {latitude, longitude} */
export function toLatLng(c: unknown): { latitude: number; longitude: number } | null {
  if (Array.isArray(c) && c.length >= 2 && Number.isFinite(Number(c[0])) && Number.isFinite(Number(c[1]))) {
    return { latitude: Number(c[1]), longitude: Number(c[0]) };
  }
  const o = c as { lat?: number; lng?: number; latitude?: number; longitude?: number } | null;
  const la = o?.latitude ?? o?.lat;
  const lo = o?.longitude ?? o?.lng;
  return typeof la === 'number' && typeof lo === 'number' ? { latitude: la, longitude: lo } : null;
}

/** زوم مناسب لعرض نقطتين بفرق درجات (تقريبي) */
export function zoomForSpan(span: number): number {
  if (span > 0.2) return 10;
  if (span > 0.05) return 11.5;
  if (span > 0.01) return 13;
  return 14;
}
