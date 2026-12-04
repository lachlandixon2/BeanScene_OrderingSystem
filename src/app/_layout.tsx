import {
  OpenSans_300Light,
  OpenSans_400Regular,
  OpenSans_700Bold,
  useFonts,
} from '@expo-google-fonts/open-sans';
import { Stack, useRouter, useSegments } from 'expo-router';
import { useEffect } from 'react';

import { AuthProvider, useAuth } from '../auth/AuthProvider';
import { LoadingIndicator } from '../components/ui/LoadingIndicator';

function RootNavigation() {
  const { staff, isRestoring } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const [fontsLoaded] = useFonts({
    OpenSans_300Light,
    OpenSans_400Regular,
    OpenSans_700Bold,
  });

  useEffect(() => {
    if (!fontsLoaded || isRestoring) return;

    const inApp = segments[0] === '(app)';
    if (!staff && inApp) {
      router.replace('/login');
    } else if (staff && !inApp) {
      router.replace('/(app)');
    }
  }, [fontsLoaded, isRestoring, router, segments, staff]);

  if (!fontsLoaded || isRestoring) {
    return <LoadingIndicator label="Restoring Bean Scene session..." />;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="login" />
      <Stack.Screen name="(app)" />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <RootNavigation />
    </AuthProvider>
  );
}
