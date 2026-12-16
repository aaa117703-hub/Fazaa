// رسم المسار وحساب المسافة والوقت داخل التطبيق مجاناً (OSRM العام، بدون مفاتيح).
// مهلة 8 ثواني: إذا الخدمة العامة تأخرت، نرجّع null ويبقى الخط المباشر بدل ما يعلق التطبيق.
export interface LatLng {
  latitude: number;
  longitude: number;
}

export interface InAppRouteResult {
  coordinates: LatLng[];
  distanceKm: number;
  durationMin: number;
}

const OSRM_TIMEOUT_MS = 8000;

export async function fetchInAppRoute(origin: LatLng, destination: LatLng): Promise<InAppRouteResult | null> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), OSRM_TIMEOUT_MS);
  try {
    const url =
      `https://router.project-osrm.org/route/v1/driving/` +
      `${origin.longitude},${origin.latitude};${destination.longitude},${destination.latitude}` +
      `?overview=full&geometries=geojson`;

    const res = await fetch(url, { signal: ctl.signal });
    if (!res.ok) return null;

    const data = await res.json();
    const route = data?.routes?.[0];
    if (!route?.geometry?.coordinates?.length) return null;

    // GeoJSON يرجّع [lng, lat]، نحوّله لصيغة MapView
    const coordinates: LatLng[] = route.geometry.coordinates.map(
      ([lng, lat]: [number, number]) => ({ latitude: lat, longitude: lng })
    );
    const distanceKm = Number((route.distance / 1000).toFixed(1));
    const durationMin = Math.max(1, Math.round(route.duration / 60));
    return { coordinates, distanceKm, durationMin };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
