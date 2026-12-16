import * as Location from 'expo-location';
import { router } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, FlatList, Pressable, TextInput, View } from 'react-native';

import { Icon } from '@/components/icon';
import { Btn, Muted, T, rtl } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { C, R, isDarkTheme } from '@/lib/theme';

// المحادثة الخفيفة أسفل المزايدة: 5 رسائل نصية لكل طرف، 40 حرف للرسالة، وإرسال الموقع ما ينخصم.
const MAX_TEXT = 5;
const MAX_CHARS = 40;

type Msg = {
  id: string;
  sender_id: string;
  sender_role: 'customer' | 'crane';
  kind: 'text' | 'location';
  body: string | null;
  lat: number | null;
  lng: number | null;
  created_at: string;
};

// لون عداد الرسائل المتبقية: أخضر (5-4)، كهرماني (3-2)، أحمر (1)، معطّل (0)
function quotaColor(left: number) {
  if (left >= 4) return '#22C55E';
  if (left >= 2) return '#EAB308';
  return '#EF4444';
}

export function OrderChat({ requestId, role }: { requestId: string; role: 'customer' | 'crane' }) {
  const { session } = useAuth();
  const me = session?.user.id ?? '';
  const dark = isDarkTheme();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const listRef = useRef<FlatList<Msg>>(null);

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from('order_messages')
      .select('id,sender_id,sender_role,kind,body,lat,lng,created_at')
      .eq('request_id', requestId)
      .order('created_at', { ascending: true })
      .limit(120);
    if (!error && data) setMsgs(data as Msg[]);
  }, [requestId]);

  useEffect(() => {
    load().catch(() => {});
    // رسائل فورية: أي رسالة جديدة تنضاف مباشرة
    const ch = supabase
      .channel('order-chat-' + requestId)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'order_messages', filter: `request_id=eq.${requestId}` }, (payload) => {
        const m = payload.new as Msg;
        setMsgs((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]));
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [requestId, load]);

  const sentText = useMemo(() => msgs.filter((m) => m.kind === 'text' && m.sender_id === me).length, [msgs, me]);
  const left = Math.max(0, MAX_TEXT - sentText);
  const qColor = quotaColor(left);

  const insertRow = async (row: Partial<Msg>) => {
    const { data, error } = await supabase.from('order_messages').insert({ request_id: requestId, ...row }).select('id,sender_id,sender_role,kind,body,lat,lng,created_at').single();
    if (error) {
      const m = error.message || '';
      if (m.includes('quota')) Alert.alert('انتهى رصيدك', 'وصلت للحد الأقصى من الرسائل النصية (5).');
      else if (m.includes('chat closed')) Alert.alert('المحادثة مغلقة', 'الطلب ما عاد يقبل رسائل.');
      else Alert.alert('تعذّر الإرسال', 'جرّب مرة ثانية.');
      return;
    }
    if (data) setMsgs((prev) => (prev.some((x) => x.id === (data as Msg).id) ? prev : [...prev, data as Msg]));
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 50);
  };

  const sendText = async () => {
    const t = text.trim();
    if (!t || left <= 0 || busy) return;
    setBusy(true);
    await insertRow({ kind: 'text', body: t.slice(0, MAX_CHARS) });
    setText('');
    setBusy(false);
  };

  // زر إرسال الموقع: ما ينخصم من رصيد الرسائل
  const sendLocation = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const p = await Location.requestForegroundPermissionsAsync();
      if (p.status !== 'granted') { Alert.alert('الموقع مقفل', 'فعّل إذن الموقع حتى تقدر ترسل موقعك.'); return; }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      await insertRow({ kind: 'location', lat: pos.coords.latitude, lng: pos.coords.longitude, body: null });
    } catch {
      Alert.alert('تعذّر تحديد الموقع', 'جرّب مرة ثانية.');
    } finally {
      setBusy(false);
    }
  };

  const openRoute = (m: Msg) => {
    if (m.lat == null || m.lng == null) return;
    router.push({ pathname: '/route', params: { lat: String(m.lat), lng: String(m.lng), name: m.sender_role === 'crane' ? 'موقع السائق' : 'موقع الزبون' } } as never);
  };

  const renderItem = ({ item: m }: { item: Msg }) => {
    const mine = m.sender_id === me;
    const isCrane = m.sender_role === 'crane';
    const bg = isCrane ? '#16A34A' : dark ? '#1E3A8A' : '#DBEAFE';
    const fg = isCrane || dark ? '#FFFFFF' : '#1E3A8A';
    const who = isCrane ? 'السائق' : 'الزبون';
    return (
      <View style={{ alignItems: mine ? 'flex-start' : 'flex-end', marginVertical: 3 }}>
        {m.kind === 'text' ? (
          <View style={{ maxWidth: '82%', backgroundColor: bg, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 }}>
            <T style={{ fontSize: 10, color: fg, opacity: 0.85 }}>{who}</T>
            <T style={{ color: fg, fontWeight: '700', fontSize: 13 }}>{m.body}</T>
          </View>
        ) : (
          <Pressable onPress={() => openRoute(m)} style={{ maxWidth: '82%', backgroundColor: bg, borderRadius: 12, padding: 10, gap: 4 }} accessibilityRole="button" accessibilityLabel="موقع مشارك، اضغط لفتح المسار">
            <T style={{ fontSize: 10, color: fg, opacity: 0.85 }}>{who}</T>
            <T style={{ color: fg, fontWeight: '800', fontSize: 13 }}>📍 تم مشاركة الموقع</T>
            <T style={{ color: fg, fontSize: 11, opacity: 0.9 }}>اضغط لفتح المسار على الخريطة</T>
          </Pressable>
        )}
      </View>
    );
  };

  return (
    <View style={{ borderWidth: 1, borderColor: C.line, borderRadius: R.md, backgroundColor: C.surface, overflow: 'hidden' }}>
      <View style={[rtl.row, { justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8, backgroundColor: C.surface2 }]}>
        <T style={{ fontSize: 12, fontWeight: '800' }}>محادثة سريعة</T>
        <View style={{ paddingHorizontal: 9, paddingVertical: 3, borderRadius: 6, backgroundColor: left > 0 ? qColor : '#EF4444' }}>
          <T style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '800' }}>{left > 0 ? `متبقي: ${left}/${MAX_TEXT}` : 'انتهى رصيد الرسائل النصية (0/5)'}</T>
        </View>
      </View>
      <FlatList
        ref={listRef}
        data={msgs}
        keyExtractor={(m) => m.id}
        renderItem={renderItem}
        style={{ minHeight: 230, maxHeight: 420, paddingHorizontal: 10 }}
        nestedScrollEnabled
        contentContainerStyle={{ paddingVertical: 8 }}
        ListEmptyComponent={<Muted style={{ textAlign: 'center', padding: 10 }}>ما فيه رسائل بعد.</Muted>}
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
      />
      <View style={[rtl.row, { gap: 6, padding: 8, borderTopWidth: 1, borderTopColor: C.line, alignItems: 'center' }]}>
        <Pressable onPress={sendLocation} disabled={busy} accessibilityRole="button" accessibilityLabel="إرسال الموقع" style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: 5, height: 42, paddingHorizontal: 10, borderRadius: 8, borderWidth: 1, borderColor: C.line, backgroundColor: C.surface2, opacity: busy ? 0.5 : 1 }}>
          <Icon name="pin" size={16} />
          <T style={{ fontSize: 12.5, fontWeight: '800' }}>الموقع</T>
        </Pressable>
        <TextInput
          value={text}
          onChangeText={setText}
          maxLength={MAX_CHARS}
          editable={left > 0}
          returnKeyType="send"
          blurOnSubmit={false}
          onSubmitEditing={sendText}
          autoCorrect
          textAlignVertical="center"
          placeholder={left > 0 ? 'اكتب رسالة قصيرة (40 حرف)' : 'انتهى الرصيد'}
          placeholderTextColor={C.muted}
          style={{ flex: 1, minWidth: 0, backgroundColor: C.surface2, color: C.text, borderRadius: 8, height: 42, paddingHorizontal: 12, borderWidth: 1, borderColor: C.line, fontSize: 15, lineHeight: 22, textAlign: 'right', writingDirection: 'rtl', opacity: left > 0 ? 1 : 0.5 }}
        />
        <Btn small label="إرسال" onPress={sendText} disabled={!text.trim() || left <= 0 || busy} />
      </View>
      <Muted style={{ fontSize: 10, paddingHorizontal: 10, paddingBottom: 6 }}>{role === 'customer' ? 'الزبون' : 'السائق'}: رسايلك النصية 5 بس، والموقع ما ينخصم.</Muted>
    </View>
  );
}
