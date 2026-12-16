// صورة مكان السيارة للطلب: رفع خاص (bucket order_location_photos) وعرض عبر رابط موقّت
import * as ImagePicker from 'expo-image-picker';
import { Alert } from 'react-native';
import { shrink } from '@/lib/image';
import { supabase } from '@/lib/supabase';

export const ORDER_PHOTO_BUCKET = 'order_location_photos';

/** يفتح الكاميرا أو الألبوم ويرجّع الصورة مضغوطة (أو null إذا ألغى المستخدم) */
export async function pickOrderPhoto(cam: boolean): Promise<string | null> {
  const perm = cam ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) {
    Alert.alert(cam ? 'الكاميرا مغلقة' : 'الصور مغلقة', 'فعّل الوصول من إعدادات الجهاز.');
    return null;
  }
  const opt: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.6 };
  const r = cam ? await ImagePicker.launchCameraAsync(opt) : await ImagePicker.launchImageLibraryAsync(opt);
  if (r.canceled || !r.assets[0]) return null;
  const small = await shrink(r.assets[0].uri, { width: 1024, quality: 0.7 });
  return small.uri;
}

/** يرفع الصورة للطلب ويربطها به. المسار يبدأ برقم الطلب، والسيرفر يتحقق من ذلك. */
export async function uploadOrderPhoto(requestId: string, uri: string): Promise<void> {
  const res = await fetch(uri);
  const buf = await res.arrayBuffer();
  const path = `${requestId}/${Date.now()}.jpg`;
  const { error } = await supabase.storage.from(ORDER_PHOTO_BUCKET).upload(path, buf, { contentType: 'image/jpeg', upsert: false });
  if (error) throw error;
  const { error: rpcErr } = await supabase.rpc('set_request_photo', { p_request_id: requestId, p_path: path });
  if (rpcErr) throw rpcErr;
}

/** رابط موقّت (ساعة) لعرض الصورة للطرفين فقط */
export async function orderPhotoUrl(path: string): Promise<string | null> {
  const { data, error } = await supabase.storage.from(ORDER_PHOTO_BUCKET).createSignedUrl(path, 3600);
  if (error) return null;
  return data?.signedUrl ?? null;
}
