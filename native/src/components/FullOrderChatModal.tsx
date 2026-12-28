import React, { useState, useRef } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  Pressable,
  FlatList,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowRightIcon, MapPinIcon, SendIcon } from './icons-min';
import { arabicText, FONTS } from '../theme/fonts';

export type ChatMessage = {
  id: string;
  text: string;
  isMe: boolean;
  isLocation?: boolean;
};

type Props = {
  visible: boolean;
  onClose: () => void;
  orderNumber: string | number;
  statusLabel: string;
  remaining: number;
  maxMessages?: number;
  messages: ChatMessage[];
  onSendText: (text: string) => void;
  onSendLocation: () => void;
  isDark: boolean;
};

const QUICK_REPLIES = [
  'أني واقف على اليمين',
  'السيارة طافية',
  'اتصل بي من تقترب',
];

export function FullOrderChatModal({
  visible,
  onClose,
  orderNumber,
  statusLabel,
  remaining,
  maxMessages = 5,
  messages,
  onSendText,
  onSendLocation,
  isDark,
}: Props) {
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState('');
  const listRef = useRef<FlatList<ChatMessage>>(null);

  const bg = isDark ? '#14171A' : '#F4F6F9';
  const surface = isDark ? '#1A1E24' : '#FFFFFF';
  const border = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)';
  const textMain = isDark ? '#F8FAFC' : '#111827';
  const textSub = isDark ? '#94A3B8' : '#64748B';
  const inputBg = isDark ? '#242933' : '#F1F5F9';

  const handleSend = () => {
    const trimmed = draft.trim();
    if (!trimmed || remaining <= 0) return;
    onSendText(trimmed);
    setDraft('');
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={[styles.root, { backgroundColor: bg }]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Sticky Header */}
        <View
          style={[
            styles.header,
            {
              backgroundColor: surface,
              borderBottomColor: border,
              paddingTop: Math.max(insets.top, 12) + 8,
            },
          ]}
        >
          <View style={styles.headerRight}>
            <Pressable onPress={onClose} style={[styles.backBtn, { backgroundColor: isDark ? '#242933' : '#EEF1F5' }]}>
              <ArrowRightIcon size={18} color={textMain} />
            </Pressable>
            <View>
              <Text textBreakStrategy="simple" style={arabicText(15, 'extraBold', { color: textMain, textAlign: 'right' })}>
                طلب #{orderNumber}
              </Text>
              <Text textBreakStrategy="simple" style={arabicText(12, 'bold', { color: '#F59E0B', textAlign: 'right' })}>
                {statusLabel}
              </Text>
            </View>
          </View>

          <View style={styles.countBadge}>
            <Text textBreakStrategy="simple" style={arabicText(12, 'extraBold', { color: isDark ? '#34D399' : '#059669', paddingHorizontal: 4 })}>
              متبقي: {remaining}/{maxMessages}
            </Text>
          </View>
        </View>

        {/* Full-Height Messages */}
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <Text textBreakStrategy="simple" style={arabicText(13, 'medium', { color: textSub, textAlign: 'center' })}>
                ابدأ المحادثة أو أرسل موقعك الحالي
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <View
              style={[
                styles.bubble,
                item.isLocation
                  ? styles.bubbleLoc
                  : item.isMe
                    ? styles.bubbleMe
                    : [styles.bubbleOther, { backgroundColor: isDark ? '#222730' : '#FFFFFF', borderColor: border }],
              ]}
            >
              <Text
                textBreakStrategy="simple"
                style={arabicText(
                  14,
                  item.isMe ? 'bold' : 'medium',
                  {
                    color: item.isLocation
                      ? (isDark ? '#D1FAE5' : '#065F46')
                      : item.isMe
                        ? '#14171A'
                        : textMain,
                    textAlign: 'right',
                  }
                )}
              >
                {item.text}
              </Text>
            </View>
          )}
        />

        {/* Quick Replies + Prominent Location Button */}
        <View style={styles.toolsWrap}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.quickRow}>
            {QUICK_REPLIES.map((q) => (
              <Pressable
                key={q}
                onPress={() => remaining > 0 && onSendText(q)}
                style={[styles.quickChip, { backgroundColor: surface, borderColor: border }]}
              >
                <Text textBreakStrategy="simple" style={arabicText(12, 'bold', { color: textMain, paddingHorizontal: 4 })}>
                  {q}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          <Pressable
            onPress={onSendLocation}
            style={[
              styles.locBtn,
              {
                backgroundColor: isDark ? 'rgba(16,185,129,0.16)' : '#ECFDF5',
                borderColor: isDark ? 'rgba(52,211,153,0.45)' : '#34D399',
              },
            ]}
          >
            <MapPinIcon size={16} color={isDark ? '#34D399' : '#059669'} />
            <Text textBreakStrategy="simple" style={arabicText(13, 'extraBold', { color: isDark ? '#34D399' : '#059669', paddingHorizontal: 4 })}>
              إرسال موقعي الحالي
            </Text>
          </Pressable>
        </View>

        {/* Bottom Composer (Send icon on LEFT, opposite RTL text) */}
        <View
          style={[
            styles.composer,
            {
              backgroundColor: surface,
              borderTopColor: border,
              paddingBottom: Math.max(insets.bottom, 12) + 4,
            },
          ]}
        >
          <View style={styles.composerRow}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder={remaining > 0 ? 'اكتب رسالتك هنا…' : 'انتهت الرسائل النصية'}
              placeholderTextColor={textSub}
              editable={remaining > 0}
              textAlign="right"
              style={[
                styles.input,
                {
                  backgroundColor: inputBg,
                  borderColor: border,
                  color: textMain,
                  fontFamily: FONTS.medium,
                },
              ]}
            />
            <Pressable
              onPress={handleSend}
              disabled={!draft.trim() || remaining <= 0}
              style={[styles.sendBtn, { opacity: !draft.trim() || remaining <= 0 ? 0.45 : 1 }]}
              accessibilityLabel="إرسال"
            >
              <SendIcon size={19} color="#14171A" />
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  headerRight: { flexDirection: 'row-reverse', alignItems: 'center', gap: 10 },
  backBtn: { width: 36, height: 36, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  countBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(16,185,129,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(52,211,153,0.4)',
  },
  listContent: { padding: 14, gap: 10, flexGrow: 1 },
  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 40 },
  bubble: { maxWidth: '82%', paddingHorizontal: 13, paddingVertical: 9, borderRadius: 16 },
  bubbleMe: { alignSelf: 'flex-end', backgroundColor: '#FFC93C', borderBottomRightRadius: 4 },
  bubbleOther: { alignSelf: 'flex-start', borderWidth: 1, borderBottomLeftRadius: 4 },
  bubbleLoc: {
    alignSelf: 'flex-end',
    backgroundColor: 'rgba(16,185,129,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(52,211,153,0.45)',
  },
  toolsWrap: { paddingHorizontal: 12, paddingTop: 6, paddingBottom: 8, gap: 8 },
  quickRow: { flexDirection: 'row-reverse', gap: 8 },
  quickChip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  locBtn: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 10,
    width: '100%',
  },
  composer: { borderTopWidth: 1, paddingHorizontal: 12, paddingTop: 10 },
  composerRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8 },
  input: { flex: 1, height: 46, borderRadius: 999, borderWidth: 1, paddingHorizontal: 16, fontSize: 14 },
  sendBtn: {
    width: 46,
    height: 46,
    borderRadius: 999,
    backgroundColor: '#FFC93C',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
});
