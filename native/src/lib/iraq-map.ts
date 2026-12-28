// خرائط «سند جايك»: حدود العراق، الملاحة بـ Google Maps، واتساب، الطقس، وحد السرعة التقديري.
import { Linking, Platform } from 'react-native';
import { GOVS, distKm } from '@/lib/data';
import { usePrefs } from '@/lib/prefs';
import { resolveMapStyleUrl } from '@/config/mapStyles';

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
// مرجع قديم (غير مستخدم): الستايلات الفعلية في src/config/mapStyles.ts
export const IRAQ_MAP_STYLES = {
  light: 'https://tiles.openfreemap.org/styles/liberty',
  minimal: 'https://tiles.openfreemap.org/styles/positron',
  dark: 'https://tiles.openfreemap.org/styles/dark',
} as const;

// الستايل: ألوان OpenFreeMap الأصلية بدون أي تعديل على الطرق (لا خطوط صفراء ولا خلفية سوداء).
// الفاتح والداكن والتلقائي (يتبع التطبيق) في src/config/mapStyles.ts
export function useMapStyle(appIsDark: boolean): string {
  const mode = usePrefs().mapStyle;
  return resolveMapStyleUrl(appIsDark, mode);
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
