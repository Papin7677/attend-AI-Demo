import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, Platform, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { processQueue, runJobs } from '@/server/api';
import { setDemo, useServer } from '@/server/db';
import { usePalette } from '@/theme';

export default function RootLayout() {
  const p = usePalette();
  const hydrated = useServer((s) => s.hydrated);
  const clockOffset = useServer((s) => s.demo.clockOffset);

  // Server background jobs: template retention, queue retries and expiry, incident deadline warnings.
  useEffect(() => {
    if (!hydrated) return;
    runJobs();
    const id = setInterval(runJobs, 10_000);
    return () => clearInterval(id);
  }, [hydrated, clockOffset]);

  // In the browser, a real loss of connection flips the demo network switch too, and coming back matches the queue.
  useEffect(() => {
    if (!hydrated || Platform.OS !== 'web' || typeof window === 'undefined') return;
    const off = () => setDemo({ online: false });
    const on = () => {
      setDemo({ online: true });
      void processQueue();
    };
    if (typeof navigator !== 'undefined' && navigator.onLine === false) off();
    window.addEventListener('offline', off);
    window.addEventListener('online', on);
    return () => {
      window.removeEventListener('offline', off);
      window.removeEventListener('online', on);
    };
  }, [hydrated]);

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
