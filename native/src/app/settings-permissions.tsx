import React from 'react';
import { ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackBar } from '@/components/back-bar';
import { PermissionRows } from '@/components/permission-rows';
import { Card, T } from '@/components/ui';
import { C } from '@/lib/theme';

export default function SettingsPermissions() {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ padding: 16, paddingTop: 20, paddingBottom: insets.bottom + 40, gap: 12, maxWidth: 640, width: '100%', alignSelf: 'center' }}>
      <BackBar />
      <T style={{ fontSize: 26, fontWeight: '800' }}>الأذونات</T>
      <Card style={{ gap: 10 }}>
        <PermissionRows />
      </Card>
    </ScrollView>
  );
}
