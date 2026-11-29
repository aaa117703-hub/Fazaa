import { useSyncExternalStore } from 'react';

/**
 * حالة الاتصال: كل طلب للسيرفر يحدّثها (نجح = متصل، فشل بسبب الشبكة = بدون إنترنت).
 * بدون مكتبات إضافية، فيشتغل على كل الشاشات من نقطة وحدة.
 */
let offline = false;
const subs = new Set<() => void>();

function setOffline(v: boolean) {
  if (v === offline) return;
  offline = v;
  subs.forEach((f) => f());
}

export const markOnline = () => setOffline(false);
export const markOffline = () => setOffline(true);

const subscribe = (cb: () => void) => {
  subs.add(cb);
  return () => { subs.delete(cb); };
};
const getSnapshot = () => offline;

/** true إذا آخر طلب للسيرفر فشل بسبب الشبكة */
export function useOffline(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
