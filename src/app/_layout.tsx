import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { runRetention } from '@/server/api';
import { useServer } from '@/server/db';
import { usePalette } from '@/theme';

export default function RootLayout() {
  const p = usePalette();
  const hydrated = useServer((s) => s.hydrated);
  const clockOffset = useServer((s) => s.demo.clockOffset);

  // Server-side retention job: deletes templates whose 24-hour or 30-day window has passed.
  useEffect(() => {
    if (!hydrated) return;
    runRetention();
    const id = setInterval(runRetention, 60_000);
    return () => clearInterval(id);
  }, [hydrated, clockOffset]);

  return (
    <SafeAreaProvider>
      <StatusBar style="auto" />
      {hydrated ? (
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: p.bg } }} />
      ) : (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: p.bg }}>
          <ActivityIndicator color={p.accent} />
        </View>
      )}
    </SafeAreaProvider>
  );
}
