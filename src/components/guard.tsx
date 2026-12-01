import { Redirect, Stack } from 'expo-router';

import { useSession } from '@/server/db';
import type { Role } from '@/server/types';
import { usePalette } from '@/theme';

/** Stack for a role's screens; sends anyone else back to sign-in. */
export function RoleStack({ role }: { role: Role }) {
  const p = usePalette();
  const session = useSession();
  if (!session || session.role !== role) return <Redirect href="/" />;
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: p.bg } }} />;
}
