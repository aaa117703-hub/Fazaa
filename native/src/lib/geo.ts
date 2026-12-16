import * as Location from 'expo-location';
import { useSyncExternalStore } from 'react';

export type GeoFail = 'services_off' | 'denied' | 'timeout';
export class GeoError extends Error { constructor(public kind: GeoFail) { super(kind); } }
export type Fix = { latitude: number; longitude: number; approx: boolean };

// إشعار هادئ داخل الشاشة (شريط صغير) بدل نافذة Alert المنبثقة اللي تسد الشاشة
export type GeoNotice = { text: string } | null;
let notice: GeoNotice = null;
const subs = new Set<() => void>();
const setNotice = (n: GeoNotice) => { notice = n; subs.forEach((f) => f()); };
export const clearGeoNotice = () => { if (notice) setNotice(null); };
export function useGeoNotice(): GeoNotice {
  return useSyncExternalStore((cb) => { subs.add(cb); return () => { subs.delete(cb); }; }, () => notice, () => notice);
}

const withTimeout = <T,>(p: Promise<T>, ms: number): Promise<T> =>
  new Promise((res, rej) => { const t = setTimeout(() => rej(new Error('timeout')), ms); p.then((v) => { clearTimeout(t); res(v); }, (e) => { clearTimeout(t); rej(e); }); });

const RECENT_MS = 5 * 60 * 1000;   // آخر موقع محفوظ عمره 5 دقايق: يُستخدم فوراً
const OLD_MS = 60 * 60 * 1000;     // بعدها كاحتياط: آخر موقع معروف حتى ساعة
const READ_MS = 12000;             // قراءة متوازنة (واي فاي وداخل البيوت)
const LOW_MS = 8000;               // احتياط ثالث: دقة منخفضة (شبكة الاتصال) وأسرع

async function ensurePermission(): Promise<boolean> {
  let perm = await Location.getForegroundPermissionsAsync().catch(() => ({ status: 'denied' as const }));
  if (perm.status !== 'granted') perm = await Location.requestForegroundPermissionsAsync().catch(() => ({ status: 'denied' as const }));
  return perm.status === 'granted';
}

// الترتيب: آخر موقع (5 دقايق) ← متوازنة (12 ثانية) ← دقة منخفضة (8 ثواني) ← آخر موقع معروف (ساعة)
export async function getFix(): Promise<Fix> {
  if (!(await ensurePermission())) throw new GeoError('denied');
  if (!(await Location.hasServicesEnabledAsync().catch(() => true))) {
    // أندرويد: نطلب من النظام يشغّل الموقع مباشرة
    try { await Location.enableNetworkProviderAsync(); } catch { /* ما انشغّل */ }
    if (!(await Location.hasServicesEnabledAsync().catch(() => true))) throw new GeoError('services_off');
  }
  const recent = await Location.getLastKnownPositionAsync({ maxAge: RECENT_MS }).catch(() => null);
  if (recent) { clearGeoNotice(); return { latitude: recent.coords.latitude, longitude: recent.coords.longitude, approx: true }; }
  try {
    const r = await withTimeout(Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }), READ_MS);
    clearGeoNotice();
    return { latitude: r.coords.latitude, longitude: r.coords.longitude, approx: false };
  } catch { /* نكمّل للاحتياط */ }
  try {
    const r = await withTimeout(Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low }), LOW_MS);
    clearGeoNotice();
    return { latitude: r.coords.latitude, longitude: r.coords.longitude, approx: true };
  } catch { /* نكمّل */ }
  const old = await Location.getLastKnownPositionAsync({ maxAge: OLD_MS }).catch(() => null);
  if (old) return { latitude: old.coords.latitude, longitude: old.coords.longitude, approx: true };
  throw new GeoError('timeout');
}

// الموقع التقريبي لحالة «متاح»: ما نوقف السائق بسبب دقة GPS، وإذا فشل نستخدم آخر موقع محفوظ للكرين.
export async function getApproxFix(saved?: { latitude: number; longitude: number } | null): Promise<Fix> {
  const granted = await ensurePermission().catch(() => false);
  if (granted) {
    const recent = await Location.getLastKnownPositionAsync({ maxAge: RECENT_MS }).catch(() => null);
    if (recent) { clearGeoNotice(); return { latitude: recent.coords.latitude, longitude: recent.coords.longitude, approx: true }; }
    try {
      const r = await withTimeout(Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }), READ_MS);
      clearGeoNotice();
      return { latitude: r.coords.latitude, longitude: r.coords.longitude, approx: true };
    } catch { /* نكمّل */ }
    try {
      const r = await withTimeout(Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low }), LOW_MS);
      clearGeoNotice();
      return { latitude: r.coords.latitude, longitude: r.coords.longitude, approx: true };
    } catch { /* نكمّل */ }
    const old = await Location.getLastKnownPositionAsync({ maxAge: OLD_MS }).catch(() => null);
    if (old) return { latitude: old.coords.latitude, longitude: old.coords.longitude, approx: true };
  }
  if (saved && Number.isFinite(saved.latitude) && Number.isFinite(saved.longitude) && (saved.latitude !== 0 || saved.longitude !== 0)) {
    return { latitude: saved.latitude, longitude: saved.longitude, approx: true };
  }
  throw new GeoError(granted ? 'timeout' : 'denied');
}

// تقريب الإحداثية لمنزلتين (حوالي كيلومتر): هذا اللي يتخزن ويشوفه الزبون
export const approxCoord = (n: number) => Math.round(n * 100) / 100;

// بدل Alert: يظهر شريط هادئ داخل الشاشة فقط
export function geoAlert(e: unknown, manualHint = 'أو اختر محافظتك من القائمة.') {
  const k = e instanceof GeoError ? e.kind : 'timeout';
  const text = k === 'denied' ? 'الموقع مو مفعّل لسند جايك. فعّله من إعدادات الجهاز، ' + manualHint
    : k === 'services_off' ? 'خدمة الموقع مطفية. شغّلها من إعدادات الجهاز، ' + manualHint
    : 'ما قدرنا نحدد موقعك بسرعة. جرّب مرة ثانية، ' + manualHint;
  setNotice({ text });
}
