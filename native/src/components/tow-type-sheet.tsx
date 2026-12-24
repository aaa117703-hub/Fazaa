import React from 'react';
import { Modal, Pressable, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { T, Muted, rtl } from '@/components/ui';
import { C, R } from '@/lib/theme';

// أنواع السحب السبعة (أسماء المواصفة بالضبط)
export type TowTypeId = 'flatbed' | 'hydraulic' | 'heavy' | 'tire' | 'battery' | 'fuel' | 'mechanic';

// ربط كل نوع بقيمة الـ issue اللي يفهمها نظام الطلبات (create_request)
// ملاحظة: الـ RPC يطابق بالـ issue فقط، فـ هيدروليك وثقيل ما يتفرّقون بالسيرفر.
export const TOW_ISSUE: Record<TowTypeId, string> = {
  flatbed: 'tow',
  hydraulic: 'tow',
  heavy: 'tow',
  tire: 'tire',
  battery: 'battery',
  fuel: 'fuel',
  mechanic: 'other',
};

export const TOW_TYPES: { id: TowTypeId; name: string; desc: string }[] = [
  { id: 'flatbed', name: 'سطحة عادية', desc: 'سحب سيارات الركاب والدفع الرباعي' },
  { id: 'hydraulic', name: 'سطحة هيدروليك', desc: 'سحب آمن للسيارات المنخفضة والمعدّلة' },
  { id: 'heavy', name: 'ونش ثقيل', desc: 'حمولات كبيرة وشاحنات وباصات' },
  { id: 'tire', name: 'بنشر وإطارات', desc: 'تغيير الإطار أو تصليح البنشر بمكانك' },
  { id: 'battery', name: 'شحن وتبديل بطارية', desc: 'بطارية فارغة؟ شحن أو تبديل بمكانك' },
  { id: 'fuel', name: 'توصيل وقود', desc: 'توصيل بنزين لحد ما توصل المحطة' },
  { id: 'mechanic', name: 'ميكانيك متنقل', desc: 'فحص وتصليح بسيط بمكان العطل' },
];

const stroke = { fill: 'none', stroke: C.accent, strokeWidth: 1.7, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

function TypeIcon({ id }: { id: TowTypeId }) {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24">
      {id === 'flatbed' && <><Rect x={2} y={11} width={14} height={4} rx={1} {...stroke} /><Path d="M16 13h4l2 2v1h-6" {...stroke} /><Circle cx={6} cy={17.5} r={1.5} {...stroke} /><Circle cx={18} cy={17.5} r={1.5} {...stroke} /></>}
      {id === 'hydraulic' && <><Path d="M3 16h12" {...stroke} /><Path d="M15 16l3-7h3" {...stroke} /><Path d="M9 9l3 2" {...stroke} /><Circle cx={7} cy={18} r={1.5} {...stroke} /><Circle cx={18} cy={18} r={1.5} {...stroke} /></>}
      {id === 'heavy' && <><Path d="M4 20V8l8-4 8 4v12" {...stroke} /><Path d="M8 20v-6h8v6" {...stroke} /><Path d="M12 4v-1" {...stroke} /></>}
      {id === 'tire' && <><Circle cx={12} cy={12} r={8} {...stroke} /><Circle cx={12} cy={12} r={3} {...stroke} /></>}
      {id === 'battery' && <><Rect x={3} y={7} width={16} height={10} rx={2} {...stroke} /><Path d="M21 10v4" {...stroke} /><Path d="M11 9l-2 3h3l-2 3" {...stroke} /></>}
      {id === 'fuel' && <><Path d="M4 20V5a1 1 0 011-1h8a1 1 0 011 1v15" {...stroke} /><Path d="M3 20h12" {...stroke} /><Path d="M14 9h2l3 3v6a1 1 0 002 0V9" {...stroke} /></>}
      {id === 'mechanic' && <><Path d="M14.5 6.5a4 4 0 00-5 5L4 17l3 3 5.5-5.5a4 4 0 005-5l-2.5 2.5-2-2z" {...stroke} /></>}
    </Svg>
  );
}

export function TowTypeSheet({ visible, value, onPick, onClose }: { visible: boolean; value: TowTypeId; onPick: (t: TowTypeId) => void; onClose: () => void }) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable onPress={onClose} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' }}>
        <Pressable onPress={() => {}} style={{ backgroundColor: C.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 18, paddingBottom: 30, gap: 8, borderTopWidth: 1, borderColor: C.line }}>
          <View style={{ alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: C.line, marginBottom: 6 }} />
          <T style={{ fontSize: 18, fontWeight: '800' }}>نوع السحب</T>
          <Muted style={{ marginBottom: 4 }}>اختر اللي يناسب عطلك</Muted>
          {TOW_TYPES.map((t) => {
            const on = value === t.id;
            return (
              <Pressable key={t.id} onPress={() => { onPick(t.id); onClose(); }} accessibilityRole="button" accessibilityState={{ selected: on }} style={[rtl.row, { alignItems: 'center', gap: 12, padding: 12, borderRadius: R.md ?? 14, borderWidth: 1, borderColor: on ? C.accent : C.line, backgroundColor: on ? 'rgba(255,201,60,0.12)' : C.surface2 }]}>
                <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: C.surface, alignItems: 'center', justifyContent: 'center' }}>
                  <TypeIcon id={t.id} />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <T style={{ fontWeight: '800', fontSize: 15, lineHeight: 22, paddingHorizontal: 7, flexShrink: 1 }}>{t.name}</T>
                  <Muted style={{ fontSize: 12.5 }}>{t.desc}</Muted>
                </View>
              </Pressable>
            );
          })}
        </Pressable>
      </Pressable>
    </Modal>
  );
}
