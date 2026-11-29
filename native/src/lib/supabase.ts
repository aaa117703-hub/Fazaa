import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

import { markOffline, markOnline } from '@/lib/net';

// المفتاح العام (publishable) مخصّص للعميل وآمن للنشر؛ الحماية عبر سياسات RLS.
const URL = 'https://hwlpzlfimplzkdleaclw.supabase.co';
const KEY = 'sb_publishable_8MXXYiGMYODBil-jcNuwWg_fwrowc_a';

// كل طلب للسيرفر يمر من هنا: إذا فشل بسبب الشبكة نعلن «بدون إنترنت»، وإذا نجح نرجعها متصلة.
const netFetch: typeof fetch = (input, init) =>
  fetch(input, init).then(
    (r) => { markOnline(); return r; },
    (e: unknown) => {
      if ((e as { name?: string } | null)?.name !== 'AbortError') markOffline();
      throw e;
    },
  );

export const supabase = createClient(URL, KEY, {
  global: { fetch: netFetch },
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
