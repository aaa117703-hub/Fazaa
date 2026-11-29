import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

/** أقصى حجم للوثيقة: نفس حد الحاوية driver-docs في السيرفر (5MB) */
export const DOC_MAX_BYTES = 5 * 1024 * 1024;

/** يتحقق من بايتات الملف الفعلية: JPEG يبدأ دائماً بـ FF D8 FF، بغض النظر عن الامتداد أو نوع المحتوى المعلن */
export function isJpeg(buf: ArrayBuffer): boolean {
  const b = new Uint8Array(buf);
  return b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
}

/** يصغّر الصورة ويضغطها قبل الرفع. إذا فشل لأي سبب نرجع الصورة الأصلية (ما نوقف المستخدم). */
export async function shrink(uri: string, opt: { width: number; format?: 'jpeg' | 'webp'; quality?: number; base64?: boolean }): Promise<{ uri: string; base64?: string }> {
  try {
    const ctx = ImageManipulator.manipulate(uri);
    ctx.resize({ width: opt.width, height: null });
    const img = await ctx.renderAsync();
    const out = await img.saveAsync({ format: opt.format === 'webp' ? SaveFormat.WEBP : SaveFormat.JPEG, compress: opt.quality ?? 0.7, base64: opt.base64 });
    return { uri: out.uri, base64: out.base64 ?? undefined };
  } catch { return { uri }; }
}
