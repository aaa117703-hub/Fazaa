// خرائط «سند جايك»: حدود العراق، الملاحة بـ Google Maps، واتساب، الطقس، وحد السرعة التقديري.
import { Linking, Platform } from 'react-native';
import { GOVS, distKm } from '@/lib/data';

export const IRAQ_BOUNDS = {
  southWest: { latitude: 29.06, longitude: 38.79 },
  northEast: { latitude: 37.38, longitude: 48.57 },
} as const;

// أقل تكبير مسموح: يمنع التصغير للدرجة اللي تطلع فيها الدول المجاورة
export const IRAQ_MIN_ZOOM = 5.6;

type Region = { latitude: number; longitude: number; latitudeDelta: number; longitudeDelta: number };

const IRAQ_LAT_SPAN = IRAQ_BOUNDS.northEast.latitude - IRAQ_BOUNDS.southWest.latitude;
const IRAQ_LNG_SPAN = IRAQ_BOUNDS.northEast.longitude - IRAQ_BOUNDS.southWest.longitude;
const IRAQ_CENTER = {
  latitude: (IRAQ_BOUNDS.northEast.latitude + IRAQ_BOUNDS.southWest.latitude) / 2,
  longitude: (IRAQ_BOUNDS.northEast.longitude + IRAQ_BOUNDS.southWest.longitude) / 2,
};

/** يقيّد الحواف المرئية للشاشة (المركز ± نصف المدى) داخل حدود العراق */
export function clampRegionToIraq(r: Region): Region {
  // لو المدى أكبر من العراق نفسه نرجّع المركز للعراق ونثبّت المدى على حجمه
  const latitudeDelta = Math.min(r.latitudeDelta, IRAQ_LAT_SPAN);
  const longitudeDelta = Math.min(r.longitudeDelta, IRAQ_LNG_SPAN);

  const halfLat = latitudeDelta / 2;
  const halfLng = longitudeDelta / 2;
  const minLat = IRAQ_BOUNDS.southWest.latitude + halfLat;
  const maxLat = IRAQ_BOUNDS.northEast.latitude - halfLat;
  const minLng = IRAQ_BOUNDS.southWest.longitude + halfLng;
  const maxLng = IRAQ_BOUNDS.northEast.longitude - halfLng;

  const latitude = minLat > maxLat ? IRAQ_CENTER.latitude : Math.min(Math.max(r.latitude, minLat), maxLat);
  const longitude = minLng > maxLng ? IRAQ_CENTER.longitude : Math.min(Math.max(r.longitude, minLng), maxLng);
  return { latitude, longitude, latitudeDelta, longitudeDelta };
}

/** يطبّق حدود العراق على الخريطة (iOS فقط حسب react-native-maps)، والباقي يتكفّل به clampRegionToIraq */
export function applyIraqBounds(map: { setMapBoundaries?: (ne: { latitude: number; longitude: number }, sw: { latitude: number; longitude: number }) => void } | null) {
  if (Platform.OS !== 'ios' || !map?.setMapBoundaries) return;
  try {
    map.setMapBoundaries(IRAQ_BOUNDS.northEast, IRAQ_BOUNDS.southWest);
  } catch {
    /* الحد الاحتياطي موجود في clampRegionToIraq */
  }
}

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

// طبقات الخريطة المجانية (بدون مفاتيح): CARTO فاتح/داكن، مبنية على بيانات OpenStreetMap
export const MAP_TILES = {
  light: 'https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png',
  dark: 'https://basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png',
} as const;
// الإسناد مطلوب قانونياً مع هذي الطبقات
export const MAP_ATTRIBUTION = '© OpenStreetMap · © CARTO';

// ===== MapLibre (OpenFreeMap) =====
// الستايلات مفتوحة بدون مفاتيح. الإسناد يظهر تلقائياً (attribution مفعّل).
export const IRAQ_MAP_STYLES = {
  light: 'https://tiles.openfreemap.org/styles/liberty',
  minimal: 'https://tiles.openfreemap.org/styles/positron',
  dark: 'https://tiles.openfreemap.org/styles/dark',
} as const;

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
