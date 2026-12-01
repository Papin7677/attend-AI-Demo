import { Tabs } from 'expo-router/js-tabs';

import { usePalette } from '@/theme';

import { Icon, type IconName } from './icons';

/** Bottom tab bar shared by every role. */
export function RoleTabs({ tabs }: { tabs: { name: string; title: string; icon: IconName; badge?: number }[] }) {
  const p = usePalette();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: p.accent,
        tabBarInactiveTintColor: p.muted,
        tabBarStyle: { backgroundColor: p.surface, borderTopColor: p.line },
      }}>
      {tabs.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{ title: t.title, tabBarBadge: t.badge || undefined, tabBarIcon: ({ color }) => <Icon name={t.icon} color={color} /> }}
        />
      ))}
    </Tabs>
  );
}
