import { Alert } from 'react-native';
import React from 'react';

import { SanadPlusScreen, type PlusProduct } from '@/components/SanadPlusScreen';
import { supportWa } from '@/lib/contact';
import { isDarkTheme } from '@/lib/theme';

// تبويب «سند بلس»: متجر غراض السيارات ومزايا المشتركين.
// كل زر يفتح تأكيداً، وبعدها واتساب الدعم برسالة جاهزة (بدون أزرار ميتة).
// لا يوجد تحويل للوحة السائق هنا (كان سبب الخلل السابق في تبويب الخدمات).
function confirmThen(title: string, message: string, msg: string) {
  Alert.alert(title, message, [
    { text: 'إلغاء', style: 'cancel' },
    { text: 'واتساب الدعم', onPress: () => { void supportWa(msg); } },
  ]);
}

export default function SanadPlus() {
  return (
    <SanadPlusScreen
      dark={isDarkTheme()}
      onPressPlans={() =>
        confirmThen('باقات سند بلس', 'نرسل لك تفاصيل الباقات والاشتراك عبر واتساب الدعم.', 'مرحباً، أريد معرفة باقات سند بلس والاشتراك.')
      }
      onPressBundle={() =>
        confirmThen('بكج الطوارئ الشامل', 'بكج الطوارئ: 35,000 د.ع. نطلب منك التأكيد عبر واتساب الدعم.', 'مرحباً، أريد طلب بكج الطوارئ الشامل للسيارة (35,000 د.ع).')
      }
      onPressProduct={(p: PlusProduct) =>
        confirmThen(p.title, `${p.subtitle}\nالسعر: ${p.priceText}`, `مرحباً، أريد طلب: ${p.title} (${p.priceText}).`)
      }
      onPressPartnerPerk={() =>
        confirmThen('عرض شريك', 'خصم -15% لمشتركي سند بلس عند مركز النخيل للدهون. نرسل لك التفاصيل عبر واتساب الدعم.', 'مرحباً، أريد الاستفادة من عرض مركز النخيل للدهون (-15%) لمشتركي سند بلس.')
      }
    />
  );
}
