import type { ReactNode } from 'react';

export type PlusAudience = 'driver' | 'customer';
export type PlusBilling = 'monthly' | 'yearly';

export interface PlusPerk {
  ok: boolean;
  text: string;
}

export interface PlusPlanContent {
  eyebrow: string;
  titlePrefix: string;
  titleHighlight: string;
  titleSuffix: string;
  subtitle: string;
  proof: string;
  sampleInitial: string;
  sampleName: string;
  sampleVerified: string;
  sampleMeta: string;
  sampleId: string;
  ctaLabel: string;
  /** عدّل السعر هنا عند الإطلاق (اتركه null لعرض «سعر مرن») */
  monthlyPriceIQD: number | null;
  yearlyPriceIQD: number | null;
  /** السعر الأساسي المخطط عليه (يظهر مشطوباً) */
  monthlyRegularPriceIQD?: number | null;
  /** سطر العرض (مثلاً خصم لأول 3 أشهر) */
  launchNote?: string | null;
  freePerks: PlusPerk[];
  plusPerks: PlusPerk[];
}

export const SANAD_PLUS_PRIORITY_SECONDS = 20;

export const SANAD_PLUS_PLANS: Record<PlusAudience, PlusPlanContent> = {
  driver: {
    eyebrow: 'مزايا خاصة لأهل الكرينات',
    titlePrefix: 'استلم ',
    titleHighlight: 'أقرب الطلبات',
    titleSuffix: ' قبل الكل',
    subtitle:
      'تنبيه مبكر بـ 20 ثانية للطلبات القريبة قبل باقي السائقين، مع شارة بلس الذهبية وخصم 15% من المتجر.',
    proof: 'سحبة وحدة إضافية بالشهر تغطي قيمة اشتراكك!',
    sampleInitial: 'أ',
    sampleName: 'أبو علي',
    sampleVerified: 'موثق ✓',
    sampleMeta: 'كرين الناصرية · أولوية قبل الكل',
    sampleId: 'SP-DRV-1042',
    ctaLabel: 'اشترك بسند بلس — لأهل الكرينات',
    monthlyPriceIQD: 15000,
    yearlyPriceIQD: 250000,
    monthlyRegularPriceIQD: 25000,
    launchNote: 'خصم 40% لأول 3 أشهر',
    freePerks: [
      { ok: true, text: 'استلام الطلبات العادية' },
      { ok: true, text: 'شارة موثق فقط' },
      { ok: false, text: 'بدون أولوية 20 ثانية' },
      { ok: false, text: 'سعر المتجر العادي' },
    ],
    plusPerks: [
      { ok: true, text: 'أولوية استلام أقرب الطلبات (قبل الكل بـ 20 ثانية)' },
      { ok: true, text: 'شارة «بلس» ذهبية جنب التوثيق' },
      { ok: true, text: 'خصم 15% من متجر سند بلس' },
      { ok: true, text: 'عروض الورش وأولوية الدعم' },
    ],
  },
  customer: {
    eyebrow: 'مزايا خاصة لأصحاب السيارات',
    titlePrefix: 'وفّر بكل ',
    titleHighlight: 'طلب سحب',
    titleSuffix: ' وصيانة',
    subtitle:
      'خصم 15% على أغراض السيارات وبكج الطوارئ، وأولوية إرسال أقرب كرين متاح وقت الحاجة.',
    proof: 'طلب واحد أو تبديل دهن يرجّعلك فلوس الاشتراك!',
    sampleInitial: 'ي',
    sampleName: 'ياسر',
    sampleVerified: 'حساب مفعّل',
    sampleMeta: 'عضو سند بلس · خصومات الورش والمتجر',
    sampleId: 'SP-CST-2048',
    ctaLabel: 'اشترك بسند بلس — للزبائن',
    monthlyPriceIQD: 5000,
    yearlyPriceIQD: 50000,
    freePerks: [
      { ok: true, text: 'طلب سحب عادي' },
      { ok: true, text: 'نقاط ولاء عادية' },
      { ok: false, text: 'بدون خصم المتجر' },
      { ok: false, text: 'بدون أولوية كرين' },
    ],
    plusPerks: [
      { ok: true, text: 'أولوية إرسال أقرب كرين متاح' },
      { ok: true, text: 'خصم 15% على المتجر وبكج الطوارئ' },
      { ok: true, text: 'خصومات حصرية بالورش والمغاسل' },
      { ok: true, text: 'نقاط ولاء مضاعفة' },
    ],
  },
};

export function formatPlusPrice(price: number | null, billing: PlusBilling): string {
  const unit = billing === 'yearly' ? 'سنوي (وفّر شهرين)' : 'شهري';
  if (price == null) return `سعر مرن / ${unit}`;
  return `${price.toLocaleString('en-US')} د.ع / ${unit}`;
}

/** رسالة الاشتراك بالواتساب مع بيانات العضو المسجّل */
export function buildSanadPlusWhatsAppMessage(params: {
  fullName?: string | null;
  phone?: string | null;
  city?: string | null;
  audience: 'driver' | 'customer';
  billing: 'monthly' | 'yearly';
  priceLabel?: string | null;
  userId?: string | null;
}) {
  const roleAr = params.audience === 'driver' ? 'أهل الكرينات' : 'الزبائن';
  const billAr = params.billing === 'yearly' ? 'سنوي (وفّر شهرين)' : 'شهري';
  const lines = [
    'مرحباً فريق سند جايك، أرغب بالاشتراك في عضوية «سند بلس»:',
    `• الاسم: ${params.fullName?.trim() || 'غير محدد'}`,
    `• الهاتف: ${params.phone?.trim() || 'غير محدد'}`,
    `• المحافظة: ${params.city?.trim() || 'غير محددة'}`,
    `• الفئة: ${roleAr}`,
    `• الخطة: ${billAr}${params.priceLabel ? ` (${params.priceLabel})` : ''}`,
    `• معرّف الحساب: ${params.userId ? params.userId.slice(0, 8) : 'غير متاح'}`,
  ];
  return lines.join('\n');
}
