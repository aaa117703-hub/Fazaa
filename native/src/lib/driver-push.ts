import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { Platform } from 'react-native';

import { supabase } from '@/lib/supabase';

// إشعارات الطلبات الجديدة للسائق: الإشعار يجي من السيرفر (Expo Push) لما يصير الطلب مرئي لك.
// داخل التطبيق يظهر البانر بدل إشعار النظام، فنخفي إشعار الدفع الداخلي لهذا النوع.
let handlerSet = false;
function ensureHandler() {
  if (handlerSet) return;
  handlerSet = true;
  try {
    Notifications.setNotificationHandler({
      handleNotification: async (n) => {
        const inApp = (n.request.content.data as { kind?: string } | undefined)?.kind === 'new_request';
        return { shouldShowBanner: !inApp, shouldShowList: !inApp, shouldPlaySound: !inApp, shouldSetBadge: false };
      },
    });
  } catch { /* */ }
}

/** يسجّل توكن الجهاز للمستخدم (سائق أو زبون) ويطلب إذن الإشعارات أول مرة. يرجع true إذا تم الحفظ. */
export async function registerPush(role: 'driver' | 'customer'): Promise<boolean> {
  ensureHandler();
  try {
    if (!Device.isDevice) return false;
    let p = await Notifications.getPermissionsAsync();
    if (!p.granted && p.canAskAgain) p = await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowBadge: true, allowSound: true } });
    if (!p.granted) return false;
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('requests', { name: 'طلبات السحب', importance: Notifications.AndroidImportance.MAX, sound: 'default' }).catch(() => {});
    }
    const projectId = (Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined)?.eas?.projectId ?? Constants.easConfig?.projectId;
    const tk = await Notifications.getExpoPushTokenAsync({ projectId });
    const { error } = await supabase.rpc('set_expo_push_token', { p_token: tk.data, p_role: role });
    return !error;
  } catch {
    return false;
  }
}

/** الضغط على الإشعار: السائق يفتح لوحة السائق أو الوظيفة، والزبون يفتح شاشة طلباته. يرجع دالة إلغاء الاشتراك. */
export function listenPushTaps(): () => void {
  ensureHandler();
  const sub = Notifications.addNotificationResponseReceivedListener((res) => {
    const d = res.notification.request.content.data as { request_id?: string; kind?: string; to?: string } | undefined;
    if (!d) return;
    if (d.kind === 'new_request' && d.request_id) {
      router.navigate({ pathname: '/(tabs)/driver', params: { req: d.request_id } } as never);
    } else if (d.to === 'job' && d.request_id) {
      router.navigate({ pathname: '/job', params: { id: d.request_id } } as never);
    } else if (d.to === 'request') {
      router.navigate('/request' as never);
    }
  });
  return () => sub.remove();
}
