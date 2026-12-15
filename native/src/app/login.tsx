import { router } from 'expo-router';
import React, { useRef, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from '@/components/icon';

import { AuthBg, AuthBrand, glass } from '@/components/auth-art';
import { Btn, Muted, T } from '@/components/ui';
import { SITE } from '@/lib/site';
import { OwnerIntro } from '@/components/owner-intro';
import { supabase } from '@/lib/supabase';
import { C, R } from '@/lib/theme';

function arErr(msg: string): string {
  const m = msg.toLowerCase();
  if (m.includes('invalid login')) return 'الإيميل أو كلمة المرور غلط.';
  if (m.includes('already registered') || m.includes('already been registered')) return 'هذا الإيميل مسجّل من قبل. جرّب تسجيل الدخول.';
  if (m.includes('password')) return 'كلمة المرور لازم تكون 8 أحرف أو أكثر.';
  if (m.includes('rate') || m.includes('too many')) return 'محاولات كثيرة. انتظر شوي وجرّب.';
  if (m.includes('network')) return 'ما كو اتصال بالإنترنت.';
  return 'صار خطأ. جرّب مرة ثانية.';
}

const input = {
  fontFamily: 'Cairo_400Regular',
  backgroundColor: C.surface2, color: C.text, borderRadius: R.md, paddingHorizontal: 14, paddingVertical: 13, fontSize: 16,
  textAlign: 'right' as const, borderWidth: 1, borderColor: C.line,
};

function Field({ icon, children }: { icon: IconName; children: React.ReactNode }) {
  return (
    <View style={{ flexDirection: 'row-reverse', alignItems: 'center', backgroundColor: 'rgba(37,42,47,0.85)', borderRadius: 99, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', paddingHorizontal: 18, minHeight: 54, gap: 10 }}>
      <Icon name={icon} size={20} />
      {children}
    </View>
  );
}

export default function Login() {
  const insets = useSafeAreaInsets();
  const scroll = useRef<any>(null);
  const [mode, setMode] = useState<'in' | 'up' | 'forgot'>('in');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [info, setInfo] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [acct, setAcct] = useState<'customer' | 'owner'>('customer');
  const [intro, setIntro] = useState(false);
  const [keep, setKeep] = useState(true);
  // زر الاستمرار رمادي لين يكتمل الإدخال، وبعدها يصفر
  const canSubmit = mode === 'in' ? email.trim().length > 3 && pass.length >= 6
    : mode === 'up' ? name.trim().length > 1 && email.trim().length > 3 && pass.length >= 6
    : email.trim().length > 3;

  // لما يفتح الكيبورد، ننزل الشاشة لأسفل حتى يبقى الحقل والزر فوقه
  const toEnd = () => setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 250);

  async function submit() {
    setErr(''); setInfo('');
    if (!email.includes('@')) return setErr('اكتب إيميل صحيح.');
    if (mode === 'forgot') {
      setBusy(true);
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: SITE + '/' });
      setBusy(false);
      if (error) return setErr('تعذّر الإرسال. تأكد من الإيميل وجرّب بعد قليل.');
      return setInfo('إذا الإيميل مسجّل، أرسلنا لك رابط لتغيير كلمة المرور. افتحه من الإيميل.');
    }
    if (pass.length < 8) return setErr('كلمة المرور لازم تكون 8 أحرف أو أكثر.');
    setBusy(true);
    try {
      if (mode === 'in') {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: pass });
        if (error) throw error;
        router.back();
      } else {
        const { data, error } = await supabase.auth.signUp({ email: email.trim(), password: pass, options: { data: { full_name: name.trim(), account_type: acct } } });
        if (error) throw error;
        if (data.session) {
          if (name.trim()) await supabase.from('profiles').upsert({ id: data.session.user.id, full_name: name.trim() });
          router.back();
        } else setInfo('أرسلنا رابط تأكيد لإيميلك. افتحه ثم سجّل دخول.');
      }
    } catch (e) {
      setErr(arErr(e instanceof Error ? e.message : String(e)));
    } finally {
      setBusy(false);
    }
  }

  const title = mode === 'in' ? 'أهلاً بعودتك' : mode === 'up' ? 'حساب جديد' : 'نسيت كلمة المرور';
  const sub = mode === 'in' ? 'سجّل دخولك حتى تكمل.' : mode === 'up' ? 'أنشئ حسابك بدقيقة.' : 'اكتب إيميلك وراح نرسل لك رابط لتغيير كلمة المرور.';
  const bare = { ...input, flex: 1, backgroundColor: 'transparent', borderWidth: 0, paddingHorizontal: 0 };
  const tabOn = mode !== 'forgot';
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1, backgroundColor: C.bg }}>
      <AuthBg />
      <OwnerIntro visible={intro} onAccept={() => { setAcct('owner'); setIntro(false); }} />
      <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 20, paddingBottom: insets.bottom + 24, paddingHorizontal: 18 }}>
        <View style={{ gap: 14, maxWidth: 480, width: '100%', alignSelf: 'center' }}>
          <View style={{ alignItems: 'center', paddingBottom: 4 }}><AuthBrand /></View>
          <View style={[glass, { gap: 14 }]}>
            {tabOn && (
              <View style={{ flexDirection: 'row-reverse', backgroundColor: 'rgba(37,42,47,0.85)', borderRadius: 99, padding: 4, borderWidth: 1, borderColor: 'rgba(255,255,255,0.10)' }}>
                {([['in', 'تسجيل الدخول'], ['up', 'حساب جديد']] as const).map(([k, l]) => {
                  const on = mode === k;
                  return (
                    <Pressable key={k} onPress={() => { setMode(k); setErr(''); setInfo(''); }} style={{ flex: 1, alignItems: 'center', paddingVertical: 11, borderRadius: 99, backgroundColor: on ? C.accent : 'transparent' }}>
                      <T style={{ fontWeight: '800', color: on ? C.onAccent : C.muted }}>{l}</T>
                    </Pressable>
                  );
                })}
              </View>
            )}
            <T style={{ fontSize: 24, fontWeight: '800', textAlign: 'center' }}>{title}</T>
            <Muted style={{ textAlign: 'center' }}>{sub}</Muted>
            {mode === 'up' && (
              <View style={{ gap: 8 }}>
                <Muted>نوع الحساب</Muted>
                <View style={{ flexDirection: 'row-reverse', gap: 8 }}>
                  {([['customer', 'زبون'], ['owner', 'صاحب كرين']] as const).map(([k, l]) => {
                    const on = acct === k;
                    return (
                      <Pressable key={k} onPress={() => (k === 'owner' ? setIntro(true) : setAcct('customer'))} style={{ flex: 1, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14, borderRadius: 99, borderWidth: 2, borderColor: on ? C.ok : 'rgba(255,255,255,0.12)', backgroundColor: on ? 'rgba(52,199,89,0.14)' : 'rgba(37,42,47,0.85)' }}>
                        {on && <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: C.ok, alignItems: 'center', justifyContent: 'center' }}><T style={{ color: '#fff', fontWeight: '800', fontSize: 14, lineHeight: 18 }}>✓</T></View>}
                        <T style={{ fontWeight: '800', color: on ? C.ok : C.text }}>{l}</T>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            )}
            {mode === 'up' && <Field icon="profile"><TextInput value={name} onChangeText={setName} onFocus={toEnd} placeholder="الاسم الثلاثي" placeholderTextColor={C.muted} style={bare} /></Field>}
            <Field icon="mail"><TextInput value={email} onChangeText={setEmail} onFocus={toEnd} placeholder="الإيميل" placeholderTextColor={C.muted} autoCapitalize="none" keyboardType="email-address" autoComplete="email" style={[bare, { writingDirection: 'ltr' }]} /></Field>
            {mode !== 'forgot' && (
              <Field icon="lock">
                <TextInput value={pass} onChangeText={setPass} onFocus={toEnd} placeholder="كلمة المرور (8 أحرف أو أكثر)" placeholderTextColor={C.muted} secureTextEntry={!showPass} autoCapitalize="none" style={bare} />
                <Pressable onPress={() => setShowPass((v) => !v)} hitSlop={8}><Icon name={showPass ? 'eyeoff' : 'eye'} size={20} /></Pressable>
              </Field>
            )}
            {mode === 'in' && (
              <View style={{ flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between' }}>
                <Pressable onPress={() => setKeep((v) => !v)} hitSlop={8} style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: 8 }} accessibilityRole="checkbox" accessibilityState={{ checked: keep }}>
                  <View style={{ width: 22, height: 22, borderRadius: 7, borderWidth: 2, borderColor: keep ? C.ok : 'rgba(255,255,255,0.25)', backgroundColor: keep ? C.ok : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                    {keep && <T style={{ color: '#fff', fontWeight: '800', fontSize: 13, lineHeight: 16 }}>✓</T>}
                  </View>
                  <T style={{ fontSize: 14 }}>تذكّرني</T>
                </Pressable>
                <Pressable onPress={() => { setMode('forgot'); setErr(''); setInfo(''); }}><T style={{ color: C.accent, fontWeight: '700' }}>نسيت كلمة المرور؟</T></Pressable>
              </View>
            )}
            {!!err && <T style={{ color: C.danger, textAlign: 'center' }}>{err}</T>}
            {!!info && <T style={{ color: C.ok, textAlign: 'center' }}>{info}</T>}
            {busy ? <ActivityIndicator color={C.accent} /> : <Btn disabled={!canSubmit} style={canSubmit ? undefined : { backgroundColor: C.surface2 }} label={mode === 'in' ? 'دخول' : mode === 'forgot' ? 'أرسل الرابط' : 'إنشاء الحساب'} onPress={submit} style={{ minHeight: 54 }} />}
            {mode !== 'forgot' && (
              <View style={{ gap: 12 }}>
                <View style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: 10 }}>
                  <View style={{ flex: 1, height: 1, backgroundColor: 'rgba(255,255,255,0.12)' }} />
                  <Muted style={{ fontSize: 12 }}>أو كمّل بـ</Muted>
                  <View style={{ flex: 1, height: 1, backgroundColor: 'rgba(255,255,255,0.12)' }} />
                </View>
                <View style={{ flexDirection: 'row-reverse', gap: 10 }}>
                  {(['Google', 'Apple'] as const).map((n) => (
                    <Pressable key={n} onPress={() => Alert.alert('قريباً', 'الدخول بحساب ' + n + ' بيتفعّل قريباً.')} style={{ flex: 1, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 50, borderRadius: 99, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', backgroundColor: 'rgba(37,42,47,0.85)' }}>
                      <T style={{ fontWeight: '800' }}>{n}</T>
                    </Pressable>
                  ))}
                </View>
              </View>
            )}
            {mode === 'forgot' && <Pressable onPress={() => { setMode('in'); setErr(''); setInfo(''); }}><T style={{ color: C.accent, fontWeight: '700', textAlign: 'center' }}>رجوع للدخول</T></Pressable>}
          </View>
          <Muted style={{ textAlign: 'center', fontSize: 12 }}>رقمك يظهر فقط للسائق اللي يقبل طلبك. بالتسجيل أنت توافق على الشروط وسياسة الخصوصية (من «حسابي»).</Muted>
          <Btn label="تصفح بدون حساب" kind="secondary" onPress={() => router.back()} style={{ backgroundColor: 'rgba(20,23,26,0.6)' }} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
