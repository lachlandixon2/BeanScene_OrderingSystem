import {
  OpenSans_300Light,
  OpenSans_400Regular,
  OpenSans_700Bold,
  useFonts,
} from '@expo-google-fonts/open-sans';
import { Stack, useRouter, useSegments } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AuthProvider, useAuth } from '../auth/AuthProvider';
import { LoadingIndicator } from '../components/ui/LoadingIndicator';
import { ConnectivityProvider, useConnectivity } from '../connectivity/ConnectivityProvider';
import { MenuProvider } from '../menu/MenuProvider';
import { OrderProvider } from '../orders/OrderProvider';
import { TableProvider } from '../tables/TableProvider';
import { colors } from '../theme/colors';
import { theme } from '../theme/theme';

function RootNavigation() {
  const { staff, isRestoring } = useAuth();
  const { state: connectivityState } = useConnectivity();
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
    <View style={styles.container}>
      {connectivityState === 'disconnected' ? (
        <View style={styles.offlineNotice} accessibilityRole="alert">
          <Text style={styles.offlineText}>Offline - server operations are unavailable</Text>
        </View>
      ) : null}
      <View style={styles.navigation}>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="login" />
          <Stack.Screen name="(app)" />
        </Stack>
      </View>
    </View>
  );
}

export default function RootLayout() {
  return (
    <ConnectivityProvider>
      <AuthProvider>
        <TableProvider>
          <OrderProvider>
            <MenuProvider>
              <RootNavigation />
            </MenuProvider>
          </OrderProvider>
        </TableProvider>
      </AuthProvider>
    </ConnectivityProvider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  navigation: { flex: 1 },
  offlineNotice: {
    backgroundColor: '#FFF4CC',
    borderBottomColor: '#D6A700',
    borderBottomWidth: 1,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },
  offlineText: {
    color: '#6B5200',
    fontFamily: theme.fonts.bold,
    fontSize: 13,
    textAlign: 'center',
  },
});
